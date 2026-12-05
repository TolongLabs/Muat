import type { Box, Carton, Placement, Size3, Van } from '../types'
import {
  alignEnd,
  anchors,
  blocksUnload,
  endX,
  endY,
  orientations,
  rowSpace,
  sharedX,
  sharedY,
  sharedZ,
  top,
} from './geometry'
import { reason, widthReason, type Reason } from './reasons'

export interface Freight {
  carton: Carton
  size: Size3
  floorOnly: boolean
  noTop: boolean
}

export interface BayState {
  van: Van
  obstacles: Box[]
  cargo: { box: Placement; freight: Freight }[]
}

type Lane = 'rear' | 'cab-wall' | 'normal'
type SearchResult = { box: Placement } | { wait: Reason }

function onTopOf(upper: Box, lower: Box) {
  return upper.position.z === top(lower) && sharedX(upper, lower) * sharedY(upper, lower) > 0
}

function carriedKg(box: Box, state: BayState) {
  return state.cargo.reduce(
    (kg, cargo) => kg + (onTopOf(cargo.box, box) ? cargo.freight.carton.kg : 0),
    0,
  )
}

function checkContacts(box: Placement, item: Freight, state: BayState): Reason | undefined {
  const { id, stop, kg } = item.carton
  let supportedArea = 0
  let loadAbove = 0
  let hasTop = false
  for (const other of state.cargo) {
    const base = other.box
    const carton = other.freight.carton
    if (onTopOf(box, base)) {
      if (other.freight.noTop) {
        return reason(
          id,
          `${carton.id} must have nothing on top`,
          `${carton.id} tak boleh ditindih`,
          kg > 0 ? `${kg} kg > 0 kg` : '1 carton > 0 cartons',
        )
      }
      const limit = carton.maxTopLoadKg
      if (limit !== undefined) {
        const load = carriedKg(base, state)
        if (load + kg > limit) {
          return reason(
            id,
            `${carton.id} can carry only ${limit} kg on top`,
            `atas ${carton.id} boleh letak ${limit} kg saja`,
            `${load} + ${kg} = ${load + kg} kg > ${limit} kg`,
          )
        }
      }
      supportedArea += sharedX(box, base) * sharedY(box, base)
    }
    if (onTopOf(base, box)) {
      hasTop = true
      loadAbove += carton.kg
    }
    if (stop !== carton.stop) {
      const [early, late] = stop < carton.stop ? [box, base] : [base, box]
      if (blocksUnload(early, late)) {
        const above = late.position.z >= top(early)
        const comparison = above
          ? `z: ${late.position.z} cm ≥ ${top(early)} cm`
          : `x: ${late.position.x} cm < ${early.position.x} cm`
        return reason(
          id,
          `${late.cartonId} would block ${early.cartonId} at the earlier stop`,
          `${late.cartonId} halang ${early.cartonId} yang kena turun dulu`,
          `${comparison}; stop ${Math.min(stop, carton.stop)} < stop ${Math.max(stop, carton.stop)}`,
        )
      }
    }
  }
  if (hasTop && (item.noTop || loadAbove > (item.carton.maxTopLoadKg ?? Infinity))) {
    const limit = item.noTop ? 0 : item.carton.maxTopLoadKg
    return reason(
      id,
      `this spot would put a carton on top`,
      `kalau letak di sini, kotak lain akan tindih ${id}`,
      loadAbove > 0 ? `${loadAbove} kg > ${limit} kg` : '1 carton > 0 cartons',
    )
  }
  const baseArea = box.size.l * box.size.w
  if (box.position.z > 0 && 10 * supportedArea < 7 * baseArea) {
    return reason(
      id,
      `too little of the base is supported`,
      `tapak kotak tak cukup sokongan`,
      `${supportedArea} / ${baseArea} cm² < 70%`,
    )
  }
}

