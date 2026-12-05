import { describe, expect, it } from 'vitest'
import { effectiveSize, packLoad, swapVan } from './packer'
import {
  C8_MEASURED,
  LOAD_ONE_CARTONS,
  LOAD_ONE_LOCKED,
  VAN_7FT,
  VAN_9FT,
  WXY_8812_ARCH,
} from './scenario'
import { LOAD_TWO_CARTONS, LOAD_TWO_LOCKED } from './scenario-load-two'
import type { Box, Carton, PackInput, Placement, Plan, Rule, Size3 } from './types'

const size = (l: number, w: number, h: number): Size3 => ({ l, w, h })
const carton = (id: string, declared: Size3, extra: Partial<Carton> = {}): Carton => ({
  id,
  label: id,
  declared,
  kg: 10,
  stop: 1,
  ...extra,
})
const locked = (item: Carton, x = 0, y = 0, z = 0): Placement => ({
  cartonId: item.id,
  position: { x, y, z },
  size: item.declared,
  locked: true,
})
const rule = (kind: Rule['kind'], cartonId: string, extra: Partial<Rule> = {}): Rule => ({
  id: `${kind}-${cartonId}`,
  kind,
  scope: { kind: 'carton', cartonId },
  quote: '',
  author: 'Crew',
  createdAt: '2026-12-05T03:00:00Z',
  noteId: 'note',
  status: 'applied',
  ...extra,
})
const arch = rule('obstruction', '', {
  scope: { kind: 'van', plate: VAN_9FT.plate },
  obstruction: WXY_8812_ARCH,
  status: 'approved',
})
const one: PackInput = {
  van: VAN_9FT,
  cartons: LOAD_ONE_CARTONS,
  locked: LOAD_ONE_LOCKED,
  rules: [],
}
const two: PackInput = { ...one, cartons: LOAD_TWO_CARTONS, locked: LOAD_TWO_LOCKED }
const measured: PackInput = {
  ...one,
  cartons: one.cartons.map((item) =>
    item.id === 'C8' ? { ...item, measured: C8_MEASURED } : item,
  ),
  rules: [arch, rule('no_stack_on_top', 'C8', { quote: 'Washer jangan tindih' })],
}
const load = (
  bay: Size3,
  cartons: Carton[],
  straps: Placement[] = [],
  rules: Rule[] = [],
): PackInput => ({
  van: { ...VAN_9FT, bay },
  cartons,
  locked: straps,
  rules,
})

const bounds = ({ position: { x, y, z }, size: { l, w, h } }: Box) => [
  [x, x + l],
  [y, y + w],
  [z, z + h],
]
function intersects(first: Box, second: Box, axes = [0, 1, 2]) {
  const left = bounds(first)
  const right = bounds(second)
  return axes.every((axis) => left[axis][0] < right[axis][1] && right[axis][0] < left[axis][1])
}

