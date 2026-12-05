import { describe, expect, it } from 'vitest'
import { checkPlan } from './checker'
import { generateFuzzCases, runFuzz } from './checker/fuzz'
import { MUAT_SEED } from './prng'
import { CHECK_IDS } from './types'

const plans = 500

const cases = Array.from(generateFuzzCases(MUAT_SEED, plans), (sample) => ({
  ...sample,
  label: sample.expected ?? 'valid floor grid'
}))

describe('seeded checker fuzz', () => {
  it.each(cases)('plan $index: $label', ({ expected, plan, ctx }) => {
    const result = checkPlan(plan, ctx)
    expect(result.checksRun).toEqual(CHECK_IDS)
    expect(result.ok).toBe(expected === null)
    expect(result.failures.map(({ check }) => check)).toEqual(expected === null ? [] : [expected])
  })

  it('replays the fixed seed and reports observed totals for Proof', () => {
    const totals = runFuzz(MUAT_SEED, plans)
    expect(totals).toEqual({
      seed: MUAT_SEED,
      plans,
      accepted: 100,
      rejected: 400,
      byCheck: {
        no_overlap: 100,
        inside_bay: 100,
        supported: 100,
        unload_order: 0,
        obstruction: 100,
        crush_limit: 0
      }
    })
    expect(Array.from(generateFuzzCases(MUAT_SEED, plans))).toEqual(
      cases.map((c) => {
        const sample: Partial<typeof c> = { ...c }
        delete sample.label
        return sample
      })
    )
  })
})
