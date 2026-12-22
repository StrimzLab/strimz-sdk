import { describe, expect, it } from 'vitest'
import { isoTimestampSchema } from '../src/index.js'

// The API has always accepted these forms (zod 3's datetime rule); zod 4's is stricter.
describe('isoTimestampSchema', () => {
  it.each([
    '2026-12-18T10:00:00Z',
    '2026-12-18T10:00:00.123Z',
    '2026-12-18T10:00:00.123456Z',
    '2026-12-18T10:00:00+01:00',
    '2026-12-18T10:00:00+0100',
    '2026-12-18T10:00Z',
    '2028-02-29T10:00:00Z',
  ])('accepts %s', (input) => {
    expect(isoTimestampSchema.safeParse(input).success).toBe(true)
  })

  it.each([
    '2026-12-18T10:00:00',
    '2026-12-18',
    '2026-12-18 10:00:00Z',
    '2026-02-30T10:00:00Z',
    '2027-02-29T10:00:00Z',
    '2026-12-18T24:00:00Z',
    '2026-12-18T10:00:60Z',
    '2026-12-18t10:00:00z',
    '2026-12-18T10:00:00+01',
    '',
  ])('rejects %j', (input) => {
    const result = isoTimestampSchema.safeParse(input)
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('must be an ISO-8601 timestamp')
  })
})
