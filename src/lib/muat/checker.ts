import { FAILURE_COPY, type FailureReason } from './checker/copy'
import {
  boundsOf,
  sharedFootprint,
  spansOverlap,
  unionArea,
  type Bounds,
  type Footprint,
} from './checker/geometry'
import {
  CHECK_IDS,
  type Carton,
  type CheckFailure,
  type CheckFn,
  type CheckId,
  type Placement,
  type RuleKind,
  type Size3,
} from './types'

export { CHECK_LABELS, explainFailure } from './checker/copy'

interface LoadedCarton {
  placement: Placement
  carton: Carton | undefined
  bounds: Bounds
  support: Footprint[]
  directLoads: LoadedCarton[]
}

function fitsBay(bounds: Bounds, size: Size3, bay: Size3): boolean {
  return (
    bounds.x[0] >= 0 &&
    size.l > 0 &&
    bounds.x[1] <= bay.l &&
    bounds.y[0] >= 0 &&
    size.w > 0 &&
    bounds.y[1] <= bay.w &&
    bounds.z[0] >= 0 &&
    size.h > 0 &&
    bounds.z[1] <= bay.h
  )
}

function isRotation(size: Size3, original: Size3): boolean {
  const sides = (dimensions: Size3) =>
    [dimensions.l, dimensions.w, dimensions.h].sort((first, second) => first - second)
  const originalSides = sides(original)
  return sides(size).every((length, index) => length === originalSides[index])
}

export const checkPlan: CheckFn = (plan, ctx) => {
  const failures: CheckFailure[] = []
  function fail(check: CheckId, reason: FailureReason, ...cartonIds: string[]) {
    failures.push({ check, cartonIds, message: FAILURE_COPY[reason].en })
  }

  const cartons = new Map(ctx.cartons.map((carton) => [carton.id, carton]))
  const entries: LoadedCarton[] = plan.placements.map((placement) => ({
    placement,
    carton: cartons.get(placement.cartonId),
    bounds: boundsOf(placement),
    support: [],
    directLoads: [],
  }))
  const obstructions = ctx.realObstructions.map(boundsOf)
  const activeRules = (ctx.rules ?? []).filter(
    ({ scope, status }) =>
      scope.kind === 'carton' && (status === 'applied' || status === 'approved'),
  )
  const hasRule = (cartonId: string, kind: RuleKind) =>
    activeRules.some(
      (rule) =>
        rule.scope.kind === 'carton' && rule.scope.cartonId === cartonId && rule.kind === kind,
    )

  const totalKg = entries.reduce((kg, { carton }) => kg + (carton?.kg ?? 0), 0)
  if (totalKg > ctx.van.maxLoadKg) {
    fail('inside_bay', 'weight', ...plan.placements.map(({ cartonId }) => cartonId))
  }

  for (const [index, first] of entries.entries()) {
    for (const second of entries.slice(index + 1)) {
      const firstId = first.placement.cartonId
      const secondId = second.placement.cartonId
      const sharedBase = sharedFootprint(first.bounds, second.bounds)
      if (sharedBase) {
        if (spansOverlap(first.bounds.z, second.bounds.z)) {
          fail('no_overlap', 'overlap', firstId, secondId)
        }
        if (first.bounds.z[0] === second.bounds.z[1]) {
          first.support.push(sharedBase)
          second.directLoads.push(first)
        }
        if (second.bounds.z[0] === first.bounds.z[1]) {
          second.support.push(sharedBase)
          first.directLoads.push(second)
        }
      }

      if (!first.carton || !second.carton || first.carton.stop === second.carton.stop) continue
      const [early, late] =
        first.carton.stop < second.carton.stop ? [first, second] : [second, first]
      const earlyId = early.placement.cartonId
      const lateId = late.placement.cartonId
      if (
        late.bounds.x[0] < early.bounds.x[0] &&
        spansOverlap(early.bounds.y, late.bounds.y) &&
        spansOverlap(early.bounds.z, late.bounds.z)
      ) {
        fail('unload_order', 'door', earlyId, lateId)
      }
      if (sharedBase && late.bounds.z[0] >= early.bounds.z[1]) {
        fail('unload_order', 'above', earlyId, lateId)
      }
    }
  }

  for (const { placement, carton, bounds, support, directLoads } of entries) {
    const { cartonId, position, size } = placement
    if (!fitsBay(bounds, size, ctx.van.bay)) fail('inside_bay', 'bay', cartonId)
    if (!carton) {
      fail('inside_bay', 'unknown', cartonId)
    } else {
      const actual = carton.measured ?? carton.declared
      if (!isRotation(size, actual)) {
        fail('inside_bay', 'size', cartonId)
      } else if ((carton.upright || hasRule(cartonId, 'upright')) && size.h !== actual.h) {
        fail('inside_bay', 'upright', cartonId)
      }
    }

    if (position.z !== 0 && unionArea(support) * 10 < 7 * size.l * size.w) {
      fail('supported', 'support', cartonId)
    }
    if (obstructions.some((box) => sharedFootprint(box, bounds) && spansOverlap(box.z, bounds.z))) {
      fail('obstruction', 'obstruction', cartonId)
    }

    if (position.z !== 0 && hasRule(cartonId, 'floor_only')) {
      fail('crush_limit', 'floor', cartonId)
    }
    if (directLoads.length > 0) {
      const loadIds = directLoads.map(({ placement }) => placement.cartonId)
      const topKg = directLoads.reduce((kg, { carton }) => kg + (carton?.kg ?? 0), 0)
      const limit = carton?.maxTopLoadKg
      if (limit === 0 || hasRule(cartonId, 'no_stack_on_top')) {
        fail('crush_limit', 'noStack', cartonId, ...loadIds)
      } else if (limit !== undefined && topKg > limit) {
        fail('crush_limit', 'topLoad', cartonId, ...loadIds)
      }
    }
  }
  return { ok: failures.length === 0, failures, checksRun: [...CHECK_IDS] }
}
