import * as employees from '../services/employeeService.js';
import { employeeCreateSchema, employeeUpdateSchema, passwordResetSchema, officeStatusSchema } from '../validators/schemas.js';

const idIsValid = id => /^\d{1,15}$/.test(id) && Number(id) > 0;
const badId = (res) => res.status(400).json({ error: { code: 'INVALID_ID', message: 'Employee ID must be a positive integer.' } });

export async function list(req, res, next) {
  try {
    const rows = await employees.listEmployees({ search: String(req.query.search || '').trim().slice(0, 100), department: String(req.query.department || '').trim().slice(0, 100), officeId: String(req.query.officeId || '') });
    res.json({ data: { employees: rows } });
  } catch (error) { next(error); }
}

export async function get(req, res, next) {
  if (!idIsValid(req.params.id)) return badId(res);
  try { const employee = await employees.getEmployee(req.params.id); return employee ? res.json({ data: { employee } }) : res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Employee not found.' } }); }
  catch (error) { next(error); }
}

export async function create(req, res, next) {
  const parsed = employeeCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the employee details and password (at least 12 characters).' } });
  try { res.status(201).json({ data: { employee: await employees.createEmployee(parsed.data, req.user.id) } }); }
  catch (error) { next(error); }
}

export async function update(req, res, next) {
  if (!idIsValid(req.params.id)) return badId(res);
  const parsed = employeeUpdateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the employee details.' } });
  try { const employee = await employees.updateEmployee(req.params.id, parsed.data, req.user.id); return employee ? res.json({ data: { employee } }) : res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Employee not found.' } }); }
  catch (error) { next(error); }
}

export async function setStatus(req, res, next) {
  if (!idIsValid(req.params.id)) return badId(res);
  const parsed = officeStatusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a valid account status.' } });
  try { const employee = await employees.setEmployeeActive(req.params.id, parsed.data.isActive, req.user.id); return employee ? res.json({ data: { employee } }) : res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Employee not found.' } }); }
  catch (error) { next(error); }
}

export async function resetPassword(req, res, next) {
  if (!idIsValid(req.params.id)) return badId(res);
  const parsed = passwordResetSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Password must be at least 12 characters.' } });
  try { const updated = await employees.resetEmployeePassword(req.params.id, parsed.data.password, req.user.id); return updated ? res.json({ data: { message: 'Password reset and active sessions revoked.' } }) : res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Employee not found.' } }); }
  catch (error) { next(error); }
}
