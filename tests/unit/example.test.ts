import { expect, test } from 'vitest'
import { ITEMS } from '../../src/content'
import { answerText, exampleFor } from '../../src/core/example'
import { instantiate } from '../../src/core/question'

test('a worked example never shows the same question, and avoids the same answer', () => {
  const sameAnswer: string[] = []
  for (const it of ITEMS) for (let k = 0; k < 15; k++) {
    const q = instantiate(it, 'ex' + k), { twin, written } = exampleFor(q)
    expect(written, it.id).toBeTruthy()
    if (it.gen) expect(twin, it.id).toBeTruthy()
    if (!twin) continue
    expect(twin.key).toBe(q.key)
    expect(twin.q + (twin.code ?? ''), it.id).not.toBe(q.q + (q.code ?? ''))
    if (q.t === 'num' && answerText(twin, String) === answerText(q, String)) sameAnswer.push(it.id)
  }
  expect([...new Set(sameAnswer)]).toEqual([])
})
