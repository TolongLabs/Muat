import type { Carton, PackFn, PackInput, Rule, Size3, Van, WaitingCarton } from './types'
import { reason } from './packer/reasons'
import { findSpace, type BayState, type Freight } from './packer/search'

const active = (rule: Rule) => rule.status === 'approved' || rule.status === 'applied'
const forCarton = (carton: Carton, rule: Rule) =>
  active(rule) && rule.scope.kind === 'carton' && rule.scope.cartonId === carton.id

export function effectiveSize(carton: Carton, rules: Rule[]): Size3 {
  return (
    carton.measured ??
    rules.reduce<Size3>(
      (size, rule) =>
        forCarton(carton, rule) && rule.kind === 'dimension_correction' && rule.size
          ? rule.size
          : size,
      carton.declared,
    )
  )
}

interface ManifestItem extends Freight {
  held: boolean
  pinned: boolean
}

function manifest(input: PackInput) {
  return new Map(
    input.cartons.map((carton) => {
      const kinds = new Set(
        input.rules.filter((rule) => forCarton(carton, rule)).map((rule) => rule.kind),
      )
      const item: ManifestItem = {
        carton,
        size: effectiveSize(carton, input.rules),
        floorOnly: kinds.has('floor_only'),
        noTop: !!(
          carton.fragile ||
          carton.noStandardCover ||
          carton.maxTopLoadKg === 0 ||
          kinds.has('no_stack_on_top')
        ),
        held: kinds.has('hold_for_trip_2'),
        pinned: kinds.has('pin_aboard'),
      }
      return [carton.id, item]
    }),
  )
}

function bayState(input: PackInput, items: Map<string, ManifestItem>): BayState {
  return {
    van: input.van,
    obstacles: input.rules.flatMap((rule) =>
      active(rule) &&
      rule.kind === 'obstruction' &&
      rule.scope.kind === 'van' &&
      rule.scope.plate === input.van.plate &&
      rule.obstruction
        ? [rule.obstruction]
        : [],
    ),
    cargo: input.locked.map((box) => {
      const freight = items.get(box.cartonId)
      if (!freight) throw new Error(`Strapped carton ${box.cartonId} is missing from the manifest`)
      return { box, freight }
    }),
  }
}

type Transfer = PackInput & { strapQueue?: string[] }

function heldWait(item: Freight) {
  return reason(
    item.carton.id,
    `the dispatcher reserved it for trip two`,
    `dispatcher dah asingkan kotak ini untuk trip kedua`,
    `trip 1: 0 kg; trip 2: ${item.carton.kg} kg`,
  )
}

function restrap(ids: string[], state: BayState, items: Map<string, ManifestItem>) {
  const waiting: WaitingCarton[] = []
  for (const id of ids) {
    const item = items.get(id)
    if (!item || state.cargo.some(({ box }) => box.cartonId === id)) continue
    const result = item.held ? { wait: heldWait(item) } : findSpace(item, state, 'cab-wall')
    if ('box' in result) state.cargo.push({ box: result.box, freight: item })
    else waiting.push({ cartonId: id, reason: result.wait })
  }
  return waiting
}

export function swapVan(input: PackInput, newVan: Van): PackInput {
  const { strapQueue = [] }: Transfer = input
  const moved: Transfer = { ...input, van: newVan, locked: [] }
  const items = manifest(moved)
  const state = bayState(moved, items)
  const straps = [...new Set([...input.locked.map((box) => box.cartonId), ...strapQueue])]
  const waiting = restrap(straps, state, items)
  moved.locked = state.cargo.map(({ box }) => box)
  moved.strapQueue = waiting.map(({ cartonId }) => cartonId)
  return moved
}

const volume = ({ size }: Freight) => size.l * size.w * size.h

export const packLoad: PackFn = (input) => {
  const items = manifest(input)
  const state = bayState(input, items)
  const { strapQueue = [] }: Transfer = input
  const waiting = restrap(strapQueue, state, items)
  const assigned = new Set([...strapQueue, ...state.cargo.map(({ box }) => box.cartonId)])
  const multiStop = input.cartons.some((carton) => carton.stop > 1)
  const loose = [...items.values()]
    .filter((item) => !assigned.has(item.carton.id))
    .sort(
      (left, right) =>
        Number(right.pinned) - Number(left.pinned) ||
        right.carton.stop - left.carton.stop ||
        volume(right) - volume(left),
    )
  for (const item of loose) {
    const lane = multiStop && item.carton.stop === 1 ? 'rear' : 'normal'
    const result = item.held ? { wait: heldWait(item) } : findSpace(item, state, lane)
    if ('box' in result) state.cargo.push({ box: result.box, freight: item })
    else waiting.push({ cartonId: item.carton.id, reason: result.wait })
  }
  return { plate: input.van.plate, placements: state.cargo.map(({ box }) => box), waiting }
}
