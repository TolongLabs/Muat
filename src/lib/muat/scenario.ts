import type { Carton, Obstruction, Placement, Van } from './types'

/**
 * The worked load. Van bay sizes follow Lalamove Malaysia's published limits
 * for a 9-ft and a 7-ft van, used as rectangular demo bays. The wheel arch,
 * cartons, weights, stops and positions are invented for the demo.
 */

export const VAN_9FT: Van = {
  plate: 'WXY 8812',
  name: '9-ft van',
  bay: { l: 270, w: 130, h: 120 },
  maxLoadKg: 800
}

/** Stress test: "Smaller van arrived". */
export const VAN_7FT: Van = {
  plate: 'VBN 3307',
  name: '7-ft van',
  bay: { l: 170, w: 100, h: 120 },
  maxLoadKg: 500
}

/** The real wheel arch in WXY 8812: left rear, 70 long × 25 wide × 35 high. */
export const WXY_8812_ARCH: Obstruction = {
  id: 'WXY8812-arch-left-rear',
  label: 'Wheel arch, left rear',
  position: { x: 0, y: 0, z: 0 },
  size: { l: 70, w: 25, h: 35 }
}

export const REAL_OBSTRUCTIONS: Record<string, Obstruction[]> = {
  [VAN_9FT.plate]: [WXY_8812_ARCH],
  [VAN_7FT.plate]: []
}

/** Load One manifest (sizes as l × w × h in the orientation listed). */
export const LOAD_ONE_CARTONS: Carton[] = [
  { id: 'C1', label: 'Wardrobe', declared: { l: 120, w: 65, h: 60 }, kg: 110, stop: 3 },
  { id: 'C2', label: 'Washer', declared: { l: 65, w: 65, h: 90 }, kg: 75, stop: 3, upright: true },
  { id: 'C3', label: 'Basin', declared: { l: 65, w: 65, h: 60 }, kg: 45, stop: 3, fragile: true },
  { id: 'C4', label: 'Chair', declared: { l: 75, w: 65, h: 60 }, kg: 25, stop: 2 },
  { id: 'C5', label: 'Desk', declared: { l: 120, w: 65, h: 50 }, kg: 65, stop: 2 },
  {
    id: 'C6',
    label: 'Mirror cabinet',
    declared: { l: 80, w: 30, h: 110 },
    kg: 28,
    stop: 2,
    fragile: true,
    noStandardCover: 'glass'
  },
  {
    id: 'C7',
    label: 'Cooking oil',
    declared: { l: 55, w: 45, h: 45 },
    kg: 24,
    stop: 1,
    noStandardCover: 'liquid'
  },
  {
    id: 'C8',
    label: 'Washer',
    declared: { l: 70, w: 60, h: 105 },
    kg: 50,
    stop: 1,
    upright: true
  }
]

/** C1 and C2 are already strapped in at the front (cab end). */
export const LOAD_ONE_LOCKED: Placement[] = [
  {
    cartonId: 'C1',
    locked: true,
    position: { x: 150, y: 0, z: 0 },
    size: { l: 120, w: 65, h: 60 }
  },
  {
    cartonId: 'C2',
    locked: true,
    position: { x: 205, y: 65, z: 0 },
    size: { l: 65, w: 65, h: 90 }
  }
]

/** What the loader measures: C8 is 70 wide, not 60. */
export const C8_MEASURED = { l: 70, w: 70, h: 105 }

/** The rehearsed loader note (Malay with English loan words, as said at the dock). */
export const REHEARSED_NOTE =
  'Kotak 8 lebar 70, bukan 60. Van WXY 8812 kiri belakang ada wheel-arch 70 × 25 × 35 cm. Washer jangan tindih.'

export const REHEARSED_NOTE_AUTHOR = 'Loader Faiz'
