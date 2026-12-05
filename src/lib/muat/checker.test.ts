import { describe, expect, it } from 'vitest'
import { CHECK_LABELS, checkPlan, explainFailure } from './checker'
import { POISONED_CASES } from './checker/poisoned'
import { C8_MEASURED, LOAD_ONE_CARTONS, LOAD_ONE_LOCKED, VAN_9FT, WXY_8812_ARCH } from './scenario'
import {
  CHECK_IDS,
  type Carton,
  type CheckContext,
  type Placement,
  type Plan,
  type Rule,
  type Size3,
  type Vec3,
} from './types'

const cube = { l: 20, w: 20, h: 20 }

function place(cartonId: string, position: Vec3, size = cube): Placement {
  return { cartonId, position, size, locked: false }
}

function fixture(...placements: Placement[]): { plan: Plan; ctx: CheckContext } {
  return {
    plan: { plate: VAN_9FT.plate, placements, waiting: [] },
    ctx: {
      van: VAN_9FT,
      cartons: placements.map(({ cartonId, size }) => ({
        id: cartonId,
        label: cartonId,
        declared: size,
        kg: 10,
        stop: 1,
      })),
      realObstructions: [],
    },
  }
}

function rule(kind: Rule['kind'], scope: Rule['scope'], status: Rule['status'] = 'applied'): Rule {
  return {
    id: kind,
    kind,
    scope,
    status,
    quote: 'Arahan kru',
    author: 'Loader Faiz',
    createdAt: '2026-12-05T00:00:00Z',
    noteId: 'test-note',
  }
}

function failedChecks(plan: Plan, ctx: CheckContext) {
  return checkPlan(plan, ctx).failures.map(({ check }) => check)
}

