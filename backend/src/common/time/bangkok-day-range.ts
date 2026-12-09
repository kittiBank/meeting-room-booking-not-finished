/** Asia/Bangkok is a fixed UTC+07:00 (no DST). */
export const BANGKOK_OFFSET = '+07:00';
const DAY_MS = 24 * 60 * 60 * 1000;

export interface DateRange {
  start: Date;
  end: Date;
}

/** "YYYY-MM-DD" (Bangkok calendar day) → UTC range [start, end). */
export function bangkokDayRange(date: string): DateRange {
  const start = new Date(`${date}T00:00:00.000${BANGKOK_OFFSET}`);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}
