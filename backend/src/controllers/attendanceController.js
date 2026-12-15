import * as attendance from '../services/attendanceService.js';
import { coordinatesSchema } from '../validators/schemas.js';

function safePage(value) { return Math.min(5000, Math.max(1, Number.parseInt(value, 10) || 1)); }
function safeLimit(value) { return Math.min(100, Math.max(1, Number.parseInt(value, 10) || 20)); }

export async function today(req, res, next) { try { res.json({ data: await attendance.todayAttendance(req.user.id) }); } catch (error) { next(error); } }
export async function checkIn(req, res, next) {
  const parsed = coordinatesSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'INVALID_COORDINATES', message: 'Allow location access and send valid coordinates with GPS accuracy.' } });
  try { res.status(201).json({ data: { attendance: await attendance.checkIn(req.user.id, parsed.data), message: 'Check-in recorded.' } }); } catch (error) { next(error); }
}
export async function checkOut(req, res, next) {
  const parsed = coordinatesSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'INVALID_COORDINATES', message: 'Allow location access and send valid coordinates with GPS accuracy.' } });
  try { res.json({ data: { attendance: await attendance.checkOut(req.user.id, parsed.data), message: 'Check-out recorded.' } }); } catch (error) { next(error); }
}
export async function mine(req, res, next) {
  const from = String(req.query.from || '').trim(); const to = String(req.query.to || '').trim();
  if ((from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) || (to && !/^\d{4}-\d{2}-\d{2}$/.test(to))) return res.status(400).json({ error: { code: 'INVALID_DATE', message: 'Use YYYY-MM-DD for attendance date filters.' } });
  try { res.json({ data: await attendance.myAttendance(req.user.id, { from, to, page: safePage(req.query.page), limit: safeLimit(req.query.limit) }) }); } catch (error) { next(error); }
}
