import { VAN_9FT, WXY_8812_ARCH } from '../scenario'
import type { Carton, CheckContext, CheckId, Plan, Rule, Vec3 } from '../types'

type PoisonedCase = { check: CheckId; title: string; plan: Plan; ctx: CheckContext }

const size = { l: 20, w: 20, h: 20 }
const disabledArchRule: Rule = {
  id: 'poisoned-arch',
  kind: 'obstruction',
  scope: { kind: 'van', plate: VAN_9FT.plate },
  status: 'disabled',
  quote: 'Ada lengkung roda di kiri belakang.',
  author: 'Loader Faiz',
  createdAt: '2026-12-05T00:00:00Z',
  noteId: 'poisoned-note',
  obstruction: WXY_8812_ARCH,
}

function makeCase(
  check: CheckId,
  title: string,
  secondPosition: Vec3,
  firstCarton?: Partial<Carton>,
): PoisonedCase {
  return {
    check,
    title,
    ctx: {
      van: VAN_9FT,
      cartons: [
        { id: 'A', label: 'Carton A', declared: size, stop: 1, kg: 10, ...firstCarton },
        { id: 'B', label: 'Carton B', declared: size, stop: 1, kg: 10 },
      ],
      realObstructions: [WXY_8812_ARCH],
      rules: [disabledArchRule],
    },
    plan: {
      plate: VAN_9FT.plate,
      placements: [
        { cartonId: 'A', position: { x: 80, y: 0, z: 0 }, size, locked: false },
        { cartonId: 'B', position: secondPosition, size, locked: false },
      ],
      waiting: [],
    },
  }
}

export const POISONED_CASES: PoisonedCase[] = [
  makeCase('no_overlap', 'Two cartons overlap', { x: 90, y: 0, z: 0 }),
  makeCase('inside_bay', 'Carton extends past the bay', { x: 260, y: 0, z: 0 }),
  makeCase('supported', 'Carton floats above the floor', { x: 100, y: 0, z: 1 }),
  makeCase(
    'unload_order',
    'A later stop blocks the rear door',
    { x: 100, y: 0, z: 0 },
    { stop: 2 },
  ),
  makeCase('obstruction', 'Carton hits the arch with the van rule off', { x: 0, y: 0, z: 0 }),
  makeCase(
    'crush_limit',
    'Top carton exceeds the lower carton’s limit',
    { x: 80, y: 0, z: 20 },
    { maxTopLoadKg: 5 },
  ),
]
