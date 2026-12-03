import { describe, expect, it } from 'vitest'
import {
  CROSS_CHAIN_SOURCE_KEYS,
  crossChainSource,
  crossChainSources,
  crossChainExplorerTxUrl,
  parseDisabledCrossChainSources,
  type ArcEnvironment,
} from '../src/index.js'

// ADR-2026-11-30-cross-chain-checkout, step 1: EVM sources, USDC only.
describe('cross-chain sources', () => {
  it.each<ArcEnvironment>(['testnet', 'mainnet'])('lists every step-1 source on %s', (env) => {
    expect(crossChainSources(env).map((s) => s.key)).toEqual([...CROSS_CHAIN_SOURCE_KEYS])
  })

  it('uses Circle testnet chains and USDC on testnet', () => {
    const base = crossChainSource('testnet', 'base')
    expect(base).toMatchObject({
      bridgeKitChain: 'Base_Sepolia',
      chainId: 84532,
      cctpDomain: 6,
      usdc: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      gasSymbol: 'ETH',
      transferSpeed: 'FAST',
    })
    expect(base.viemChain.id).toBe(84532)
  })

  it('names testnet networks by their testnet, so a test checkout never reads like mainnet', () => {
    expect(crossChainSources('testnet').map((s) => s.name)).toEqual([
      'Ethereum Sepolia',
      'Base Sepolia',
      'Arbitrum Sepolia',
      'OP Sepolia',
    ])
    expect(crossChainSources('mainnet').map((s) => s.name)).toEqual([
      'Ethereum',
      'Base',
      'Arbitrum',
      'OP Mainnet',
    ])
  })

  it('uses mainnet chains and USDC on mainnet', () => {
    expect(crossChainSource('mainnet', 'ethereum')).toMatchObject({
      bridgeKitChain: 'Ethereum',
      chainId: 1,
      cctpDomain: 0,
      usdc: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    })
  })

  it('sends every source at FAST with its own ETA', () => {
    for (const env of ['testnet', 'mainnet'] as const) {
      for (const s of crossChainSources(env)) expect(s.transferSpeed, s.key).toBe('FAST')
    }
    expect(crossChainSource('mainnet', 'base').etaSeconds).toBe(8)
    expect(crossChainSource('mainnet', 'ethereum').etaSeconds).toBe(20)
  })

  it('keeps every route within the 60-minute cap, including the Standard fallback', () => {
    for (const env of ['testnet', 'mainnet'] as const) {
      for (const s of crossChainSources(env)) {
        expect(Math.max(s.etaSeconds, s.standardEtaSeconds)).toBeLessThanOrEqual(60 * 60)
      }
    }
  })

  it('gives each source a unique chain id and domain per environment', () => {
    for (const env of ['testnet', 'mainnet'] as const) {
      const list = crossChainSources(env)
      expect(new Set(list.map((s) => s.chainId)).size).toBe(list.length)
      expect(new Set(list.map((s) => s.cctpDomain)).size).toBe(list.length)
    }
  })

  it('refuses arc, unknown chains and networks without source-paid fees', () => {
    expect(() => crossChainSource('testnet', 'arc' as never)).toThrow(/not a cross-chain source/)
    expect(() => crossChainSource('mainnet', 'avalanche' as never)).toThrow(
      /not a cross-chain source/,
    )
    expect(() => crossChainSource('mainnet', 'polygon' as never)).toThrow(
      /not a cross-chain source/,
    )
    expect(() => crossChainSource('testnet', 'solana' as never)).toThrow(/not a cross-chain source/)
  })

  it('drops kill-switched sources', () => {
    expect(
      crossChainSources('testnet', parseDisabledCrossChainSources('base, optimism')).map(
        (s) => s.key,
      ),
    ).toEqual(['ethereum', 'arbitrum'])
    expect(crossChainSources('testnet', parseDisabledCrossChainSources('all'))).toEqual([])
    expect(crossChainSources('testnet', parseDisabledCrossChainSources(''))).toHaveLength(4)
  })

  it('rejects an unknown kill-switch value rather than ignoring it', () => {
    expect(() => parseDisabledCrossChainSources('bsae')).toThrow(/bsae/)
  })

  it('builds explorer links', () => {
    expect(
      crossChainExplorerTxUrl(crossChainSource('testnet', 'base'), `0x${'ab'.repeat(32)}`),
    ).toBe(`https://sepolia.basescan.org/tx/0x${'ab'.repeat(32)}`)
  })
})

describe('cross-chain RPCs', () => {
  it("give every source at least two https endpoints, viem's default included", () => {
    for (const env of ['testnet', 'mainnet'] as const) {
      for (const s of crossChainSources(env)) {
        expect(new Set(s.rpcUrls).size, s.key).toBeGreaterThanOrEqual(2)
        for (const url of s.rpcUrls) expect(url, s.key).toMatch(/^https:\/\//u)
        for (const url of s.viemChain.rpcUrls.default.http) expect(s.rpcUrls, s.key).toContain(url)
      }
    }
  })
})

describe('cross-chain USDC addresses', () => {
  it('are checksummed', async () => {
    const { getAddress } = await import('viem')
    for (const env of ['testnet', 'mainnet'] as const) {
      for (const s of crossChainSources(env)) expect(s.usdc).toBe(getAddress(s.usdc))
    }
  })
})

describe('Iris hosts', () => {
  it('uses the sandbox on testnet and production on mainnet', async () => {
    const { CCTP_IRIS_BASE_URL } = await import('../src/index.js')
    expect(CCTP_IRIS_BASE_URL).toEqual({
      testnet: 'https://iris-api-sandbox.circle.com',
      mainnet: 'https://iris-api.circle.com',
    })
  })
})
