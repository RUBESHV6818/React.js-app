export const TIME_ZONE = 'Asia/Kolkata';
export function formatDate(value, options = {}) {
  if (!value) return '—';
  const date = typeof value === 'string' && !value.includes('T') ? new Date(`${value.slice(0, 10)}T00:00:00`) : new Date(value);
  return new Intl.DateTimeFormat('en-IN', { timeZone: TIME_ZONE, day: '2-digit', month: 'short', year: 'numeric', ...options }).format(date);
}
export function formatTime(value) {
  if (!value) return '—';
  const raw = String(value).replace(' ', 'T');
  const date = new Date(typeof value === 'string' && !/(Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? `${raw}Z` : raw);
  return new Intl.DateTimeFormat('en-IN', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: true }).format(date);
}
export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined) return '—';
  const hours = Math.floor(Number(minutes) / 60); const mins = Number(minutes) % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}
export function todayLocal() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function haversine(lat1, lon1, lat2, lon2) {
  const rad = n => n * Math.PI / 180; const dLat = rad(lat2 - lat1); const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
export function csvFilename() { return `attendance-${todayLocal()}.csv`; }
