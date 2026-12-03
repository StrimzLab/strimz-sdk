import { z } from 'zod'
import {
  evmAddressSchema,
  evmTxHashSchema,
  isoTimestampSchema,
  tokenAmountSchema,
} from './common.js'

// Merchants earning on idle USDC with App Kit Earn (ADR-2026-12-03-yield-page).

export const yieldStatusSchema = z.enum(['ready', 'no_wallet', 'not_configured', 'coming_soon'])
export type YieldStatus = z.infer<typeof yieldStatusSchema>

export const yieldVaultSchema = z.object({
  address: evmAddressSchema,
  name: z.string(),
  protocol: z.string(),
  /** Net APY as a decimal fraction, e.g. 0.042 for 4.2%. */
  apy: z.number(),
})
export type YieldVault = z.infer<typeof yieldVaultSchema>

/** Amounts are USDC base units (6 decimals). */
export const yieldPositionSchema = z.object({
  vault: evmAddressSchema,
  balance: tokenAmountSchema,
  deposited: tokenAmountSchema.nullable(),
  earned: tokenAmountSchema.nullable(),
})
export type YieldPosition = z.infer<typeof yieldPositionSchema>

export const yieldActionSchema = z.object({
  kind: z.enum(['deposit', 'withdraw']),
  vault: evmAddressSchema,
  amount: tokenAmountSchema,
  txHash: evmTxHashSchema.nullable(),
  at: isoTimestampSchema,
})
export type YieldAction = z.infer<typeof yieldActionSchema>

export const yieldOverviewSchema = z.object({
  status: yieldStatusSchema,
  wallet: evmAddressSchema.nullable(),
  /** False when payouts go to another address, so the Strimz wallet may hold nothing to deposit. */
  walletIsPayout: z.boolean(),
  termsVersion: z.string(),
  agreed: z.boolean(),
  feeBps: z.number().int(),
  vaults: z.array(yieldVaultSchema),
  positions: z.array(yieldPositionSchema),
  recent: z.array(yieldActionSchema),
})
export type YieldOverview = z.infer<typeof yieldOverviewSchema>

export const yieldWithdrawalQuoteSchema = z.object({
  amount: tokenAmountSchema,
  /** Strimz's share of the returns in this withdrawal; zero when nothing was earned. */
  strimzFee: tokenAmountSchema,
  otherFees: tokenAmountSchema,
  /** Network fee estimate in USDC base units (6 decimals). */
  gas: tokenAmountSchema,
})
export type YieldWithdrawalQuote = z.infer<typeof yieldWithdrawalQuoteSchema>

export const yieldSignRequestSchema = z.discriminatedUnion('method', [
  z.object({
    method: z.literal('eth_sendTransaction'),
    tx: z.object({
      from: evmAddressSchema,
      to: evmAddressSchema,
      data: z.string().regex(/^0x[0-9a-fA-F]*$/),
      value: z
        .string()
        .regex(/^0x[0-9a-fA-F]+$/)
        .optional(),
      gas: z
        .string()
        .regex(/^0x[0-9a-fA-F]+$/)
        .optional(),
    }),
  }),
  z.object({ method: z.literal('eth_signTypedData_v4'), typedData: z.string() }),
])
export type YieldSignRequest = z.infer<typeof yieldSignRequestSchema>

export const yieldSessionViewSchema = z.object({
  id: z.string(),
  kind: z.enum(['deposit', 'withdraw']),
  status: z.enum(['running', 'awaiting_signature', 'done', 'failed']),
  /** 1-based, counts every signature asked for so far. */
  step: z.number().int(),
  request: yieldSignRequestSchema.nullable(),
  txHash: evmTxHashSchema.nullable(),
  error: z.string().nullable(),
})
export type YieldSessionView = z.infer<typeof yieldSessionViewSchema>

export const yieldAgreementInputSchema = z.object({ version: z.string().min(1).max(20) })
export type YieldAgreementInput = z.infer<typeof yieldAgreementInputSchema>

const positiveAmountSchema = tokenAmountSchema
  .max(30)
  .refine((v) => BigInt(v) > 0n, 'must be more than zero')

/** Deposit or withdraw, or a withdrawal quote. `amount` is USDC base units. */
export const yieldMoveInputSchema = z.object({
  vault: evmAddressSchema,
  amount: positiveAmountSchema,
})
export type YieldMoveInput = z.infer<typeof yieldMoveInputSchema>

/** A transaction hash (32 bytes) or a typed-data signature (65 bytes). */
export const yieldStepInputSchema = z.object({
  result: z
    .string()
    .regex(/^0x([0-9a-fA-F]{64}|[0-9a-fA-F]{130})$/, 'must be a transaction hash or a signature'),
})
export type YieldStepInput = z.infer<typeof yieldStepInputSchema>
