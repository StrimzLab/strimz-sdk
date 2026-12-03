import { describe, expect, it } from 'vitest'
import {
  CROSS_CHAIN_ACTIVE_STATUSES,
  crossChainAttemptViewSchema,
  crossChainBurnInputSchema,
  crossChainStatusSchema,
  isCrossChainTerminal,
} from '../src/index.js'

const hash = `0x${'a1'.repeat(32)}`

describe('cross-chain attempt schemas', () => {
  it('parses an attempt view', () => {
    const view = crossChainAttemptViewSchema.parse({
      id: 'cc_1',
      status: 'burn_sent',
      sourceChain: 'base',
      bridgeAmount: '4200000',
      feeAmount: '203000',
      burnTxHash: hash,
      mintTxHash: null,
      paymentTxHash: null,
      needsPayerReason: null,
      validBefore: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T09:20:00.000Z',
    })
    expect(view.status).toBe('burn_sent')
  })

  it('refuses a source chain that is not an EVM source', () => {
    expect(() => crossChainAttemptViewSchema.shape.sourceChain.parse('solana')).toThrow()
    expect(() => crossChainAttemptViewSchema.shape.sourceChain.parse('arc')).toThrow()
  })

  it('accepts only a 32-byte burn hash', () => {
    const authSignature = `0x${'5'.repeat(130)}`
    expect(crossChainBurnInputSchema.parse({ burnTxHash: hash, authSignature })).toEqual({
      burnTxHash: hash,
      authSignature,
    })
    expect(() => crossChainBurnInputSchema.parse({ burnTxHash: hash })).toThrow()
    expect(() => crossChainBurnInputSchema.parse({ burnTxHash: '0x12', authSignature })).toThrow()
    expect(() =>
      crossChainBurnInputSchema.parse({ burnTxHash: hash, authSignature: '0x12' }),
    ).toThrow()
    expect(() =>
      crossChainBurnInputSchema.parse({ burnTxHash: hash, authSignature, extra: 1 }),
    ).toThrow()
  })

  it('separates active from terminal statuses', () => {
    expect(CROSS_CHAIN_ACTIVE_STATUSES).toEqual([
      'authorized',
      'burn_sent',
      'burned',
      'attested',
      'minted',
      'paying',
    ])
    for (const s of crossChainStatusSchema.options) {
      expect(isCrossChainTerminal(s)).toBe(!CROSS_CHAIN_ACTIVE_STATUSES.includes(s as never))
    }
  })
})
