# Security

QUBIT is an experimental reversible codec.

- The ordinary chess, cube and raw-note mappings use keyed permutations. They have no independent cryptographic audit.
- **Encrypted MIDI** uses browser Web Crypto (AES-256-GCM and PBKDF2-SHA256). Its metadata exposes the profile, nonce, salt, IV and ciphertext length. The implementation has not been independently audited.
- `qubit-demo` is the public demo key. Use a strong separate passphrase for private experiments. Never commit personal keys, messages or encrypted exports to a public repository.
- The app runs locally in the browser; it has no backend or telemetry. Github Pages still serves the public app over the web.
- For decoding, retain the complete move or note sequence, the key and nonce. The final chess or cube position loses history. MIDI decoding requires the original QUBIT metadata and canonical note timings.

If you find a security problem, report it privately to the repository owner where possible. Use fictional messages in bug reports.
