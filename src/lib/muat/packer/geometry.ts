import type { Box, Size3 } from '../types'

export function span(start: number, end: number, otherStart: number, otherEnd: number) {
  return Math.max(0, Math.min(end, otherEnd) - Math.max(start, otherStart))
}

export const endX = (box: Box) => box.position.x + box.size.l
export const endY = (box: Box) => box.position.y + box.size.w
export const top = (box: Box) => box.position.z + box.size.h

export const sharedX = (left: Box, right: Box) =>
  span(left.position.x, endX(left), right.position.x, endX(right))
export const sharedY = (left: Box, right: Box) =>
  span(left.position.y, endY(left), right.position.y, endY(right))
export const sharedZ = (left: Box, right: Box) =>
  span(left.position.z, top(left), right.position.z, top(right))

export function blocksUnload(earlier: Box, later: Box) {
  return (
    (later.position.x < earlier.position.x &&
      sharedY(earlier, later) * sharedZ(earlier, later) > 0) ||
    (later.position.z >= top(earlier) && sharedX(earlier, later) * sharedY(earlier, later) > 0)
  )
}

export function orientations(size: Size3): Size3[] {
  return size.l === size.w ? [size] : [size, { l: size.w, w: size.l, h: size.h }]
}

export function alignEnd(end: number, length: number) {
  const start = end - length
  return start + length > end ? start - Math.abs(end) * Number.EPSILON : start
}

export function anchors(limit: number, length: number, faces: number[]) {
  const last = alignEnd(limit, length)
  return [...new Set([0, last, ...faces.flatMap((face) => [face, alignEnd(face, length)])])].filter(
    (start) => start >= 0 && start + length <= limit,
  )
}

export function rowSpace(blockers: Box[], width: number) {
  const intervals = blockers
    .map((box) => [Math.max(0, box.position.y), Math.min(width, endY(box))])
    .filter(([start, end]) => start < end)
    .sort(([left], [right]) => left - right)
  const occupied: number[] = []
  let cursor = 0
  let gap = 0
  for (const [start, end] of intervals) {
    if (end <= cursor) continue
    gap = Math.max(gap, start - cursor)
    occupied.push(end - Math.max(cursor, start))
    cursor = end
  }
  return { occupied, gap: Math.max(gap, width - cursor) }
}
