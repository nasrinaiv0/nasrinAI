# Final trust boundary acceptance
Parent e91c13a0783f09fabbe0d56115625987c90bb73b.
- Reproduce filesystem access outside current network-only namespace.
- Stage only trusted evaluator code and runtime; enforce chroot, read-only
  input/root, writable output, PID/network namespaces, dropped capabilities
  and deadline. Verify hostile probes; never enable provider evaluation.
- Explicit deny-list for revoked signer fingerprints; active and previous
  keys must both respect revocation. Verify expiration and owner binding.
- Document owner authorization ceremony and vendor spend attestation gates.
- Verify isolated database/HTTP browser and report real Auth/PostgREST limits.
- Full regression and review handoff; preserve prior PRs and draft state.
