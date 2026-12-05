import type { Box } from '../types'

type Span = readonly [number, number]

export interface Footprint {
  x: Span
  y: Span
}

export interface Bounds extends Footprint {
  z: Span
}

export function boundsOf({ position, size }: Box): Bounds {
  return {
    x: [position.x, position.x + size.l],
    y: [position.y, position.y + size.w],
    z: [position.z, position.z + size.h],
  }
}

function sharedSpan(first: Span, second: Span): Span {
  return [Math.max(first[0], second[0]), Math.min(first[1], second[1])]
}

export function spansOverlap(first: Span, second: Span): boolean {
  const [start, end] = sharedSpan(first, second)
  return start < end
}

export function sharedFootprint(first: Footprint, second: Footprint): Footprint | undefined {
  const lengthSpan = sharedSpan(first.x, second.x)
  const widthSpan = sharedSpan(first.y, second.y)
  return lengthSpan[0] < lengthSpan[1] && widthSpan[0] < widthSpan[1]
    ? { x: lengthSpan, y: widthSpan }
    : undefined
}

export function unionArea(patches: Footprint[]): number {
  const edges = [...new Set(patches.flatMap((patch) => patch.x))].sort(
    (left, right) => left - right,
  )
  let area = 0

  for (const [index, right] of edges.entries()) {
    if (index === 0) continue
    const left = edges[index - 1]
    const spans = patches
      .filter((patch) => patch.x[0] <= left && right <= patch.x[1])
      .map((patch) => patch.y)
      .sort((first, second) => first[0] - second[0])

    let covered = 0
    let end = -Infinity
    for (const [start, stop] of spans) {
      covered += Math.max(0, stop - Math.max(start, end))
      end = Math.max(end, stop)
    }
    area += (right - left) * covered
  }
  return area
}
