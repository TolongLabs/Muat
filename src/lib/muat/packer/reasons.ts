import type { WaitingCarton } from '../types'

export type Reason = WaitingCarton['reason']

export function reason(id: string, en: string, ms: string, arithmetic: string): Reason {
  return {
    en: `${id} waits for trip two: ${en}.`,
    ms: `${id} tunggu trip kedua: ${ms}.`,
    arithmetic,
  }
}

export function widthReason(
  id: string,
  occupied: number[],
  needed: number,
  bay: number,
  gap: number,
  rear: boolean,
  x: number,
) {
  const parts = [...occupied, needed]
  const total = parts.reduce((sum, part) => sum + part, 0)
  const row = rear ? 'the rear row' : `the row at x = ${x} cm`
  const baris = rear ? 'baris belakang' : `baris pada x = ${x} cm`
  if (total > bay) {
    const sum = `${parts.join(' + ')} = ${total}`
    return reason(
      id,
      `${row} needs ${sum} cm, but the van is only ${bay} cm wide`,
      `${baris} perlu ${sum} cm, van cuma ${bay} cm`,
      `${sum} cm > ${bay} cm`,
    )
  }
  return reason(
    id,
    `${row} has only ${gap} cm of clear width in one piece`,
    `ruang kosong paling lebar di ${baris} cuma ${gap} cm, kotak perlu ${needed} cm`,
    `${needed} cm > ${gap} cm`,
  )
}
