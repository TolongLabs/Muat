import type { Carton, Placement } from './types'

export const LOAD_TWO_CARTONS: Carton[] = [
  { id: 'N1', label: 'Bookcase', declared: { l: 120, w: 70, h: 90 }, kg: 82, stop: 3 },
  { id: 'N2', label: 'Storage bench', declared: { l: 120, w: 60, h: 85 }, kg: 56, stop: 3 },
  { id: 'N3', label: 'Sideboard', declared: { l: 40, w: 125, h: 90 }, kg: 64, stop: 2 },
  {
    id: 'N4',
    label: 'Chest freezer',
    declared: { l: 55, w: 110, h: 100 },
    kg: 42,
    stop: 1,
    upright: true,
  },
]

export const LOAD_TWO_LOCKED: Placement[] = [
  {
    cartonId: 'N1',
    locked: true,
    position: { x: 150, y: 0, z: 0 },
    size: { l: 120, w: 70, h: 90 },
  },
]
