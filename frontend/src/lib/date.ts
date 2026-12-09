/**
 * BR-05: API uses UTC ISO strings; the UI shows/accepts Asia/Bangkok time.
 * Bangkok is a fixed UTC+7 (no DST), so a constant offset is safe.
 */
export const BANGKOK_TZ = 'Asia/Bangkok';
const BANGKOK_OFFSET = '+07:00';

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BANGKOK_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: BANGKOK_TZ,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const displayDateFormatter = new Intl.DateTimeFormat('th-TH', {
  timeZone: BANGKOK_TZ,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** YYYY-MM-DD of the given instant in Bangkok */
export function bangkokDateOf(input: Date | string): string {
  const parts = dateFormatter.formatToParts(new Date(input));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function todayInBangkok(now: Date = new Date()): string {
  return bangkokDateOf(now);
}

/** Bangkok date (YYYY-MM-DD) + time (HH:mm) → UTC ISO string */
export function bangkokToUtcIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00.000${BANGKOK_OFFSET}`).toISOString();
}

/** UTC ISO → HH:mm in Bangkok */
export function formatBangkokTime(iso: string): string {
  return timeFormatter.format(new Date(iso));
}

/** YYYY-MM-DD → e.g. "9 ธ.ค. 2569" */
export function formatThaiDate(date: string): string {
  return displayDateFormatter.format(
    new Date(`${date}T12:00:00${BANGKOK_OFFSET}`),
  );
}

/** [00:00, next day 00:00) of a Bangkok date, as UTC ISO strings */
export function bangkokDayRange(date: string): { start: string; end: string } {
  const start = new Date(`${date}T00:00:00.000${BANGKOK_OFFSET}`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}
