import type { Address, Chain } from 'viem'
import {
  arbitrum,
  arbitrumSepolia,
  base,
  baseSepolia,
  mainnet,
  optimism,
  optimismSepolia,
  sepolia,
} from 'viem/chains'
import { parseArcEnvironment, type ArcEnvironment } from './chains.js'

// Networks a payer can send USDC from, settled on Arc (ADR-2026-11-30-cross-chain-checkout).
// Values match Circle's Bridge Kit chain definitions. Each needs Bridge Kit's source-paid fees, so
// Avalanche and Polygon wait for a follow-up; a network is added only after a local end-to-end run.
export const CROSS_CHAIN_SOURCE_KEYS = ['ethereum', 'base', 'arbitrum', 'optimism'] as const

export type CrossChainSourceKey = (typeof CROSS_CHAIN_SOURCE_KEYS)[number]

export interface CrossChainSource {
  key: CrossChainSourceKey
  name: string
  bridgeKitChain: string
  chainId: number
  viemChain: Chain
  /** Public RPCs tried in order: Bridge Kit's, viem's default, then a second provider. */
  rpcUrls: string[]
  cctpDomain: number
  usdc: Address
  gasSymbol: string
  transferSpeed: 'FAST' | 'SLOW'
  /** Typical attestation time at `transferSpeed`. */
  etaSeconds: number
  /** Time when Circle falls back to Standard (Fast allowance used up). */
  standardEtaSeconds: number
  explorerTx: string
}

const L2_STANDARD_ETA = 19 * 60

type SourceSpec = Omit<
  CrossChainSource,
  'key' | 'name' | 'cctpDomain' | 'gasSymbol' | 'rpcUrls'
> & {
  extraRpcUrls: string[]
}

const SHARED: Record<CrossChainSourceKey, { name: string; cctpDomain: number; gasSymbol: string }> =
  {
    ethereum: { name: 'Ethereum', cctpDomain: 0, gasSymbol: 'ETH' },
    base: { name: 'Base', cctpDomain: 6, gasSymbol: 'ETH' },
    arbitrum: { name: 'Arbitrum', cctpDomain: 3, gasSymbol: 'ETH' },
    optimism: { name: 'OP Mainnet', cctpDomain: 2, gasSymbol: 'ETH' },
  }

const TESTNET_NAMES: Record<CrossChainSourceKey, string> = {
  ethereum: 'Ethereum Sepolia',
  base: 'Base Sepolia',
  arbitrum: 'Arbitrum Sepolia',
  optimism: 'OP Sepolia',
}

const fast = (etaSeconds: number) => ({
  transferSpeed: 'FAST' as const,
  etaSeconds,
  standardEtaSeconds: L2_STANDARD_ETA,
})

const SPECS: Record<ArcEnvironment, Record<CrossChainSourceKey, SourceSpec>> = {
  testnet: {
    ethereum: {
      bridgeKitChain: 'Ethereum_Sepolia',
      extraRpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
      chainId: 11155111,
      viemChain: sepolia,
      usdc: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
      explorerTx: 'https://sepolia.etherscan.io/tx/{hash}',
      ...fast(20),
    },
    base: {
      bridgeKitChain: 'Base_Sepolia',
      extraRpcUrls: ['https://base-sepolia-rpc.publicnode.com'],
      chainId: 84532,
      viemChain: baseSepolia,
      usdc: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      explorerTx: 'https://sepolia.basescan.org/tx/{hash}',
      ...fast(8),
    },
    arbitrum: {
      bridgeKitChain: 'Arbitrum_Sepolia',
      extraRpcUrls: ['https://arbitrum-sepolia-rpc.publicnode.com'],
      chainId: 421614,
      viemChain: arbitrumSepolia,
      usdc: '0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d',
      explorerTx: 'https://sepolia.arbiscan.io/tx/{hash}',
      ...fast(8),
    },
    optimism: {
      bridgeKitChain: 'Optimism_Sepolia',
      extraRpcUrls: ['https://optimism-sepolia-rpc.publicnode.com'],
      chainId: 11155420,
      viemChain: optimismSepolia,
      usdc: '0x5fd84259d66Cd46123540766Be93DFE6D43130D7',
      explorerTx: 'https://sepolia-optimistic.etherscan.io/tx/{hash}',
      ...fast(8),
    },
  },
  mainnet: {
    ethereum: {
      bridgeKitChain: 'Ethereum',
      extraRpcUrls: ['https://ethereum-rpc.publicnode.com', 'https://ethereum.publicnode.com'],
      chainId: 1,
      viemChain: mainnet,
      usdc: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      explorerTx: 'https://etherscan.io/tx/{hash}',
      ...fast(20),
    },
    base: {
      bridgeKitChain: 'Base',
      extraRpcUrls: ['https://base.publicnode.com', 'https://base-rpc.publicnode.com'],
      chainId: 8453,
      viemChain: base,
      usdc: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
      explorerTx: 'https://basescan.org/tx/{hash}',
      ...fast(8),
    },
    arbitrum: {
      bridgeKitChain: 'Arbitrum',
      extraRpcUrls: ['https://arbitrum-one-rpc.publicnode.com'],
      chainId: 42161,
      viemChain: arbitrum,
      usdc: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
      explorerTx: 'https://arbiscan.io/tx/{hash}',
      ...fast(8),
    },
    optimism: {
      bridgeKitChain: 'Optimism',
      extraRpcUrls: ['https://optimism-rpc.publicnode.com'],
      chainId: 10,
      viemChain: optimism,
      usdc: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85',
      explorerTx: 'https://optimistic.etherscan.io/tx/{hash}',
      ...fast(8),
    },
  },
}

export function isCrossChainSourceKey(value: string): value is CrossChainSourceKey {
  return (CROSS_CHAIN_SOURCE_KEYS as readonly string[]).includes(value)
}

export function crossChainSource(env: ArcEnvironment, key: CrossChainSourceKey): CrossChainSource {
  if (!isCrossChainSourceKey(key)) throw new Error(`${String(key)} is not a cross-chain source`)
  const environment = parseArcEnvironment(env)
  const { extraRpcUrls, ...spec } = SPECS[environment][key]
  const rpcUrls = [...new Set([...extraRpcUrls, ...spec.viemChain.rpcUrls.default.http])]
  const name = environment === 'testnet' ? TESTNET_NAMES[key] : SHARED[key].name
  return { key, ...SHARED[key], ...spec, name, rpcUrls }
}

export function crossChainSources(
  env: ArcEnvironment,
  disabled: ReadonlySet<CrossChainSourceKey> | 'all' = new Set(),
): CrossChainSource[] {
  if (disabled === 'all') return []
  return CROSS_CHAIN_SOURCE_KEYS.filter((k) => !disabled.has(k)).map((k) =>
    crossChainSource(env, k),
  )
}

/** Parses `CROSS_CHAIN_DISABLED_CHAINS`: comma-separated keys, or `all`. */
export function parseDisabledCrossChainSources(
  raw: string | undefined,
): ReadonlySet<CrossChainSourceKey> | 'all' {
  const parts = (raw ?? '')
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean)
  if (parts.includes('all')) return 'all'
  for (const p of parts) {
    if (!isCrossChainSourceKey(p)) throw new Error(`unknown cross-chain source "${p}"`)
  }
  return new Set(parts as CrossChainSourceKey[])
}

export function crossChainExplorerTxUrl(source: CrossChainSource, hash: string): string {
  return source.explorerTx.replace('{hash}', hash)
}