describe('independent checker', () => {
  it('passes all six checks for Load One with C8 measured and C7 waiting', () => {
    const plan: Plan = {
      plate: VAN_9FT.plate,
      placements: [
        ...LOAD_ONE_LOCKED,
        place('C3', { x: 205, y: 0, z: 60 }, { l: 65, w: 65, h: 60 }),
        place('C4', { x: 75, y: 0, z: 0 }, { l: 75, w: 65, h: 60 }),
        place('C5', { x: 80, y: 65, z: 0 }, { l: 120, w: 65, h: 50 }),
        place('C6', { x: 0, y: 100, z: 0 }, { l: 80, w: 30, h: 110 }),
        place('C8', { x: 0, y: 25, z: 0 }, C8_MEASURED),
      ],
      waiting: [
        {
          cartonId: 'C7',
          reason: {
            en: 'The measured cartons and arch do not fit side by side.',
            ms: 'Kotak yang diukur dan lengkung roda tidak muat sebaris.',
            arithmetic: '25 + 70 + 45 = 140 cm > 130 cm',
          },
        },
      ],
    }
    const ctx: CheckContext = {
      van: VAN_9FT,
      cartons: LOAD_ONE_CARTONS.map((carton) =>
        carton.id === 'C8' ? { ...carton, measured: C8_MEASURED } : carton,
      ),
      realObstructions: [WXY_8812_ARCH],
      rules: [rule('no_stack_on_top', { kind: 'carton', cartonId: 'C8' })],
    }
    const input = structuredClone({ plan, ctx })
    expect(checkPlan(plan, ctx)).toEqual({ ok: true, failures: [], checksRun: CHECK_IDS })
    expect({ plan, ctx }).toEqual(input)
  })

  const poisonedIds: Record<(typeof CHECK_IDS)[number], string[]> = {
    no_overlap: ['A', 'B'],
    inside_bay: ['B'],
    supported: ['B'],
    unload_order: ['B', 'A'],
    obstruction: ['B'],
    crush_limit: ['A', 'B'],
  }

  it.each(POISONED_CASES)('rejects only $check: $title', ({ check, plan, ctx }) => {
    const result = checkPlan(plan, ctx)
    expect(result.ok).toBe(false)
    expect(result.checksRun).toEqual(CHECK_IDS)
    expect(result.failures).toEqual([
      { check, cartonIds: poisonedIds[check], message: expect.stringMatching(/\S/) },
    ])
    const explanation = explainFailure(result.failures[0])
    expect(explanation.en).toBe(result.failures[0].message)
    expect(explanation.ms).toMatch(/\S/)
    expect(explanation.ms).not.toBe(explanation.en)
    expect(CHECK_LABELS[check].en).toMatch(/\S/)
    expect(CHECK_LABELS[check].ms).toMatch(/\S/)
  })

  it('uses measured dimensions, allows rotation, and enforces a manifest upright flag', () => {
    const measured = { l: 10, w: 15, h: 25 }
    const declared = { l: 10, w: 15, h: 20 }
    const { plan, ctx } = fixture(place('A', { x: 80, y: 0, z: 0 }, declared))
    ctx.cartons[0] = { ...ctx.cartons[0], declared, measured }
    expect(failedChecks(plan, ctx)).toEqual(['inside_bay'])
    plan.placements[0].size = { l: 25, w: 10, h: 15 }
    expect(checkPlan(plan, ctx).ok).toBe(true)
    ctx.cartons[0].upright = true
    expect(failedChecks(plan, ctx)).toEqual(['inside_bay'])
    plan.placements[0].size = { l: 15, w: 10, h: 25 }
    expect(checkPlan(plan, ctx).ok).toBe(true)
  })

  it('allows exactly the van weight limit and does not count waiting cartons', () => {
    const { plan, ctx } = fixture(
      place('A', { x: 80, y: 0, z: 0 }),
      place('B', { x: 100, y: 0, z: 0 }),
    )
    const waiting: Carton = { id: 'C', label: 'Carton C', declared: cube, kg: 25, stop: 1 }
    ctx.cartons.push(waiting)
    plan.waiting.push({
      cartonId: 'C',
      reason: { en: 'Next trip', ms: 'Trip seterusnya', arithmetic: '' },
    })
    ctx.van = { ...ctx.van, maxLoadKg: 20 }
    expect(checkPlan(plan, ctx).ok).toBe(true)
    ctx.van.maxLoadKg = 19
    expect(checkPlan(plan, ctx).failures).toMatchObject([
      { check: 'inside_bay', cartonIds: ['A', 'B'] },
    ])
  })

  it.each([0, -1, Infinity, NaN])(
    'rejects invalid size %s even if it appears in the manifest',
    (length) => {
      const { plan, ctx } = fixture(place('A', { x: 80, y: 0, z: 0 }, { ...cube, l: length }))
      const failures = failedChecks(plan, ctx)
      expect(failures.length).toBeGreaterThan(0)
      expect(new Set(failures)).toEqual(new Set(['inside_bay']))
    },
  )

  it('rejects a placement missing from the manifest', () => {
    const { plan, ctx } = fixture(place('A', { x: 80, y: 0, z: 0 }))
    ctx.cartons = []
    expect(failedChecks(plan, ctx)).toEqual(['inside_bay'])
  })

  it.each([6, 7])(
    'checks support from multiple cartons when the second patch is %s cm wide',
    (length) => {
      const { plan, ctx } = fixture(
        place('Left', { x: 80, y: 0, z: 0 }, { ...cube, l: 7 }),
        place('Right', { x: 93, y: 0, z: 0 }, { ...cube, l: length }),
        place('Top', { x: 80, y: 0, z: 20 }),
      )
      expect(failedChecks(plan, ctx)).toEqual(length === 7 ? [] : ['supported'])
    },
  )

  it('does not count overlapping support area twice', () => {
    const patchSize: Size3 = { ...cube, l: 8 }
    const { plan, ctx } = fixture(
      place('Left', { x: 80, y: 0, z: 0 }, patchSize),
      place('Right', { x: 82, y: 0, z: 0 }, patchSize),
      place('Top', { x: 80, y: 0, z: 20 }),
    )
    expect(failedChecks(plan, ctx)).toEqual(['no_overlap', 'supported'])
  })

  it('never treats a touching real obstruction as support', () => {
    const { plan, ctx } = fixture(place('A', { x: 0, y: 0, z: 35 }))
    ctx.realObstructions = [WXY_8812_ARCH]
    expect(failedChecks(plan, ctx)).toEqual(['supported'])
  })

  it.each([20, 21])(
    'checks vertical unload blocking at height %s even without contact',
    (height) => {
      const { plan, ctx } = fixture(
        place('Late', { x: 80, y: 0, z: height }),
        place('Early', { x: 80, y: 0, z: 0 }),
      )
      ctx.cartons[0].stop = 2
      const { failures } = checkPlan(plan, ctx)
      expect(failures).toMatchObject([
        { check: 'unload_order', cartonIds: ['Early', 'Late'] },
        ...(height === 20 ? [] : [{ check: 'supported', cartonIds: ['Late'] }]),
      ])
    },
  )

  it('counts the sum of directly resting weights but not the next layer', () => {
    const half = { ...cube, l: 10 }
    const { plan, ctx } = fixture(
      place('Base', { x: 80, y: 0, z: 0 }),
      place('Left', { x: 80, y: 0, z: 20 }, half),
      place('Right', { x: 90, y: 0, z: 20 }, half),
      place('Top', { x: 80, y: 0, z: 40 }),
    )
    ctx.cartons[0].maxTopLoadKg = 20
    expect(checkPlan(plan, ctx).ok).toBe(true)
    ctx.cartons[0].maxTopLoadKg = 19
    expect(checkPlan(plan, ctx).failures).toMatchObject([
      { check: 'crush_limit', cartonIds: ['Base', 'Left', 'Right'] },
    ])
  })

  it('respects a zero top-load limit, even for a weightless top carton', () => {
    const { plan, ctx } = fixture(
      place('Base', { x: 80, y: 0, z: 0 }),
      place('Top', { x: 80, y: 0, z: 20 }),
    )
    ctx.cartons[0].maxTopLoadKg = 0
    ctx.cartons[1].kg = 0
    expect(failedChecks(plan, ctx)).toEqual(['crush_limit'])
  })

  it.each(['applied', 'approved', 'disabled', 'awaiting_approval', 'rejected'] as const)(
    'enforces only active carton rules (%s)',
    (status) => {
      const { plan, ctx } = fixture(
        place('Base', { x: 80, y: 0, z: 0 }),
        place('Top', { x: 80, y: 0, z: 20 }),
        place('Rotated', { x: 100, y: 0, z: 0 }, { ...cube, h: 10 }),
      )
      ctx.cartons[2].declared = { ...cube, l: 10 }
      ctx.rules = [
        rule('no_stack_on_top', { kind: 'carton', cartonId: 'Base' }, status),
        rule('floor_only', { kind: 'carton', cartonId: 'Top' }, status),
        rule('upright', { kind: 'carton', cartonId: 'Rotated' }, status),
      ]
      const { failures } = checkPlan(plan, ctx)
      expect(failures).toMatchObject(
        status === 'applied' || status === 'approved'
          ? [
              { check: 'crush_limit', cartonIds: ['Base', 'Top'] },
              { check: 'crush_limit', cartonIds: ['Top'] },
              { check: 'inside_bay', cartonIds: ['Rotated'] },
            ]
          : [],
      )
    },
  )

  it('ignores a planner obstruction rule whose geometry is absent from reality', () => {
    const { plan, ctx } = fixture(place('A', { x: 0, y: 0, z: 0 }))
    ctx.rules = [
      {
        ...rule('obstruction', { kind: 'van', plate: VAN_9FT.plate }, 'approved'),
        obstruction: WXY_8812_ARCH,
      },
    ]
    expect(checkPlan(plan, ctx).ok).toBe(true)
  })
})
