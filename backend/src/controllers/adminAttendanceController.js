import * as reports from '../services/adminAttendanceService.js';
import { attendanceCorrectionSchema } from '../validators/schemas.js';

function idIsValid(id) { return /^\d{1,15}$/.test(id) && Number(id) > 0; }
function filtersFrom(req) {
  const from = String(req.query.from || '').trim(); const to = String(req.query.to || '').trim();
  if ((from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) || (to && !/^\d{4}-\d{2}-\d{2}$/.test(to))) return null;
  const page = Math.min(5000, Math.max(1, Number.parseInt(req.query.page, 10) || 1));
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  return { from, to, employeeId: /^\d+$/.test(String(req.query.employeeId || '')) ? String(req.query.employeeId) : '', officeId: /^\d+$/.test(String(req.query.officeId || '')) ? String(req.query.officeId) : '', department: String(req.query.department || '').trim().slice(0, 100), status: ['open','complete'].includes(req.query.status) ? req.query.status : '', page, limit };
}

export async function overview(req, res, next) { try { res.json({ data: await reports.attendanceOverview() }); } catch (error) { next(error); } }
export async function list(req, res, next) {
  const filters = filtersFrom(req);
  if (!filters) return res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Use YYYY-MM-DD for date filters.' } });
  try { res.json({ data: await reports.listAdminAttendance(filters) }); } catch (error) { next(error); }
}
export async function get(req, res, next) {
  if (!idIsValid(req.params.id)) return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Attendance ID must be a positive integer.' } });
  try { const item = await reports.getAdminAttendance(req.params.id); return item ? res.json({ data: { attendance: item } }) : res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Attendance record not found.' } }); }
  catch (error) { next(error); }
}
export async function correct(req, res, next) {
  if (!idIsValid(req.params.id)) return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Attendance ID must be a positive integer.' } });
  const parsed = attendanceCorrectionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide valid check-in/out timestamps and a correction reason of at least 5 characters.' } });
  try { const item = await reports.correctAttendance(req.params.id, parsed.data, req.user.id); return item ? res.json({ data: { attendance: item } }) : res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Attendance record not found.' } }); }
  catch (error) { next(error); }
}

const csvCell = value => {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};
export async function exportCsv(req, res, next) {
  const filters = filtersFrom(req);
  if (!filters) return res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Use YYYY-MM-DD for date filters.' } });
  try {
    const rows = await reports.reportRows(filters);
    const columns = ['employeeId','employeeName','department','officeName','attendanceDate','checkIn','checkOut','totalWorkingMinutes','status','checkInLatitude','checkInLongitude','checkInAccuracy','checkInDistanceMeters','checkOutLatitude','checkOutLongitude','checkOutAccuracy','checkOutDistanceMeters','geofenceRadiusMeters'];
    const csv = [columns.join(','), ...rows.map(row => columns.map(column => csvCell(row[column])).join(','))].join('\r\n');
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="attendance-report.csv"', 'Cache-Control': 'no-store' });
    res.send(`\uFEFF${csv}`);
  } catch (error) { next(error); }
}