function validate(input: PackInput, plan: Plan, obstacles: Box[] = []): string[] {
  const faults: string[] = []
  const items = new Map(input.cartons.map((item) => [item.id, item]))
  const { placements } = plan
  const ids = [...placements, ...plan.waiting].map(({ cartonId }) => cartonId).sort()
  if (ids.join() !== [...items.keys()].sort().join()) faults.push('manifest')
  if (placements.reduce((kg, box) => kg + items.get(box.cartonId)!.kg, 0) > input.van.maxLoadKg)
    faults.push('weight')
  for (const box of placements) {
    const item = items.get(box.cartonId)!
    const rules = input.rules.filter(
      (entry) =>
        ['approved', 'applied'].includes(entry.status) &&
        entry.scope.kind === 'carton' &&
        entry.scope.cartonId === item.id,
    )
    const actual =
      item.measured ??
      [...rules].reverse().find((entry) => entry.kind === 'dimension_correction' && entry.size)
        ?.size ??
      item.declared
    const bay = input.van.bay
    const correctBase =
      (box.size.l === actual.l && box.size.w === actual.w) ||
      (box.size.w === actual.l && box.size.l === actual.w)
    if (
      !correctBase ||
      box.size.h !== actual.h ||
      bounds(box).some(([start, end], axis) => start < 0 || end > [bay.l, bay.w, bay.h][axis])
    )
      faults.push(`inside:${item.id}`)
    if (obstacles.some((solid) => intersects(box, solid))) faults.push(`obstruction:${item.id}`)
    const rest = placements.filter((other) => other !== box)
    if (rest.some((other) => intersects(box, other))) faults.push(`overlap:${item.id}`)
    if (box.position.z > 0) {
      if (rules.some((entry) => entry.kind === 'floor_only')) faults.push(`floor:${item.id}`)
      const bases = rest.filter((other) => bounds(other)[2][1] === box.position.z)
      const xs = [...new Set([box, ...bases].flatMap((base) => bounds(base)[0]))].sort(
        (left, right) => left - right,
      )
      const ys = [...new Set([box, ...bases].flatMap((base) => bounds(base)[1]))].sort(
        (left, right) => left - right,
      )
      let area = 0
      for (const [index, x] of xs.slice(1).entries()) {
        for (const [offset, y] of ys.slice(1).entries()) {
          const coversCell = (surface: Box) =>
            surface.position.x <= xs[index] &&
            xs[index] < bounds(surface)[0][1] &&
            surface.position.y <= ys[offset] &&
            ys[offset] < bounds(surface)[1][1]
          if (coversCell(box) && bases.some(coversCell)) area += (x - xs[index]) * (y - ys[offset])
        }
      }
      if (area / (box.size.l * box.size.w) < 0.7) faults.push(`support:${item.id}`)
    }
    const above = rest.filter(
      (other) => other.position.z === bounds(box)[2][1] && intersects(box, other, [0, 1]),
    )
    const noTop =
      item.fragile ||
      item.noStandardCover ||
      item.maxTopLoadKg === 0 ||
      rules.some((entry) => entry.kind === 'no_stack_on_top')
    if (
      (noTop && above.length) ||
      above.reduce((sum, other) => sum + items.get(other.cartonId)!.kg, 0) >
        (item.maxTopLoadKg ?? Infinity)
    )
      faults.push(`crush:${item.id}`)
    for (const later of rest.filter((other) => items.get(other.cartonId)!.stop > item.stop)) {
      if (
        (intersects(later, box, [1, 2]) && later.position.x < box.position.x) ||
        (intersects(later, box, [0, 1]) && later.position.z >= bounds(box)[2][1])
      )
        faults.push(`unload:${item.id}`)
    }
  }
  return faults
}

function checked(input: PackInput, obstacles: Box[] = []) {
  const plan = packLoad(input)
  expect(validate(input, plan, obstacles)).toEqual([])
  expect(plan.plate).toBe(input.van.plate)
  for (const strap of input.locked) expect(plan.placements).toContainEqual(strap)
  return plan
}

describe('worked loads', () => {
  it('packs the declared load without moving straps or mutating its input', () => {
    const input = structuredClone(one)
    const plan = checked(input, [WXY_8812_ARCH])
    expect(plan.waiting).toEqual([])
    expect(plan.placements).toHaveLength(8)
    expect(packLoad(input)).toEqual(plan)
    expect(input).toEqual(one)
  })

  it('fits the declared rear row exactly with the arch on', () => {
    const plan = checked({ ...one, rules: [arch] }, [WXY_8812_ARCH])
    expect(plan.waiting).toEqual([])
    expect(plan.placements.filter((box) => box.position.x === 0).map((box) => box.size.w)).toEqual([
      60, 45,
    ])
  })

  it('explains the measured rear-row overflow in dock Malay', () => {
    const plan = checked(measured, [WXY_8812_ARCH])
    expect(plan.waiting).toEqual([
      {
        cartonId: 'C7',
        reason: {
          arithmetic: '25 + 70 + 45 = 140 cm > 130 cm',
          ms: 'C7 tunggu trip kedua: baris belakang perlu 25 + 70 + 45 = 140 cm, van cuma 130 cm.',
          en: expect.stringContaining('rear row'),
        },
      },
    ])
    const changed = { ...measured, van: { ...VAN_9FT, bay: { ...VAN_9FT.bay, w: 135 } } }
    expect(checked(changed, [WXY_8812_ARCH]).waiting[0].reason.arithmetic).toBe(
      '25 + 70 + 45 = 140 cm > 135 cm',
    )
  })

  it('uses the same next-shift manifest for both sides of the arch demo', () => {
    const off = checked({ ...two, rules: [{ ...arch, status: 'disabled' }] })
    const on = checked({ ...two, rules: [arch] }, [WXY_8812_ARCH])
    expect(validate(two, off, [WXY_8812_ARCH])).toEqual(['obstruction:N4'])
    expect(off.waiting).toEqual([])
    expect(on.waiting).toEqual([])
  })

  it.each<Partial<Rule>>([
    { status: 'rejected' },
    { status: 'awaiting_approval' },
    { scope: { kind: 'van', plate: VAN_7FT.plate } },
    { scope: { kind: 'carton', cartonId: 'N4' } },
    { kind: 'upright' },
  ])('ignores an inapplicable obstruction: %j', (change) => {
    expect(packLoad({ ...two, rules: [{ ...arch, ...change }] })).toEqual(packLoad(two))
  })

  it('re-straps at the smaller cab, keeps failed straps off the loose list, and can swap back', () => {
    const snapshot = structuredClone(measured)
    const smaller = swapVan(measured, VAN_7FT)
    expect(smaller.locked).toEqual([locked(measured.cartons[0], 50)])
    const plan = checked(structuredClone(smaller))
    expect(plan.waiting.map(({ cartonId }) => cartonId)).toEqual(['C2', 'C5', 'C8', 'C7'])
    expect(plan.waiting[0].reason.arithmetic).toBe('65 + 65 = 130 cm > 100 cm')
    expect(swapVan(smaller, VAN_9FT).locked).toEqual(LOAD_ONE_LOCKED)
    expect(measured).toEqual(snapshot)
  })
})

