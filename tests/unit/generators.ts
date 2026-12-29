import { describe, expect, it } from 'vitest'
import { ITEMS } from '../../src/content'
import { grade, instantiate } from '../../src/core/question'
import { Rng } from '../../src/core/rng'
import { toFrac } from '../../src/core/frac'
import { CHECKS } from './checks'
import { renderAll } from './render'

const RUNS = 500
const gens = ITEMS.filter(i => i.gen)

/** The 500 runs of each generator, split in parts so test files can run in parallel. */
export const generatorTests = (part: number, of: number) => describe(`generators ${part}`, () => {
  it('every generator has an independent check, and nothing extra', () => {
    expect(gens.map(g => g.id).filter(id => !CHECKS[id])).toEqual([])
    expect(Object.keys(CHECKS).filter(id => !gens.some(g => g.id === id))).toEqual([])
  })
  for (const it0 of gens.filter((_, i) => i % of === part)) {
    it(it0.id, () => {
      const prompts = new Set<string>()
      for (let i = 0; i < RUNS; i++) {
        const seed = `t${i}`, b = it0.make(new Rng(`${it0.id}|${seed}`)), at = `${it0.id} ${seed} ${JSON.stringify(b.p)}`
        const want = CHECKS[it0.id](JSON.parse(JSON.stringify(b.p)))
        prompts.add(b.q + (b.code ?? ''))
        if (b.t === 'num') {
          expect(typeof want, at).toBe('number')
          expect(Math.abs(b.a - (want as number)), `${at}: said ${b.a}, check says ${want}`).toBeLessThan(2e-3)
          // easy numbers: whole numbers up to 1000, short decimals, or fractions with a small denominator
          const dec = Math.abs(b.a * 1000 - Math.round(b.a * 1000)) < 1e-9, f = toFrac(b.a, 60)
          expect(Math.abs(b.a), at).toBeLessThanOrEqual(110000)
          expect(dec || f !== null, `${at}: awkward answer ${b.a}`).toBe(true)
        } else if (b.t === 'tf') expect(b.a, at).toBe(want)
        else if (b.t === 'mc') {
          const texts = b.opts.map(o => o[0])
          expect(texts.length, at).toBe(4)
          expect(new Set(texts.map(t => t.replace(/\s+/g, ' '))).size, `${at}: duplicate options ${texts}`).toBe(4)
          if (typeof want === 'number') {
            const m = /^\$(-?)(?:\\frac\{(\d+)\}\{(\d+)\}|(\d+))\$$/
            const val = (t: string) => { const x = m.exec(t); if (!x) throw new Error('not a number option: ' + t); return (x[1] ? -1 : 1) * (x[4] !== undefined ? +x[4] : +x[2] / +x[3]) }
            const good = texts.map(t => Math.abs(val(t) - want) < 6e-4)
            expect(good[0], `${at}: said ${texts[0]}, check says ${want}`).toBe(true)
            expect(new Set(texts.map(t => val(t).toFixed(9))).size, `${at}: equal options ${texts}`).toBe(4)
            const exact = texts.filter(t => Math.abs(val(t) - val(texts[0])) < 1e-9)
            expect(exact.length, at).toBe(1)
          } else {
            expect(texts[0], at).toBe(want)
            expect(texts.filter(t => t === want).length, at).toBe(1)
          }
          for (const o of b.opts.slice(1)) expect(o[1], `${at}: wrong option without a mistake tag`).toBeTruthy()
        }
        // numbers that are shown stay small enough to do in the head
        for (const m of JSON.stringify(b.q).matchAll(/\d+(\.\d+)?/g)) expect(m[0].replace('.', '').replace(/^0+/, '').length, `${at}: long number ${m[0]}`).toBeLessThanOrEqual(4)
        const q = instantiate(it0, seed)
        const right = q.t === 'num' ? String(q.num) : q.right!
        expect(grade(q, right).ok, at).toBe(true)
        if (q.t === 'mc') for (let k = 0; k < 4; k++) expect(grade(q, k).ok).toBe(k === q.right)
        if (i < 120) [b.q, b.sol, b.hint, ...(b.t === 'mc' ? b.opts.map(o => o[0]) : [])].forEach(renderAll)
      }
      expect(prompts.size, `${it0.id} has few variations`).toBeGreaterThanOrEqual(3)
    })
  }
})
