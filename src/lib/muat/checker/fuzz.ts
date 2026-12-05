import { checkPlan } from '../checker'
import { mulberry32 } from '../prng'
import { VAN_9FT, WXY_8812_ARCH } from '../scenario'
import type { CheckContext, CheckId, Plan, Placement } from '../types'

export { MUAT_SEED } from '../prng'

type Mutation = 'no_overlap' | 'supported' | 'inside_bay' | 'obstruction'

interface FuzzCase {
  index: number
  expected: Mutation | null
  plan: Plan
  ctx: CheckContext
}

const variants: readonly (Mutation | null)[] = [
  null,
  'no_overlap',
  'supported',
  'inside_bay',
  'obstruction',
]
const columns = 5
const rows = 4
const stride = 32

export function* generateFuzzCases(seed: number, n: number): Generator<FuzzCase> {
  const random = mulberry32(seed)
  const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))

  for (let index = 0; index < n; index++) {
    const cells = Array.from({ length: columns * rows }, (_, cell) => cell)
    const count = int(2, 12)
    const stop = int(1, 3)
    const placements: Placement[] = Array.from({ length: count }, (_, cartonIndex) => {
      const [cell] = cells.splice(int(0, cells.length - 1), 1)
      return {
        cartonId: 'F' + (cartonIndex + 1),
        locked: false,
        position: {
          x: 70 + (cell % columns) * stride,
          y: Math.floor(cell / columns) * stride,
          z: 0,
        },
        size: { l: int(8, 30), w: int(8, 30), h: int(8, 30) },
      }
    })
    const ctx: CheckContext = {
      van: VAN_9FT,
      cartons: placements.map(({ cartonId, size }) => ({
        id: cartonId,
        label: cartonId,
        declared: { ...size },
        kg: int(1, 50),
        stop,
      })),
      realObstructions: [WXY_8812_ARCH],
    }

    const expected = variants[index % variants.length]
    const [first, second] = placements
    switch (expected) {
      case 'no_overlap':
        first.position = { ...second.position }
        break
      case 'supported':
        first.position.z = int(1, 20)
        break
      case 'inside_bay':
        first.position.x = VAN_9FT.bay.l - first.size.l + int(1, 7)
        break
      case 'obstruction':
        first.position = { x: int(0, 40), y: int(0, 24), z: 0 }
        break
    }
    yield { index, expected, plan: { plate: VAN_9FT.plate, placements, waiting: [] }, ctx }
  }
}

export function runFuzz(seed: number, n: number) {
  const byCheck: Record<CheckId, number> = {
    no_overlap: 0,
    inside_bay: 0,
    supported: 0,
    unload_order: 0,
    obstruction: 0,
    crush_limit: 0,
  }
  let accepted = 0
  let rejected = 0
  for (const { plan, ctx } of generateFuzzCases(seed, n)) {
    const result = checkPlan(plan, ctx)
    if (result.ok) {
      accepted++
    } else {
      rejected++
      for (const check of new Set(result.failures.map(({ check }) => check))) {
        byCheck[check]++
      }
    }
  }
  return { seed, plans: accepted + rejected, accepted, rejected, byCheck }
}
