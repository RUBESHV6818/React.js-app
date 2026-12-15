import { pool } from '../config/db.js';
import { localAttendanceDate } from '../utils/time.js';
import { writeAudit } from './auditService.js';

export async function attendanceOverview() {
  const today = localAttendanceDate();
  const [[stats]] = await pool.execute(
    `SELECT
      (SELECT COUNT(*) FROM users WHERE role='employee' AND is_active=1) AS totalEmployees,
      (SELECT COUNT(DISTINCT user_id) FROM attendance WHERE attendance_date=?) AS presentToday,
      (SELECT COUNT(*) FROM attendance WHERE attendance_date=? AND check_out IS NULL) AS currentlyCheckedIn`, [today, today],
  );
  const [recent] = await pool.execute(
    `SELECT a.id,u.name,u.employee_id AS employeeId,o.office_name AS officeName,
      a.attendance_date AS attendanceDate,a.check_in AS checkIn,a.check_out AS checkOut,
      a.total_working_minutes AS totalWorkingMinutes,a.status
     FROM attendance a JOIN users u ON u.id=a.user_id JOIN offices o ON o.id=a.office_id
     ORDER BY a.check_in DESC LIMIT 8`,
  );
  const totalEmployees = Number(stats.totalEmployees);
  const presentToday = Number(stats.presentToday);
  return { totalEmployees, presentToday, absentToday: Math.max(0, totalEmployees - presentToday), currentlyCheckedIn: Number(stats.currentlyCheckedIn), attendancePercent: totalEmployees ? Math.round(presentToday / totalEmployees * 100) : 0, recent };
}

function buildFilters(filters) {
  const clauses = [];
  const values = [];
  if (filters.from) { clauses.push('a.attendance_date>=?'); values.push(filters.from); }
  if (filters.to) { clauses.push('a.attendance_date<=?'); values.push(filters.to); }
  if (filters.employeeId) { clauses.push('u.id=?'); values.push(filters.employeeId); }
  if (filters.department) { clauses.push('u.department=?'); values.push(filters.department); }
  if (filters.officeId) { clauses.push('a.office_id=?'); values.push(filters.officeId); }
  if (filters.status === 'open') clauses.push('a.check_out IS NULL');
  if (filters.status === 'complete') clauses.push('a.check_out IS NOT NULL');
  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', values };
}

const detailSelect = `SELECT a.id,u.id AS userId,u.employee_id AS employeeId,u.name AS employeeName,u.department,
  u.designation,o.id AS officeId,o.office_name AS officeName,a.attendance_date AS attendanceDate,
  a.check_in AS checkIn,a.check_out AS checkOut,a.check_in_latitude AS checkInLatitude,
  a.check_in_longitude AS checkInLongitude,a.check_in_accuracy AS checkInAccuracy,
  a.check_out_latitude AS checkOutLatitude,a.check_out_longitude AS checkOutLongitude,
  a.check_out_accuracy AS checkOutAccuracy,a.check_in_distance_meters AS checkInDistanceMeters,
  a.check_out_distance_meters AS checkOutDistanceMeters,a.geofence_radius_meters AS geofenceRadiusMeters,
  a.total_working_minutes AS totalWorkingMinutes,a.status`;

export async function listAdminAttendance(filters = {}) {
  const { where, values } = buildFilters(filters);
  const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM attendance a JOIN users u ON u.id=a.user_id ${where}`, values);
  const [items] = await pool.query(
    `${detailSelect} FROM attendance a JOIN users u ON u.id=a.user_id JOIN offices o ON o.id=a.office_id ${where}
     ORDER BY a.attendance_date DESC,a.check_in DESC LIMIT ? OFFSET ?`,
    [...values, filters.limit || 20, ((filters.page || 1) - 1) * (filters.limit || 20)],
  );
  return { items, pagination: { page: filters.page || 1, limit: filters.limit || 20, total: Number(total), totalPages: Math.ceil(Number(total) / (filters.limit || 20)) || 1 } };
}

export async function getAdminAttendance(id) {
  const [rows] = await pool.execute(`${detailSelect} FROM attendance a JOIN users u ON u.id=a.user_id JOIN offices o ON o.id=a.office_id WHERE a.id=?`, [id]);
  return rows[0] || null;
}

export async function correctAttendance(id, { checkIn, checkOut, reason }, adminId) {
  const checkInDate = new Date(checkIn);
  const checkOutDate = checkOut ? new Date(checkOut) : null;
  if (Number.isNaN(checkInDate.valueOf()) || checkInDate > new Date() || (checkOutDate && (Number.isNaN(checkOutDate.valueOf()) || checkOutDate < checkInDate || checkOutDate > new Date()))) {
    const error = new Error('Enter valid attendance times; checkout must be after check-in and neither time can be in the future.'); error.status = 400; error.code = 'INVALID_CORRECTION'; throw error;
  }
  const toMysqlUtc = value => value ? value.toISOString().slice(0, 19).replace('T', ' ') : null;
  const inValue = toMysqlUtc(checkInDate);
  const outValue = toMysqlUtc(checkOutDate);
  const totalMinutes = checkOutDate ? Math.floor((checkOutDate - checkInDate) / 60_000) : null;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT * FROM attendance WHERE id=? FOR UPDATE', [id]);
    const old = rows[0];
    if (!old) { await connection.rollback(); return null; }
    const previous = { checkIn: old.check_in, checkOut: old.check_out, totalWorkingMinutes: old.total_working_minutes, status: old.status };
    await connection.execute(`UPDATE attendance SET check_in=?,check_out=?,total_working_minutes=?,status='corrected' WHERE id=?`, [inValue, outValue, totalMinutes, id]);
    await writeAudit(connection, { attendanceId: id, entityType: 'attendance', entityId: id, adminUserId: adminId, action: 'corrected', previousValues: previous, updatedValues: { checkIn: inValue, checkOut: outValue, totalWorkingMinutes: totalMinutes }, reason });
    await connection.commit();
    return getAdminAttendance(id);
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function reportRows(filters = {}) {
  const { where, values } = buildFilters(filters);
  const [rows] = await pool.query(
    `${detailSelect} FROM attendance a JOIN users u ON u.id=a.user_id JOIN offices o ON o.id=a.office_id ${where}
     ORDER BY a.attendance_date DESC,a.check_in DESC LIMIT 10000`, values,
  );
  return rows;
}
