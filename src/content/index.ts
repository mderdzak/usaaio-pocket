import type { Example, Item } from './dsl'
import * as l1 from './linalg1'
import * as l2 from './linalg2'
import * as ca from './calc'
import * as pr from './prob'
import * as m1 from './ml1'
import * as m2 from './ml2'
import * as dl from './dl'
import * as t1 from './torch1'
import * as t2 from './torch2'
import * as py from './python'
import * as ex from './extra'

const mods = [l1, l2, ca, pr, m1, m2, dl, t1, t2, py]
export const ITEMS: Item[] = [...mods.flatMap(m => m.items), ...ex.items]
export const EXAMPLES: Record<string, Example> = Object.assign({}, ...mods.map(m => m.examples))
export const itemById = new Map(ITEMS.map(i => [i.id, i]))
export const itemsBySub = new Map<string, Item[]>()
for (const i of ITEMS) itemsBySub.set(i.sub, [...(itemsBySub.get(i.sub) ?? []), i])
