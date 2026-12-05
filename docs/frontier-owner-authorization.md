# Live evaluation authorization design (not activated)

Keep provider execution locked. The existing owner console session alone
is insufficient authority for future paid execution.

1. Bind owner to immutable Supabase Auth subject and tenant membership,
   validate active session server-side with fresh Auth and require AAL2
   step-up. Never authorize based on user metadata or email alone.
2. Present exact suite digest, revision, pinned provider/model versions,
   max calls/tokens/time, total micro-USD ceiling and expiry. Owner confirms
   and signs canonical approval outside app with dedicated Ed25519 key.
   No private signing key in web server or browser storage.
3. Independent read-only observer verifies dedicated provider scope, hard
   enforcement, billed/pending spend, bounded overshoot and reset window.
   Sign short-lived observation bound to exact approval digest using
   distinct trust root. Unknown bounds, soft alerts, shared scope or stale
   observations fail closed. Pricing is not control-plane evidence.
4. Claim once in PostgreSQL, binding owner/tenant/digest/expiry. Future
   paid worker requires independently attested isolation, restricted
   credential/egress broker, timeout, no fallback/retrieval/tools or
   private task leakage. Reserve max cost and conservatively settle uncertainty.
5. Verify executed identity and signed measured evidence independently;
   import only with fresh owner authorization and approved claim attestation.
   Retain minimal aggregates, honor revocation and retention. Audit denial
   and authorization without prompts, answer keys, JWTs or secrets.

Release checklist: owner MFA/session revocation and signing ceremony,
provider control-plane observation with bounded overshoot, egress broker
and worker isolation, replay tests, actual model identity and independent
review. No live signing endpoint, provider activation, purge schedule or
paid generation in this PR.
