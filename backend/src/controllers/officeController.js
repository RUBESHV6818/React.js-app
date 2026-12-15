import * as offices from '../services/officeService.js';
import { officeSchema, officeStatusSchema } from '../validators/schemas.js';

const idIsValid = id => /^\d{1,15}$/.test(id) && Number(id) > 0;
export async function list(req, res, next) {
  try {
    const rows = req.user.role === 'admin' ? await offices.listOffices({ includeInactive: true }) : (req.user.officeId ? [await offices.getOffice(req.user.officeId)].filter(Boolean) : []);
    res.json({ data: { offices: rows } });
  }
  catch (error) { next(error); }
}
export async function mine(req, res, next) {
  try { const office = req.user.officeId ? await offices.getOffice(req.user.officeId) : null; res.json({ data: { office } }); }
  catch (error) { next(error); }
}
export async function create(req, res, next) {
  const parsed = officeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the office name, address, coordinates, and geofence radius (25–5000 m).' } });
  try { res.status(201).json({ data: { office: await offices.createOffice(parsed.data, req.user.id) } }); }
  catch (error) { next(error); }
}
export async function update(req, res, next) {
  if (!idIsValid(req.params.id)) return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Office ID must be a positive integer.' } });
  const parsed = officeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the office details and geofence radius.' } });
  try { const office = await offices.updateOffice(req.params.id, parsed.data, req.user.id); return office ? res.json({ data: { office } }) : res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Office not found.' } }); }
  catch (error) { next(error); }
}
export async function setStatus(req, res, next) {
  if (!idIsValid(req.params.id)) return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Office ID must be a positive integer.' } });
  const parsed = officeStatusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a valid office status.' } });
  try { const office = await offices.setOfficeActive(req.params.id, parsed.data.isActive, req.user.id); return office ? res.json({ data: { office } }) : res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Office not found.' } }); }
  catch (error) { next(error); }
}
export async function deactivate(req, res, next) {
  if (!idIsValid(req.params.id)) return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Office ID must be a positive integer.' } });
  try { const office = await offices.setOfficeActive(req.params.id, false, req.user.id); return office ? res.json({ data: { office, message: 'Office deactivated.' } }) : res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Office not found.' } }); }
  catch (error) { next(error); }
}
