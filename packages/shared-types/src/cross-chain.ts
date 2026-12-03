import { CROSS_CHAIN_SOURCE_KEYS } from '@strimz/shared-config'
import { z } from 'zod'
import { evmTxHashSchema, isoTimestampSchema, tokenAmountSchema } from './common.js'

// Paying a session, or signing up to a plan, with USDC sent from another network
// (ADR-2026-11-30-cross-chain-checkout).

export const crossChainSourceSchema = z.enum(CROSS_CHAIN_SOURCE_KEYS)
export type CrossChainSourceChain = z.infer<typeof crossChainSourceSchema>

export const CROSS_CHAIN_ACTIVE_STATUSES = [
  'authorized',
  'burn_sent',
  'burned',
  'attested',
  'minted',
  'paying',
] as const

export const crossChainStatusSchema = z.enum([
  ...CROSS_CHAIN_ACTIVE_STATUSES,
  'paid',
  'burn_failed',
  'expired',
  'refused',
  'needs_payer',
  'cancelled',
])
export type CrossChainStatus = z.infer<typeof crossChainStatusSchema>

export function isCrossChainTerminal(status: CrossChainStatus): boolean {
  return !(CROSS_CHAIN_ACTIVE_STATUSES as readonly string[]).includes(status)
}

export const crossChainNeedsPayerReasonSchema = z.enum([
  'burn_not_found',
  'funds_moved',
  'authorization_expired',
  'session_closed',
  'already_subscribed',
  'signature_used',
])
export type CrossChainNeedsPayerReason = z.infer<typeof crossChainNeedsPayerReasonSchema>

export const crossChainTransferSpeedSchema = z.enum(['FAST', 'SLOW'])

export const crossChainAttemptViewSchema = z.object({
  id: z.string().min(1).max(64),
  status: crossChainStatusSchema,
  sourceChain: crossChainSourceSchema,
  bridgeAmount: tokenAmountSchema,
  feeAmount: tokenAmountSchema,
  burnTxHash: evmTxHashSchema.nullable(),
  mintTxHash: evmTxHashSchema.nullable(),
  paymentTxHash: evmTxHashSchema.nullable(),
  needsPayerReason: crossChainNeedsPayerReasonSchema.nullable(),
  validBefore: isoTimestampSchema,
  updatedAt: isoTimestampSchema,
})
export type CrossChainAttemptView = z.infer<typeof crossChainAttemptViewSchema>

// The payer's authorization (or, for a sign-up, permit) signature proves the report comes from the
// payer: 65 bytes from a plain wallet, longer from a delegated (EIP-7702) one.
export const crossChainSignatureSchema = z
  .string()
  .regex(/^0x(?:[0-9a-fA-F]{2}){65,2048}$/u, 'must be a signature')

export const crossChainBurnInputSchema = z
  .object({ burnTxHash: evmTxHashSchema, authSignature: crossChainSignatureSchema })
  .strict()
export type CrossChainBurnInput = z.infer<typeof crossChainBurnInputSchema>
