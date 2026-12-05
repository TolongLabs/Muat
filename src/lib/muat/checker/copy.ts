import type { CheckFailure, CheckId } from '../types'

export const CHECK_LABELS: Record<CheckId, { en: string; ms: string }> = {
  no_overlap: { en: 'No overlap', ms: 'Tiada pertindihan' },
  inside_bay: { en: 'Within bay limits', ms: 'Dalam had ruang muatan' },
  supported: { en: 'Supported from below', ms: 'Disokong dari bawah' },
  unload_order: { en: 'Unload order', ms: 'Turutan memunggah' },
  obstruction: { en: 'Clear of obstructions', ms: 'Bebas halangan' },
  crush_limit: { en: 'Stacking limits', ms: 'Had beban tindihan' },
}

export const FAILURE_COPY = {
  overlap: {
    en: 'Cartons overlap.',
    ms: 'Kotak-kotak bertindih di ruang yang sama.',
  },
  bay: {
    en: 'Carton does not fit within the bay.',
    ms: 'Kotak tidak muat dalam ruang muatan van.',
  },
  weight: {
    en: 'Total carton weight exceeds the van load limit.',
    ms: 'Jumlah berat kotak melebihi had muatan van.',
  },
  unknown: {
    en: 'Carton is not listed in the manifest.',
    ms: 'Kotak tidak tersenarai dalam manifes.',
  },
  size: {
    en: 'Placement size does not match the carton dimensions in any orientation.',
    ms: 'Saiz dalam pelan tidak sepadan dengan ukuran kotak dalam mana-mana kedudukan.',
  },
  upright: {
    en: 'Carton must stay upright.',
    ms: 'Kotak mesti kekal tegak.',
  },
  support: {
    en: 'Less than 70% of the carton base is supported.',
    ms: 'Kurang daripada 70% tapak kotak disokong dari bawah.',
  },
  door: {
    en: 'A later-stop carton blocks the way to the rear door.',
    ms: 'Kotak untuk hentian kemudian menghalang laluan ke pintu belakang.',
  },
  above: {
    en: 'A later-stop carton sits above a carton that must unload first.',
    ms: 'Kotak untuk hentian kemudian berada di atas kotak yang perlu diturunkan dahulu.',
  },
  obstruction: {
    en: 'Carton overlaps a fixed obstruction.',
    ms: 'Kotak memasuki ruang yang terhalang oleh bahagian tetap van.',
  },
  topLoad: {
    en: 'Weight directly on top of the carton exceeds its limit.',
    ms: 'Berat yang ditanggung terus oleh kotak melebihi hadnya.',
  },
  noStack: {
    en: 'Nothing may rest on top of this carton.',
    ms: 'Jangan tindih kotak ini dengan kotak lain.',
  },
  floor: {
    en: 'Carton must sit on the van floor.',
    ms: 'Kotak mesti diletakkan di atas lantai van.',
  },
}

export type FailureReason = keyof typeof FAILURE_COPY

const DEFAULT_REASON: Record<CheckId, FailureReason> = {
  no_overlap: 'overlap',
  inside_bay: 'bay',
  supported: 'support',
  unload_order: 'door',
  obstruction: 'obstruction',
  crush_limit: 'topLoad',
}

export function explainFailure(failure: CheckFailure): { en: string; ms: string } {
  const copy = Object.values(FAILURE_COPY).find(({ en }) => en === failure.message)
  return { en: failure.message, ms: (copy ?? FAILURE_COPY[DEFAULT_REASON[failure.check]]).ms }
}