function preferred(candidate: Box, best: Box, lane: Lane, original: Size3) {
  if (lane !== 'rear' && endX(candidate) !== endX(best)) return endX(candidate) > endX(best)
  if (candidate.position.z !== best.position.z) return candidate.position.z < best.position.z
  if (candidate.size.w !== best.size.w) return candidate.size.w === original.w
  if (lane === 'rear') return candidate.position.y > best.position.y
  return candidate.position.y < best.position.y
}

export function findSpace(item: Freight, state: BayState, lane: Lane): SearchResult {
  const { id, kg } = item.carton
  const { van } = state
  const { bay } = van
  const aboard = state.cargo.reduce((sum, cargo) => sum + cargo.freight.carton.kg, 0)
  if (aboard + kg > van.maxLoadKg) {
    return {
      wait: reason(
        id,
        `adding ${kg} kg would exceed the payload`,
        `tambah ${kg} kg lagi dah lebih had van`,
        `${aboard} + ${kg} = ${aboard + kg} kg > ${van.maxLoadKg} kg`,
      ),
    }
  }
  if (item.size.h > bay.h) {
    return {
      wait: reason(
        id,
        `too tall for the bay`,
        `kotak lebih tinggi daripada ruang van`,
        `${item.size.h} cm > ${bay.h} cm`,
      ),
    }
  }
  const rotations = orientations(item.size).filter((size) => size.l <= bay.l)
  if (!rotations.length) {
    return {
      wait: reason(
        id,
        `too long even when turned`,
        `pusing pun kotak masih terlalu panjang`,
        `${Math.min(item.size.l, item.size.w)} cm > ${bay.l} cm`,
      ),
    }
  }
  const sizes = rotations.filter((size) => size.w <= bay.w)
  if (!sizes.length) {
    const narrowest = Math.min(...rotations.map((size) => size.w))
    return {
      wait: reason(
        id,
        `too wide for the bay`,
        `kotak terlalu lebar untuk van`,
        `${narrowest} cm > ${bay.w} cm`,
      ),
    }
  }

  const solids = [...state.obstacles, ...state.cargo.map(({ box }) => box)]
  const facesX = solids.flatMap((box) => [box.position.x, endX(box)])
  const facesY = solids.flatMap((box) => [box.position.y, endY(box)])
  const levels = item.floorOnly ? [0] : [...new Set([0, ...solids.map(top)])]
  let best: Placement | undefined
  let rowWait: Reason | undefined
  let shortage = Infinity
  let contactWait: Reason | undefined
  let floorWait: Reason | undefined
  for (const size of sizes) {
    const xs =
      lane === 'rear'
        ? [0]
        : lane === 'cab-wall'
          ? [alignEnd(bay.l, size.l)]
          : anchors(bay.l, size.l, facesX)
    const ys = anchors(bay.w, size.w, facesY)
    for (const x of xs) {
      for (const z of levels) {
        if (z < 0 || z + size.h > bay.h) continue
        const slice: Box = { position: { x, y: 0, z }, size }
        const blockers = solids.filter(
          (solid) => sharedX(solid, slice) > 0 && sharedZ(solid, slice) > 0,
        )
        const { gap, occupied } = rowSpace(blockers, bay.w)
        if (gap < size.w) {
          if (z === 0 && size.w - gap < shortage) {
            shortage = size.w - gap
            rowWait = widthReason(id, occupied, size.w, bay.w, gap, lane === 'rear', x)
          }
          continue
        }
        for (const y of ys) {
          const box: Placement = {
            cartonId: id,
            locked: lane === 'cab-wall',
            position: { x, y, z },
            size,
          }
          if (best && !preferred(box, best, lane, item.size)) continue
          if (blockers.some((solid) => sharedY(solid, box) > 0)) continue
          const wait = checkContacts(box, item, state)
          if (wait) {
            contactWait ??= wait
            if (z === 0) floorWait ??= wait
          } else best = box
        }
      }
    }
  }
  if (best) return { box: best }
  const wait = lane === 'rear' ? (floorWait ?? rowWait ?? contactWait) : (contactWait ?? rowWait)
  if (wait) return { wait }
  throw new Error(`No candidate or blocking constraint for ${id}`)
}
