/**
 * Muat shared contract. Every module (packer, checker, notes, store, UI)
 * imports from here. Change it only with a note in the PR description.
 *
 * Coordinates, all in centimetres:
 * - x: along the van, 0 = rear door, grows towards the cab (bay.l).
 * - y: across the van, 0 = left wall (driver's left when facing the cab), grows to bay.w.
 * - z: height, 0 = floor.
 * A box occupies [x, x+l) × [y, y+w) × [z, z+h).
 * Stop 1 unloads first, at the rear door, so lower stop numbers sit nearer x = 0.
 */

export type Cm = number

export interface Vec3 {
  x: Cm
  y: Cm
  z: Cm
}

/** l along x (van length), w along y (van width), h along z (height). */
export interface Size3 {
  l: Cm
  w: Cm
  h: Cm
}

export interface Box {
  position: Vec3
  size: Size3
}

/** A fixed thing inside the bay that cargo must not occupy (wheel arch, cooling unit). */
export interface Obstruction extends Box {
  id: string
  label: string
}

export interface Van {
  plate: string
  name: string
  bay: Size3
  maxLoadKg: number
}

export type NoCoverReason = 'glass' | 'liquid'

export interface Carton {
  id: string // "C1"
  label: string // "Wardrobe"
  /** Size the seller declared on the manifest. */
  declared: Size3
  /** Size the crew measured, when it differs. The packer and checker use measured ?? declared. */
  measured?: Size3
  kg: number
  stop: number
  fragile?: boolean
  noStandardCover?: NoCoverReason
  /** Must keep h vertical (no rotation that changes which side is up). */
  upright?: boolean
  /** Max kg that may rest on top. 0 = nothing on top. Undefined = no limit. */
  maxTopLoadKg?: number
}

export interface Placement extends Box {
  cartonId: string
  /** Strapped in already: the packer must not move it. */
  locked: boolean
}

export type RuleKind =
  | 'upright' // carton must stay upright
  | 'no_stack_on_top' // nothing on top of carton
  | 'floor_only' // carton must sit on the floor
  | 'obstruction' // a fixed obstruction in this van
  | 'dimension_correction' // measured size differs from declared
  | 'hold_for_trip_2' // dispatcher sends carton to the second trip
  | 'pin_aboard' // dispatcher insists carton goes on this trip

export type RuleScope = { kind: 'carton'; cartonId: string } | { kind: 'van'; plate: string }

/**
 * Lifecycle:
 * - carton-scoped restrictions on this load: 'applied' at once (one tap undo).
 * - van-scoped rules and any hold_for_trip_2: 'awaiting_approval' until the dispatcher approves.
 * - 'disabled' keeps the rule visible but switched off (supervisor toggle).
 */
export type RuleStatus = 'applied' | 'awaiting_approval' | 'approved' | 'rejected' | 'disabled'

export interface Rule {
  id: string
  kind: RuleKind
  scope: RuleScope
  /** The loader's exact words this rule came from. Never paraphrased. */
  quote: string
  author: string // "Loader Faiz"
  createdAt: string // ISO
  noteId: string
  status: RuleStatus
  /** For kind 'obstruction'. */
  obstruction?: Obstruction
  /** For kind 'dimension_correction'. */
  size?: Size3
}

/** An amber stop: the note was unclear, so one question goes back to the dispatcher. */
export interface Question {
  id: string
  noteId: string
  quote: string
  prompt: string // "Which washer, C2 or C8?"
  options: { label: string; cartonId: string }[]
  /** The rule to create once answered; its scope is filled from the chosen option. */
  pendingKind: RuleKind
}

export interface NoteInterpretation {
  noteId: string
  rules: Rule[]
  questions: Question[]
  /** 'model' = live OpenAI model, 'offline' = labelled rehearsed or rule-based answer. */
  source: 'model' | 'offline'
}

export interface PackInput {
  van: Van
  cartons: Carton[]
  /** Cartons already strapped in. Their boxes must appear unchanged in the plan. */
  locked: Placement[]
  /** Only rules with status applied/approved are obeyed. Van obstructions come ONLY from rules. */
  rules: Rule[]
}

export interface WaitingCarton {
  cartonId: string
  reason: {
    en: string
    ms: string
    /** The sum that shows why, e.g. "25 + 70 + 45 = 140 cm > 130 cm". */
    arithmetic: string
  }
}

export interface Plan {
  plate: string
  placements: Placement[]
  waiting: WaitingCarton[]
}

export type CheckId =
  | 'no_overlap'
  | 'inside_bay'
  | 'supported'
  | 'unload_order'
  | 'obstruction'
  | 'crush_limit'

export const CHECK_IDS: readonly CheckId[] = [
  'no_overlap',
  'inside_bay',
  'supported',
  'unload_order',
  'obstruction',
  'crush_limit'
] as const

export interface CheckFailure {
  check: CheckId
  cartonIds: string[]
  message: string
}

export interface CheckContext {
  van: Van
  cartons: Carton[]
  /** The REAL obstructions of this van, known to the checker even when a rule is switched off. */
  realObstructions: Obstruction[]
  /** Active carton-scoped rules (upright, no_stack_on_top, floor_only) are enforced too. Van obstruction rules are ignored: realObstructions is the truth. */
  rules?: Rule[]
}

/**
 * Check definitions (packer must satisfy them; checker enforces them):
 * - no_overlap: no two placements share volume.
 * - inside_bay: every box lies inside the bay; total kg <= van.maxLoadKg; placement size is a
 *   rotation of the carton's true size (measured ?? declared); upright cartons keep h vertical.
 * - supported: z = 0, or at least 70% of the base area rests on tops of cartons whose top is exactly z.
 *   Obstructions never count as support.
 * - unload_order: for a.stop < b.stop (a unloads first): violation if their y-z rectangles overlap
 *   and b.position.x < a.position.x (b is between a and the rear door), or if their x-y rectangles
 *   overlap and b sits at or above a's top (b rests on a).
 * - obstruction: no placement overlaps any real obstruction.
 * - crush_limit: kg resting directly on a carton <= maxTopLoadKg; nothing on a carton with an active
 *   no_stack_on_top rule; floor_only cartons have z = 0.
 */

export interface CheckResult {
  ok: boolean
  failures: CheckFailure[]
  checksRun: CheckId[]
}

/** Module signatures (implemented in packer.ts and checker.ts, which share no code). */
export type PackFn = (input: PackInput) => Plan
export type CheckFn = (plan: Plan, ctx: CheckContext) => CheckResult
