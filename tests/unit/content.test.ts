import { describe, expect, it } from 'vitest'
import { EXAMPLES, ITEMS, itemsBySub } from '../../src/content'
import { FORMULAS } from '../../src/content/formulas'
import { grade, instantiate } from '../../src/core/question'
import { Rng } from '../../src/core/rng'
import { SUBTOPICS, TOPICS } from '../../src/core/taxonomy'
import { renderAll } from './render'

describe('handwritten questions', () => {
  it('are well formed and render', () => {
    for (const i of ITEMS.filter(x => !x.gen)) {
      const b = i.make(new Rng('x'))
      ;[b.q, b.sol, b.hint].forEach(renderAll)
      if (b.t === 'mc') {
        expect(new Set(b.opts.map(o => o[0])).size, i.id).toBe(4)
        b.opts.forEach((o, k) => { renderAll(o[0]); if (k) expect(o[1], i.id).toBeTruthy() })
      }
      if (b.t === 'spot') { b.lines.forEach(renderAll); expect(b.bad).toBeLessThan(b.lines.length); expect(b.tag, i.id).toBeTruthy() }
      if (b.t === 'order') { b.steps.forEach(renderAll); expect(new Set(b.steps).size).toBe(b.steps.length); const q = instantiate(i, 's'); expect(grade(q, q.seq!).ok).toBe(true); expect(grade(q, q.seq!.slice().reverse()).ok).toBe(false) }
    }
  })
})

describe('coverage', () => {
  it('ids are unique and map to a real subtopic', () => {
    expect(new Set(ITEMS.map(i => i.id)).size).toBe(ITEMS.length)
    for (const i of ITEMS) expect(SUBTOPICS.some(s => s.id === i.sub), i.id).toBe(true)
  })
  it('every topic has 12 or more questions, 3 per difficulty, and mixed types', () => {
    for (const t of TOPICS) {
      const its = t.subs.flatMap(s => itemsBySub.get(s.id) ?? [])
      expect(its.length, t.id).toBeGreaterThanOrEqual(12)
      for (const d of [1, 2, 3]) expect(its.filter(i => i.d === d).length, `${t.id} level ${d}`).toBeGreaterThanOrEqual(3)
      expect(new Set(its.map(i => { const b = i.make(new Rng('x')); return b.code ? 'code' : b.t })).size, `${t.id} types`).toBeGreaterThanOrEqual(3)
    }
  })
  it('every subtopic has 4 or more questions with every level, 2 hard ones, and a worked example', () => {
    for (const s of SUBTOPICS) {
      const its = itemsBySub.get(s.id) ?? []
      expect(its.length, s.id).toBeGreaterThanOrEqual(4)
      expect(its.filter(i => i.d === 1).length, s.id).toBeGreaterThanOrEqual(1)
      expect(its.filter(i => i.d === 2).length, s.id).toBeGreaterThanOrEqual(1)
      expect(its.filter(i => i.d === 3).length, s.id).toBeGreaterThanOrEqual(2)
      expect(EXAMPLES[s.id], s.id).toBeTruthy()
      ;[EXAMPLES[s.id].q, ...EXAMPLES[s.id].steps].forEach(renderAll)
    }
  })
  it('code fits on a phone', () => {
    for (const i of ITEMS) for (const k of ['a', 'b', 'c']) for (const line of (i.make(new Rng(k)).code ?? '').split('\n')) expect(line.length, `${i.id}: ${line}`).toBeLessThanOrEqual(42)
    for (const e of Object.values(EXAMPLES)) for (const line of (e.code ?? '').split('\n')) expect(line.length, line).toBeLessThanOrEqual(42)
  })
  it('formula cards render and cover every topic', () => {
    for (const t of TOPICS) expect(FORMULAS.some(f => f.topic === t.id), t.id).toBe(true)
    for (const f of FORMULAS) [`$$${f.tex}$$`, f.vars, f.when, f.ex].forEach(renderAll)
  })
})
