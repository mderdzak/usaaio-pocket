import { expect } from 'vitest'
import katex from 'katex'

/** Render every $...$ and $$...$$ part. Throws when KaTeX does not understand something. */
const seen = new Set<string>()
export function renderAll(text: string) {
  expect((text.match(/\$/g) ?? []).length % 2, `unbalanced $: ${text}`).toBe(0)
  for (const m of text.matchAll(/\$\$([^$]+)\$\$|\$([^$]+)\$/g)) {
    const tex = m[1] ?? m[2]
    if (seen.has(tex)) continue
    seen.add(tex)
    expect(tex, 'NaN or undefined in math').not.toMatch(/NaN|undefined|Infinity/)
    expect(tex, `slash fraction in math: ${tex}`).not.toMatch(/\d\s*\/\s*\d/)
    expect(tex, `sign clash: ${tex}`).not.toMatch(/[+-]\s*[+-]\s*\d|\\cdot\s*-/)
    katex.renderToString(tex, { throwOnError: true, strict: 'error', displayMode: m[1] !== undefined })
  }
  const prose = text.replace(/\$\$[^$]+\$\$|\$[^$]+\$/g, 'X')
  expect(prose, `dash used as punctuation: ${prose}`).not.toMatch(/[\u2013\u2014]|\s-\s(?!X\.mean|1\b)|\bnull\b(?! space)|undefined|NaN/)
  expect(prose, `negative number outside math: ${prose}`).not.toMatch(/^(?!\[|\(|torch|tensor).*[\s(]-\d|^-\d/)
}

