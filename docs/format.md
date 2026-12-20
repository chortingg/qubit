# Encoding format

Every QUBIT encoding has a shared nonnegative integer `N`. With the same key
and nonce, ranking gives you the integer; unranking gives you the sequence
back, within the implementation limits. The **full sequence** and its length
are part of the code. Equivalent spellings of notation are normalized.

## Turning a sequence into a number

For a positive remaining rank `x` and radix `r >= 1`, select digit
`d = (x - 1) mod r`, then replace `x` by `floor((x - 1) / r)`. Repeat
until zero. Decode digits in reverse with `x = 1 + d + r*x`.
The empty sequence ranks to zero. This is a bijective mixed-radix expansion;
each successive radix is determined by the preceding symbols.

- **Chess:** radix is the number of legal moves in the current chess.js
  position. A keyed Fisher–Yates permutation orders the moves using the
  current FEN and move count. Game boundaries after engine-terminal positions
  reset to the starting position; the canonical separator is `||`.
- **Cube:** radix 18, the six face turns with quarter, inverse and half turns.
  The key and nonce, prefix and position determine a permutation of the moves.
- **Raw notes:** radix is the sum of the binomial coefficients C(88,k), k=1..4
  (2,445,542 possible canonical events). A chord orders distinct MIDI pitches
  increasingly, and combination ranking determines its position. Each event
  uses a keyed invertible affine permutation of this radix.
- **Text:** UTF-16 code units, base 65536. The offset for a string of length L
  is the sum of 65536^i for i=0..L-1. Add its ordinary base-65536 value.
- **Raw equations:** the 12 atoms and nine binary constructors are enumerated
  recursively using the Cantor pairing function. An equality ranks the
  ordered pair of expression ranks. This is a grammar of canonical strings;
  semantic or algebraic equivalence is outside the rank definition.
- **Physics:** see [the format and proof](physics-format.txt). This view keeps
  the same rank and includes 20 fixed laws and 16 model templates with finite
  bounded coefficient lists.

## Musical score

The optional score uses bijective base 8. Each digit maps to a choice of
four soprano pitches and two tenor pitches in the current tonal context.
The key, nonce and score profile determine this reversible choice; the
arrangement, ornaments and cadence are deterministic. MIDI metadata records
the version, profile, view, nonce, length and authentication tag. Import
recovers the rank from carrier pitches at exact score slots, checks the
truncated HMAC-SHA256 tag and compares the reconstructed note/timing events.

For encrypted MIDI the rank is first encrypted using AES-GCM with derived
keys (PBKDF2-SHA256, 220,000 iterations, random 16-byte salt, random 12-byte IV).
The authenticated ciphertext is the rank carried by the score. Its style is
fixed independently of the input. See [security](../SECURITY.md).

## Limits and compatibility

QUBIT currently supports histories of up to 5,000 chess plies or cube turns, 2,000 raw music
events, and 24,000 encoded score symbols. Practical performance depends on
message size and device. For the exact ordering of tables, normalization rules and metadata, see the source. v6.3 preserves earlier Raw, Text, chess,
cube, music and MIDI formats; the new Physics header requires v6.3.

## Tests

The suite checks 11,000 Physics rank/unrank cases (including random values
up to 4,096 bits), 910 score/MIDI round trips across 26 profiles, all 36 Physics
and 24 chess/cube examples, legacy ordinary MIDI fixtures, generated-on-demand encrypted MIDI, legal chess
moves, captures, castling, promotions, cube interactions, note entry,
exact clipboard spacing and mobile touch. Native Safari remains untested.