describe('packing constraints', () => {
  it('keeps fractional face alignment inside the bay without rounding carton dimensions', () => {
    const side = 14 * 0.1
    const plan = checked(load(size(3.6, side, 1), [carton('F', size(side, side, 1))]))
    expect(plan.waiting).toEqual([])
  })

  it('prefers measurements, then the last active correction for this carton, then the manifest', () => {
    const box = carton('D', size(7, 5, 10))
    const corrected = size(7, 6, 10)
    const rules = [
      rule('dimension_correction', 'D', { size: corrected }),
      rule('dimension_correction', 'D', { size: size(7, 8, 10), status: 'disabled' }),
      rule('dimension_correction', 'X', { size: size(7, 9, 10) }),
    ]
    expect(effectiveSize(box, [])).toEqual(box.declared)
    expect(effectiveSize(box, rules)).toEqual(corrected)
    expect(effectiveSize({ ...box, measured: C8_MEASURED }, rules)).toEqual(C8_MEASURED)
    expect(checked(load(size(10, 10, 10), [box], [], rules)).placements[0].size).toEqual(corrected)
  })

  it('rotates in the floor plane and never tips an upright carton', () => {
    const item = carton('A', size(6, 10, 8))
    const rules = [rule('upright', 'A')]
    expect(checked(load(size(10, 6, 8), [item], [], rules)).placements[0].size).toEqual(
      size(10, 6, 8),
    )
    expect(checked(load(size(10, 8, 6), [item], [], rules)).waiting[0].reason.arithmetic).toBe(
      '8 cm > 6 cm',
    )
  })

  it('holds only active requests and physically reserves pinned cargo before later stops', () => {
    const items = ['A', 'B', 'C'].map((id, index) =>
      carton(id, size(10, 10, 10), { stop: 3 - index }),
    )
    const input = load(
      size(10, 10, 10),
      items,
      [],
      [
        rule('hold_for_trip_2', 'B', { status: 'approved' }),
        rule('pin_aboard', 'C'),
        rule('hold_for_trip_2', 'C', { status: 'awaiting_approval' }),
      ],
    )
    const plan = checked(input)
    expect(plan.placements.map((box) => box.cartonId)).toEqual(['C'])
    expect(plan.waiting.find((box) => box.cartonId === 'B')?.reason.ms).toContain('asingkan')
  })

  it('counts strapped weight and accepts exactly the payload limit', () => {
    const items = ['A', 'B', 'C'].map((id) => carton(id, size(2, 2, 2)))
    const input = load(size(20, 10, 10), items, [locked(items[0])])
    input.van.maxLoadKg = 20
    expect(checked(input).waiting[0].reason.arithmetic).toBe('20 + 10 = 30 kg > 20 kg')
  })

  it.each([69, 70])(
    'requires 70 percent union support across two cartons (actual: %i)',
    (percent) => {
      const bases = [carton('L', size(10, 30, 5)), carton('R', size(10, percent - 30, 5))]
      const item = carton('T', size(10, 100, 5))
      const plan = checked(
        load(size(10, 100, 10), [...bases, item], [locked(bases[0]), locked(bases[1], 0, 60)]),
      )
      if (percent === 70) expect(plan.placements[2].position.z).toBe(5)
      else expect(plan.waiting[0].reason.arithmetic).toBe('690 / 1000 cm² < 70%')
    },
  )

  it('does not use an obstruction as a supporting surface', () => {
    const item = carton('T', size(10, 10, 5))
    const obstruction = { ...WXY_8812_ARCH, size: item.declared }
    const plan = checked(load(size(10, 10, 10), [item], [], [{ ...arch, obstruction }]), [
      obstruction,
    ])
    expect(plan.placements).toHaveLength(0)
    expect(plan.waiting[0].reason.arithmetic).toBe('0 / 100 cm² < 70%')
  })

  it.each<Partial<Carton>>([
    { fragile: true },
    { noStandardCover: 'glass' },
    { noStandardCover: 'liquid' },
    { maxTopLoadKg: 0 },
  ])('keeps %j free of anything on top', (extra) => {
    const base = carton('B', size(10, 10, 5), extra)
    const plan = checked(load(size(10, 10, 10), [base, carton('T', base.declared)], [locked(base)]))
    expect(plan.waiting.map((box) => box.cartonId)).toEqual(['T'])
  })

  it.each([rule('floor_only', 'T'), rule('no_stack_on_top', 'B')])(
    'enforces the carton rule %j',
    (restriction) => {
      const base = carton('B', size(10, 10, 5))
      const input = load(
        size(10, 10, 10),
        [base, carton('T', base.declared)],
        [locked(base)],
        [restriction],
      )
      expect(checked(input).waiting).toHaveLength(1)
      expect(
        checked({ ...input, rules: [{ ...restriction, status: 'disabled' }] }).waiting,
      ).toEqual([])
    },
  )

  it('adds all direct loads, not just the last carton placed on a base', () => {
    const base = carton('B', size(20, 10, 5), { maxTopLoadKg: 15 })
    const upper = carton('T1', size(10, 10, 5), { kg: 6 })
    const input = load(
      size(20, 10, 10),
      [base, upper, carton('T2', upper.declared)],
      [locked(base), locked(upper, 0, 0, 5)],
    )
    expect(checked(input).waiting[0].reason.arithmetic).toBe('6 + 10 = 16 kg > 15 kg')
  })

  it('will not slide fragile cargo under a supported overhang', () => {
    const base = carton('B', size(10, 70, 5))
    const slab = carton('S', size(10, 100, 5))
    const parcel = carton('P', size(10, 30, 5), { noStandardCover: 'liquid' })
    const input = load(
      size(10, 100, 10),
      [base, slab, parcel],
      [locked(base), locked(slab, 0, 0, 5)],
    )
    expect(checked(input).waiting[0].reason.arithmetic).toBe('10 kg > 0 kg')
  })

  it.each([false, true])(
    'never traps an earlier stop behind or underneath a later one (stack: %s)',
    (stack) => {
      const first = carton('E', size(10, 10, 5))
      const second = carton('L', first.declared, { stop: 2 })
      const input = load(
        size(stack ? 10 : 20, 10, stack ? 10 : 5),
        [first, second],
        [locked(first, stack ? 0 : 10)],
      )
      expect(checked(input).waiting[0].reason.arithmetic).toContain('stop 1 < stop 2')
    },
  )
})

