/** Small fixed random generator. Never change it: the Daily Set depends on its exact output. */
export function hash32(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
export class Rng {
  private s: number
  constructor(seed: string | number) { this.s = typeof seed === 'number' ? seed >>> 0 : hash32(seed) }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0
    let t = this.s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  /** Integer from a to b, both included. */
  int(a: number, b: number): number { return a + Math.floor(this.next() * (b - a + 1)) }
  /** Integer from a to b that is never 0. */
  nz(a: number, b: number): number { let v = 0; while (v === 0) v = this.int(a, b); return v }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.next() * xs.length)] }
  bool(): boolean { return this.next() < 0.5 }
  shuffle<T>(xs: readonly T[]): T[] {
    const a = xs.slice()
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
    return a
  }
  sample<T>(xs: readonly T[], n: number): T[] { return this.shuffle(xs).slice(0, n) }
}
