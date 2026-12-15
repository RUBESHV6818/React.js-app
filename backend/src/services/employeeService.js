import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { writeAudit } from './auditService.js';

const employeeFields = `u.id,u.employee_id AS employeeId,u.name,u.email,u.phone,u.department,u.designation,
  u.office_id AS officeId,u.is_active AS isActive,u.created_at AS createdAt,
  o.office_name AS officeName`;

export async function listEmployees({ search = '', department = '', officeId = '' } = {}) {
  const conditions = ["u.role='employee'"];
  const params = [];
  if (search) { conditions.push('(u.name LIKE ? OR u.email LIKE ? OR u.employee_id LIKE ?)'); params.push(`%${search}%`,`%${search}%`,`%${search}%`); }
  if (department) { conditions.push('u.department=?'); params.push(department); }
  if (officeId) { conditions.push('u.office_id=?'); params.push(officeId); }
  const [rows] = await pool.execute(`SELECT ${employeeFields} FROM users u LEFT JOIN offices o ON o.id=u.office_id WHERE ${conditions.join(' AND ')} ORDER BY u.name LIMIT 500`, params);
  return rows;
}

export async function getEmployee(id) {
  const [rows] = await pool.execute(`SELECT ${employeeFields} FROM users u LEFT JOIN offices o ON o.id=u.office_id WHERE u.id=? AND u.role='employee'`, [id]);
  return rows[0] || null;
}

async function ensureActiveOffice(connection, officeId) {
  const [offices] = await connection.execute('SELECT id FROM offices WHERE id=? AND is_active=1', [officeId]);
  if (!offices[0]) { const error = new Error('Choose an active office location.'); error.status = 400; error.code = 'INVALID_OFFICE'; throw error; }
}

export async function createEmployee(data, adminId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await ensureActiveOffice(connection, data.officeId);
    const passwordHash = await bcrypt.hash(data.password, 12);
    const [result] = await connection.execute(
      `INSERT INTO users(employee_id,name,email,password,phone,department,designation,role,office_id,is_active)
       VALUES(?,?,?,?,?,?,?,'employee',?,1)`,
      [data.employeeId, data.name, data.email.toLowerCase(), passwordHash, data.phone || null, data.department || null, data.designation || null, data.officeId],
    );
    await writeAudit(connection, { entityType: 'employee', entityId: result.insertId, adminUserId: adminId, action: 'created', updatedValues: { ...data, password: undefined } });
    await connection.commit();
    return getEmployee(result.insertId);
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function updateEmployee(id, data, adminId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(`SELECT ${employeeFields} FROM users u LEFT JOIN offices o ON o.id=u.office_id WHERE u.id=? AND u.role='employee' FOR UPDATE`, [id]);
    if (!rows[0]) { await connection.rollback(); return null; }
    await ensureActiveOffice(connection, data.officeId);
    const [openAttendance] = await connection.execute('SELECT id FROM attendance WHERE user_id=? AND check_out IS NULL LIMIT 1 FOR UPDATE', [id]);
    if (openAttendance.length && Number(rows[0].officeId) !== Number(data.officeId)) { const error = new Error('Close the employee’s open attendance session before changing their assigned office.'); error.status = 409; error.code = 'OPEN_ATTENDANCE'; throw error; }
    await connection.execute('UPDATE users SET employee_id=?,name=?,email=?,phone=?,department=?,designation=?,office_id=? WHERE id=? AND role=\'employee\'',
      [data.employeeId, data.name, data.email.toLowerCase(), data.phone || null, data.department || null, data.designation || null, data.officeId, id]);
    await writeAudit(connection, { entityType: 'employee', entityId: id, adminUserId: adminId, action: 'updated', previousValues: rows[0], updatedValues: data });
    await connection.commit();
    return getEmployee(id);
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function setEmployeeActive(id, isActive, adminId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute("SELECT id,name,email,is_active AS isActive FROM users WHERE id=? AND role='employee' FOR UPDATE", [id]);
    if (!rows[0]) { await connection.rollback(); return null; }
    await connection.execute('UPDATE users SET is_active=? WHERE id=?', [isActive ? 1 : 0, id]);
    if (!isActive) await connection.execute('DELETE FROM sessions WHERE user_id=?', [id]);
    await writeAudit(connection, { entityType: 'employee', entityId: id, adminUserId: adminId, action: isActive ? 'activated' : 'deactivated', previousValues: rows[0], updatedValues: { isActive } });
    await connection.commit();
    return getEmployee(id);
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function resetEmployeePassword(id, password, adminId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute("SELECT id,name FROM users WHERE id=? AND role='employee' FOR UPDATE", [id]);
    if (!rows[0]) { await connection.rollback(); return false; }
    await connection.execute('UPDATE users SET password=? WHERE id=?', [await bcrypt.hash(password, 12), id]);
    await connection.execute('DELETE FROM sessions WHERE user_id=?', [id]);
    await writeAudit(connection, { entityType: 'employee', entityId: id, adminUserId: adminId, action: 'password_reset', previousValues: { name: rows[0].name }, updatedValues: { passwordChanged: true } });
    await connection.commit();
    return true;
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