it('detects poisoned overlap, outside-bay and unsupported placements independently', () => {
  const plan = packLoad(one)
  for (const [index, fault] of ['overlap', 'inside', 'support'].entries()) {
    const bad = structuredClone(plan)
    const target = bad.placements.find((box) => box.cartonId === 'C8')!
    target.position = [
      { x: 0, y: 50, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ][index]
    expect(validate(one, bad)).toContain(`${fault}:C8`)
  }
})

it('validates 200 deterministic generated manifests (seed 8812)', () => {
  let seed = 8812
  const draw = (limit: number) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return Math.floor((seed / 2 ** 32) * limit)
  }
  for (let sample = 0; sample < 200; sample++) {
    const unit = sample % 2 ? 1 : 0.1
    const dimension = (limit: number) => (10 + draw(limit)) * unit
    const items = Array.from({ length: 8 }, (_, index) =>
      carton(`F${index}`, size(dimension(70), dimension(65), dimension(50)), {
        stop: 1 + draw(3),
        kg: 1 + draw(35),
        fragile: draw(8) === 0,
        maxTopLoadKg: draw(3) === 0 ? draw(30) : undefined,
      }),
    )
    const bay = size(dimension(130), dimension(110), dimension(100))
    const rules = [rule('pin_aboard', `F${draw(8)}`), rule('floor_only', `F${draw(8)}`)]
    const obstacle = { ...WXY_8812_ARCH, size: size(bay.l / 5, bay.w / 6, bay.h / 4) }
    const input = load(bay, items, [], [...rules, { ...arch, obstruction: obstacle }])
    input.van.maxLoadKg = 50 + draw(100)
    const plan = checked(input, [obstacle])
    expect(packLoad(input)).toEqual(plan)
  }
})
