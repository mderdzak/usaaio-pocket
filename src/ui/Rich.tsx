import katex from 'katex'
import { memo, type ReactNode } from 'react'

const cache = new Map<string, string>()
function tex(s: string, block: boolean): string {
  const k = (block ? 'b' : 'i') + s
  let h = cache.get(k)
  if (!h) { h = katex.renderToString(block ? s : `\\displaystyle ${s}`, { displayMode: block, throwOnError: false }); if (cache.size > 3000) cache.clear(); cache.set(k, h) }
  return h
}
/** Text with $inline$ and $$block$$ math. */
export const Rich = memo(function Rich({ children }: { children: string }): ReactNode {
  return children.split(/(\$\$[^$]+\$\$|\$[^$]+\$[.,;:?!)]*)/g).map((p, i) => {
    if (!p) return null
    if (p.startsWith('$$')) return <span key={i} className="tex-block" dangerouslySetInnerHTML={{ __html: tex(p.slice(2, -2), true) }} />
    if (p.startsWith('$')) { // punctuation right after the math stays with it, so a line never starts with a comma
      const end = p.lastIndexOf('$')
      return <span key={i} className="tex" dangerouslySetInnerHTML={{ __html: tex(p.slice(1, end), false) + p.slice(end + 1) }} />
    }
    return p
  })
})
const CODE = /^(\(?[a-zA-Z_][\w.]*[([]|\[|\(\d|\(N|torch\.|\w+ = |X - |x\.|model\.|scaler\.|__\w+__$|df)/
/** True for options and steps that are code, not prose. */
export const isCode = (s: string) => !s.includes('$') && CODE.test(s) && !/[a-z] [a-z]+ [a-z]+ [a-z]/.test(s)
export const Text = ({ children }: { children: string }) => (isCode(children) ? <code>{children}</code> : <Rich>{children}</Rich>)
export const Code = ({ children }: { children: string }) => <pre className="code"><code>{children}</code></pre>
