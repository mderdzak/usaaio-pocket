/** Calendar dates are plain "YYYY-MM-DD" strings. All math uses UTC midnights, so daylight saving time cannot shift a day. */
export type Day = string
const p2 = (n: number) => String(n).padStart(2, '0')
export function localDay(d: Date = new Date()): Day { return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` }
export function dayIndex(day: Day): number { const [y, m, d] = day.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000) }
export function fromIndex(i: number): Day { const d = new Date(i * 86400000); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}` }
export function addDays(day: Day, n: number): Day { return fromIndex(dayIndex(day) + n) }
export function diffDays(a: Day, b: Day): number { return dayIndex(a) - dayIndex(b) }
/** Plan day number: Day 1 is `day1` itself. */
export function planDay(today: Day, day1: Day): number { return diffDays(today, day1) + 1 }
/** Milliseconds until the next local midnight. Built from calendar parts, so 23 and 25 hour days are right. */
export function msToMidnight(now: Date = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()
}
export function prettyDay(day: Day, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }): string {
  return new Date(dayIndex(day) * 86400000).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })
}
export function isDay(s: string): boolean { return /^\d{4}-\d{2}-\d{2}$/.test(s) && fromIndex(dayIndex(s)) === s }
