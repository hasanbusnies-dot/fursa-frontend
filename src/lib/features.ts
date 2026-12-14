/**
 * Build-time feature flags.
 *
 * ── WALLET_ENABLED ───────────────────────────────────────────────────────────
 * Kill-switch for the ENTIRE consumer wallet surface: the wallet page, top-up
 * (Sham/MTN/Syriatel Cash transfers), every balance display, and the two flows
 * that spend wallet money — listing promotion (dopings) and store-membership
 * self-payment. It also strips the wallet clauses from the Terms and Privacy
 * pages.
 *
 * WHY it exists: Google Play rejected the app because a digital wallet requires
 * an Organization developer account, and launch is happening on a personal one.
 * The backend wallet is fully intact — this is UI-only gating, so nothing is
 * lost and nothing needs re-building when the org account lands.
 *
 * TO RE-ENABLE: set NEXT_PUBLIC_WALLET_ENABLED=true (in .env.local locally, and
 * in the Vercel project env for prod) and redeploy. That is the ONLY change —
 * no code edit anywhere. Grep `WALLET_ENABLED` to see every gated surface.
 *
 * Deliberately DEFAULTS TO FALSE when the var is missing: an unset env in a new
 * environment must never accidentally expose the wallet to a reviewer. Read as a
 * plain `process.env.NEXT_PUBLIC_*` comparison so Next inlines it at build time
 * in both server and client components (dynamic lookups are NOT inlined).
 */
export const WALLET_ENABLED = process.env.NEXT_PUBLIC_WALLET_ENABLED === 'true';
