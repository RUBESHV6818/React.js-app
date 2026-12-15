import { pool } from '../config/db.js';
import { validCoordinates, haversineDistanceMeters } from '../utils/geo.js';
import { localAttendanceDate } from '../utils/time.js';

function httpError(status, code, message, details) {
  const error = new Error(message); error.status = status; error.code = code; error.details = details; return error;
}

function validateLocation(data, office) {
  if (!validCoordinates(data.latitude, data.longitude)) throw httpError(400, 'INVALID_COORDINATES', 'The GPS coordinates are invalid. Try again.');
  const maxAccuracy = Number(process.env.GPS_MAX_ACCURACY_METERS || 100);
  if (!Number.isFinite(data.accuracy) || data.accuracy <= 0 || data.accuracy > maxAccuracy) {
    throw httpError(422, 'GPS_ACCURACY_TOO_LOW', `GPS accuracy is too low. Wait for a more accurate reading (maximum ${maxAccuracy} m).`, { maxAccuracyMeters: maxAccuracy });
  }
  const distance = haversineDistanceMeters(data.latitude, data.longitude, Number(office.latitude), Number(office.longitude));
  if (distance > Number(office.geofence_radius)) {
    throw httpError(403, 'OUTSIDE_GEOFENCE', `You're about ${Math.round(distance)} m from ${office.office_name}; the allowed radius is ${office.geofence_radius} m.`, { distanceMeters: Math.round(distance), radiusMeters: Number(office.geofence_radius) });
  }
  return { distanceMeters: Math.round(distance), maxAccuracyMeters: maxAccuracy };
}

async function lockedEmployee(connection, employeeId) {
  const [rows] = await connection.execute('SELECT id,role,office_id,is_active FROM users WHERE id=? FOR UPDATE', [employeeId]);
  const user = rows[0];
  if (!user || !user.is_active || user.role !== 'employee') throw httpError(403, 'EMPLOYEE_INACTIVE', 'This employee account is inactive or unavailable.');
  if (!user.office_id) throw httpError(409, 'NO_ASSIGNED_OFFICE', 'Ask your administrator to assign you to an office before marking attendance.');
  const [offices] = await connection.execute('SELECT id,office_name,address,latitude,longitude,geofence_radius,is_active FROM offices WHERE id=?', [user.office_id]);
  const office = offices[0];
  if (!office) throw httpError(409, 'NO_ASSIGNED_OFFICE', 'Your assigned office no longer exists. Contact an administrator.');
  return { user, office };
}

