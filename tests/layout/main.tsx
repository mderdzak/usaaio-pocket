// Shows every question, solution and example the way the app does, so scripts/layout.cjs can look for anything too wide.
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import 'katex/dist/katex.min.css'
import '../../src/ui/styles.css'
import { GROUPS } from '../../src/content/groups'
import { MAKERS, VARIANTS } from '../../src/content/group-problems'
import { Rng } from '../../src/core/rng'
import { AnswerBoxes, ConceptCard, YesNo } from '../../src/ui/Groups'
import { EXAMPLES, ITEMS } from '../../src/content'
import { FORMULAS } from '../../src/content/formulas'
import { exampleFor } from '../../src/core/example'
import { instantiate, type Question } from '../../src/core/question'
import { Body, Feedback, Prompt, Reviewed, solved } from '../../src/ui/QuestionView'
import { Code, Rich } from '../../src/ui/Rich'

const root = createRoot(document.getElementById('root')!)
const wrong = (q: Question) => q.t === 'order' ? [...q.seq!].reverse() : q.t === 'num' ? String(q.wrong?.[0]?.[0] ?? '-1234') : ((q.right! + 1) % (q.t === 'tf' ? 2 : (q.opts ?? q.lines)!.length))
const card = (id: string, n: React.ReactNode) => <div key={id} data-id={id} className="page">{n}</div>
Object.assign(window, {
  total: ITEMS.length,
  show(from: number, to: number, seeds: number) {
    flushSync(() => root.render(<>{ITEMS.slice(from, to).flatMap(it => Array.from({ length: it.gen ? seeds : 1 }, (_, k) => {
      const q = instantiate(it, 'layout' + k), { twin } = exampleFor(q)
      return card(`${it.id}#${k}`, <><Prompt q={q} /><Body q={q} value={null} set={() => {}} done={false} /><div className="hint"><Rich>{q.hint}</Rich></div><Reviewed q={q} ans={solved(q)} /><Feedback q={q} ans={wrong(q) as never} />{twin && k === 0 && <div className="sheet-in"><Prompt q={twin} />{twin.t !== 'num' && <Body q={twin} value={solved(twin)} set={() => {}} done />}<p><Rich>{twin.sol}</Rich></p></div>}</>)
    }))}</>))
  },
  extras() {
    flushSync(() => root.render(<>{Object.entries(EXAMPLES).map(([s, e]) => card('example ' + s, <div className="sheet-in"><p className="prompt"><Rich>{e.q}</Rich></p>{e.code && <Code>{e.code}</Code>}<ol className="steps">{e.steps.map((x, i) => <li key={i}><Rich>{x}</Rich></li>)}</ol></div>))}
      {FORMULAS.map(f => card('formula ' + f.id, <article className="card formula"><h3>{f.name}</h3><Rich>{`$$${f.tex}$$`}</Rich><p><Rich>{f.vars}</Rich></p><p><Rich>{f.when}</Rich></p><p><Rich>{f.ex}</Rich></p></article>))}
      {GROUPS.flatMap(g => g.concepts).flatMap(c => [card('concept ' + c.id, <ConceptCard id={c.id} />), ...Array.from({ length: 24 }, (_, i) => {
        const p = MAKERS[c.problem](new Rng('layout' + i), i % (VARIANTS[c.problem] ?? 1)), wide = p.a.map((_, k) => ['-13/20', '-12.75'][k % 2])
        return card(`formula problem ${c.id} ${i}`, <><p className="prompt"><Rich>{p.q}</Rich></p>{p.boxes.t === 'yesno' ? <YesNo ms={p.boxes.ms} value={[]} set={() => {}} done={false} /> : <AnswerBoxes p={p} value={wide} at={0} pick={() => {}} done={false} />}<div className="fb bad"><p><Rich>{p.next(p.a.map(x => x + 1))}</Rich></p><ol className="steps">{p.sol.map((t, k) => <li key={k}><Rich>{t}</Rich></li>)}</ol></div></>)
      })])}</>))
  },
})
