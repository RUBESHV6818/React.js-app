export const APP_TIME_ZONE = process.env.APP_TIME_ZONE || 'Asia/Kolkata';

export function localAttendanceDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