export async function checkIn(employeeId, location) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const { office } = await lockedEmployee(connection, employeeId);
    if (!office.is_active) throw httpError(409, 'OFFICE_INACTIVE', 'Your assigned office is currently inactive. Contact an administrator.');
    const checked = validateLocation(location, office);
    const date = localAttendanceDate();
    const [open] = await connection.execute('SELECT id FROM attendance WHERE user_id=? AND check_out IS NULL LIMIT 1 FOR UPDATE', [employeeId]);
    if (open[0]) throw httpError(409, 'ALREADY_CHECKED_IN', 'You already have an open attendance session. Check out first.');
    const [today] = await connection.execute('SELECT id FROM attendance WHERE user_id=? AND attendance_date=? LIMIT 1 FOR UPDATE', [employeeId, date]);
    if (today[0]) throw httpError(409, 'ATTENDANCE_ALREADY_RECORDED', 'Attendance has already been recorded for today.');
    const [result] = await connection.execute(
      `INSERT INTO attendance(user_id,office_id,attendance_date,check_in,check_in_latitude,check_in_longitude,check_in_accuracy,check_in_distance_meters,geofence_radius_meters,status)
       VALUES(?,?,?,UTC_TIMESTAMP(),?,?,?,?,?,'present')`,
      [employeeId, office.id, date, location.latitude, location.longitude, location.accuracy, checked.distanceMeters, office.geofence_radius],
    );
    await connection.commit();
    return { id: result.insertId, date, officeName: office.office_name, ...checked };
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function checkOut(employeeId, location) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await lockedEmployee(connection, employeeId);
    const [rows] = await connection.execute(
      `SELECT a.id,a.check_in,a.office_id,o.office_name,o.address,o.latitude,o.longitude,o.geofence_radius,o.is_active
       FROM attendance a JOIN offices o ON o.id=a.office_id
       WHERE a.user_id=? AND a.check_out IS NULL ORDER BY a.check_in DESC LIMIT 1 FOR UPDATE`, [employeeId],
    );
    const active = rows[0];
    if (!active) throw httpError(409, 'NO_OPEN_ATTENDANCE', 'Check in before checking out.');
    const checked = validateLocation(location, active);
    const [nowRows] = await connection.query('SELECT UTC_TIMESTAMP() AS nowUtc');
    const now = new Date(`${nowRows[0].nowUtc.replace(' ', 'T')}Z`);
    const checkInTime = new Date(`${active.check_in.replace(' ', 'T')}Z`);
    if (now < checkInTime) throw httpError(409, 'INVALID_ATTENDANCE_TIME', 'The server time is earlier than the check-in time. Contact an administrator.');
    const minutes = Math.floor((now - checkInTime) / 60_000);
    await connection.execute(
      'UPDATE attendance SET check_out=UTC_TIMESTAMP(),check_out_latitude=?,check_out_longitude=?,check_out_accuracy=?,check_out_distance_meters=?,total_working_minutes=? WHERE id=? AND check_out IS NULL',
      [location.latitude, location.longitude, location.accuracy, checked.distanceMeters, minutes, active.id],
    );
    await connection.commit();
    return { id: active.id, totalWorkingMinutes: minutes, ...checked };
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function todayAttendance(employeeId) {
  const today = localAttendanceDate();
  const [[user]] = await pool.execute('SELECT office_id AS officeId FROM users WHERE id=? AND is_active=1', [employeeId]);
  if (!user) throw httpError(403, 'EMPLOYEE_INACTIVE', 'This account is inactive. Contact an administrator.');
  const [[attendance]] = await pool.execute(
    `SELECT a.id,a.attendance_date AS attendanceDate,a.check_in AS checkIn,a.check_out AS checkOut,
      a.total_working_minutes AS totalWorkingMinutes,a.status,a.check_in_accuracy AS checkInAccuracy,
      a.check_out_accuracy AS checkOutAccuracy,a.check_in_distance_meters AS checkInDistanceMeters,
      a.check_out_distance_meters AS checkOutDistanceMeters,o.office_name AS officeName,o.address,
      o.latitude,o.longitude,o.geofence_radius AS geofenceRadius,o.is_active AS officeIsActive
     FROM offices o LEFT JOIN attendance a ON a.office_id=o.id AND a.user_id=? AND (a.attendance_date=? OR a.check_out IS NULL)
      WHERE o.id=? ORDER BY a.check_in DESC LIMIT 1`, [employeeId, today, user.officeId || -1],
  );
  return { date: today, office: attendance ? {
    name: attendance.officeName, address: attendance.address, latitude: Number(attendance.latitude), longitude: Number(attendance.longitude),
    radiusMeters: Number(attendance.geofenceRadius), isActive: Boolean(attendance.officeIsActive),
  } : null, attendance: attendance?.id ? {
    id: attendance.id, date: attendance.attendanceDate, checkIn: attendance.checkIn, checkOut: attendance.checkOut,
    totalWorkingMinutes: attendance.totalWorkingMinutes, status: attendance.status,
    checkInAccuracy: attendance.checkInAccuracy, checkOutAccuracy: attendance.checkOutAccuracy,
    checkInDistanceMeters: attendance.checkInDistanceMeters, checkOutDistanceMeters: attendance.checkOutDistanceMeters,
  } : null, maxAccuracyMeters: Number(process.env.GPS_MAX_ACCURACY_METERS || 100) };
}

export async function myAttendance(employeeId, { from = '', to = '', page = 1, limit = 20 } = {}) {
  const where = ['a.user_id=?']; const params = [employeeId];
  if (from) { where.push('a.attendance_date>=?'); params.push(from); }
  if (to) { where.push('a.attendance_date<=?'); params.push(to); }
  const clause = where.join(' AND ');
  const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM attendance a WHERE ${clause}`, params);
  const [rows] = await pool.query(
    `SELECT a.id,a.attendance_date AS attendanceDate,a.check_in AS checkIn,a.check_out AS checkOut,
      a.total_working_minutes AS totalWorkingMinutes,a.status,a.check_in_accuracy AS checkInAccuracy,
      a.check_out_accuracy AS checkOutAccuracy,a.check_in_distance_meters AS checkInDistanceMeters,
      a.check_out_distance_meters AS checkOutDistanceMeters,o.office_name AS officeName
     FROM attendance a JOIN offices o ON o.id=a.office_id WHERE ${clause}
     ORDER BY a.attendance_date DESC,a.check_in DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );
  return { items: rows, pagination: { page, limit, total: Number(total), totalPages: Math.ceil(Number(total) / limit) || 1 } };
}
