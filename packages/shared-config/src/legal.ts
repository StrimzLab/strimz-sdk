import type { ArcEnvironment } from './chains.js'

/**
 * The Terms of Service in force. Bump it whenever the terms change: every
 * merchant must then accept the new version before changing anything from
 * the dashboard (ADR-2026-11-21-terms-acceptance).
 */
export const TERMS_VERSION = '2026-11-22'

/** The Yield risk notice merchants agree to before depositing (ADR-2026-12-03-yield-page). Bump when its text changes. */
export const YIELD_TERMS_VERSION = '2026-12-03'

/** Strimz's share of the returns, taken by Earn at withdrawal, in basis points. */
export const YIELD_FEE_BPS = 1000

/** Yield is open in test mode; live mode shows "coming soon" until `YIELD_LIVE=on` (ADR-2026-12-03-yield-page, amendment 2). */
export function yieldOpen(environment: ArcEnvironment, live: 'on' | 'off'): boolean {
  return environment === 'testnet' || live === 'on'
}
