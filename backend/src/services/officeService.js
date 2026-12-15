import { pool } from '../config/db.js';
import { writeAudit } from './auditService.js';

const officeFields = 'id, office_name AS officeName, address, latitude, longitude, geofence_radius AS geofenceRadius, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt';

export async function listOffices({ includeInactive = false } = {}) {
  const [rows] = await pool.query(`SELECT ${officeFields} FROM offices ${includeInactive ? '' : 'WHERE is_active=1'} ORDER BY office_name`);
  return rows;
}

export async function getOffice(id) {
  const [rows] = await pool.execute(`SELECT ${officeFields} FROM offices WHERE id=?`, [id]);
  return rows[0] || null;
}

export async function createOffice(data, adminId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      'INSERT INTO offices(office_name,address,latitude,longitude,geofence_radius) VALUES(?,?,?,?,?)',
      [data.officeName, data.address, data.latitude, data.longitude, data.geofenceRadius],
    );
    await writeAudit(connection, { entityType: 'office', entityId: result.insertId, adminUserId: adminId, action: 'created', updatedValues: data });
    await connection.commit();
    return getOffice(result.insertId);
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function updateOffice(id, data, adminId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT office_name,address,latitude,longitude,geofence_radius,is_active FROM offices WHERE id=? FOR UPDATE', [id]);
    if (!rows[0]) { await connection.rollback(); return null; }
    const [openSessions] = await connection.execute('SELECT id FROM attendance WHERE office_id=? AND check_out IS NULL LIMIT 1 FOR UPDATE', [id]);
    if (openSessions.length && (Number(rows[0].latitude) !== Number(data.latitude) || Number(rows[0].longitude) !== Number(data.longitude) || Number(rows[0].geofence_radius) !== Number(data.geofenceRadius))) { const error = new Error('Close open attendance sessions before changing this office boundary.'); error.status = 409; error.code = 'OPEN_ATTENDANCE'; throw error; }
    await connection.execute('UPDATE offices SET office_name=?,address=?,latitude=?,longitude=?,geofence_radius=? WHERE id=?',
      [data.officeName, data.address, data.latitude, data.longitude, data.geofenceRadius, id]);
    await writeAudit(connection, { entityType: 'office', entityId: id, adminUserId: adminId, action: 'updated', previousValues: rows[0], updatedValues: data });
    await connection.commit();
    return getOffice(id);
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function setOfficeActive(id, isActive, adminId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute('SELECT office_name,is_active FROM offices WHERE id=? FOR UPDATE', [id]);
    if (!rows[0]) { await connection.rollback(); return null; }
    await connection.execute('UPDATE offices SET is_active=? WHERE id=?', [isActive ? 1 : 0, id]);
    await writeAudit(connection, { entityType: 'office', entityId: id, adminUserId: adminId, action: isActive ? 'activated' : 'deactivated', previousValues: rows[0], updatedValues: { isActive } });
    await connection.commit();
    return getOffice(id);
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
