// Time texts the agent CLI writes, formatted by hand from a UTC instant so
// no locale, time-zone database or internationalization API is read (README rule 4;
// REQ-BLD-006). Instants come from lib/values.ts `epochMs`.

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const two = (n: number): string => String(n).padStart(2, '0');

/**
 * The text of the prompt's `<timestamp>` tag (research 7141-2 section 5.2):
 * `Weekday, Month D, YYYY, h:mm AM (UTC+h)`, local time at a whole-hour
 * offset, minute precision.
 */
export function timestampTag(utcMs: number, offsetHours: number): string {
  if (!Number.isInteger(offsetHours)) throw new RangeError(`timestampTag: offset ${offsetHours} is not whole hours`);
  const d = new Date(utcMs + offsetHours * 3_600_000);
  const h24 = d.getUTCHours();
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const sign = offsetHours < 0 ? '-' : '+';
  return (
    `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}, ` +
    `${h12}:${two(d.getUTCMinutes())} ${h24 < 12 ? 'AM' : 'PM'} (UTC${sign}${Math.abs(offsetHours)})`
  );
}

/**
 * RFC 3339 with microseconds and a numeric offset, as agent CLI 2.x
 * `usage.json` writes `updatedAt` (7141-20 section 5.1): local time at the
 * offset, e.g. `2000-01-01T01:00:00.000123+01:00`.
 */
export function rfc3339Micros(utcUs: number, offsetMinutes: number): string {
  if (!Number.isSafeInteger(utcUs)) throw new RangeError(`rfc3339Micros: ${utcUs} is not a safe integer`);
  const ms = Math.floor(utcUs / 1000);
  const micros = utcUs - ms * 1000;
  const d = new Date(ms + offsetMinutes * 60_000);
  const frac = `${String(d.getUTCMilliseconds()).padStart(3, '0')}${String(micros).padStart(3, '0')}`;
  const sign = offsetMinutes < 0 ? '-' : '+';
  const off = Math.abs(offsetMinutes);
  return (
    `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}T` +
    `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}.${frac}` +
    `${sign}${two(Math.floor(off / 60))}:${two(off % 60)}`
  );
}
