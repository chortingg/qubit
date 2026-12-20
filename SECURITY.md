# Security

QUBIT is an experimental codec. If you're using it to encode a message, here are a few things to keep in mind.

- Chess, cube and raw-note encodings use keyed permutations. They have yet to undergo an independent cryptographic audit.
- Encrypted MIDI uses Web Crypto in the browser: AES-256-GCM and PBKDF2-SHA256. The file still exposes its profile, nonce, salt, IV and ciphertext length. This implementation also awaits an independent audit.
- `qubit-demo` is a public demo key. Use a separate, strong passphrase for private experiments and keep personal keys, messages and encrypted exports out of public repositories.
- All encoding and decoding happens in your browser. GitHub Pages serves the public app; QUBIT has no backend or telemetry.
- Save your entire move or note sequence, key and nonce. Many histories can end at the same chess or cube position. MIDI files need their original QUBIT metadata and note timings.

Use fictional messages when reporting bugs. If you spot a security issue, contact the repository owner privately where possible.
