export function gcd(a: number, b: number): number { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1 }

/** Turn keypad text into a number. Accepts 3, -3, .5, 0.50, 1/2, -3/4, 1.5/2. Returns null when it is not a number. */
export function parseAnswer(text: string): number | null {
  const s = text.trim().replace(/\u2212/g, '-').replace(/\s+/g, '')
  const m = /^(-?)(\d+\.?\d*|\.\d+)(?:\/(-?)(\d+\.?\d*|\.\d+))?$/.exec(s)
  if (!m) return null
  const n = Number(m[2]) * (m[1] ? -1 : 1)
  if (m[4] === undefined) return n
  const d = Number(m[4]) * (m[3] ? -1 : 1)
  return d === 0 ? null : n / d
}
/** Equivalent forms count. A rounded decimal counts only for fractions that never end, with 2 or more decimals. */
export function answersMatch(text: string, target: number): boolean {
  const v = parseAnswer(text)
  if (v === null) return false
  if (Math.abs(v - target) < 1e-9) return true
  const dec = /^-?\d*\.(\d+)$/.exec(text.trim().replace(/\u2212/g, '-'))
  if (!dec || dec[1].length < 2) return false
  const places = dec[1].length
  if (Math.abs(target * 1e6 - Math.round(target * 1e6)) < 1e-6) return false
  const p = 10 ** places
  return Math.round(target * p) === Math.round(v * p) || Math.trunc(target * p) === Math.round(v * p)
}
/** Find a small fraction n/d equal to x. */
export function toFrac(x: number, maxDen = 1000): [number, number] | null {
  for (let d = 1; d <= maxDen; d++) { const n = Math.round(x * d); if (Math.abs(n / d - x) < 1e-10) return [n, d] }
  return null
}
