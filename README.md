# QUBIT

What does a game of chess sound like? What does the Schrödinger equation look like on a Rubik's cube?

QUBIT started with those sorts of questions. It translates between equations (or text), chess games, cube algorithms and music, in either direction.

**[Play with QUBIT ↗](https://chortingg.github.io/qubit/)**

![QUBIT](docs/screenshot.png)

## Try it

- Play a few chess moves or turn the cube. Watch the other three panels follow.
- Type an equation, or switch to Text to encode a message.
- Play the harpsichord or listen to the score. Try the Double Bongcloud if you're feeling particularly reckless.

You can also import the [example MIDI files](examples/) with the public demo key `qubit-demo`.

Everything runs in your browser, including offline if you download and open `index.html`.

## How it works

At the centre of QUBIT is an integer: `N`. Each of the four systems can turn a complete sequence into an integer and recover the sequence from that integer.

For example, a chess game has a certain number of legal moves at every turn. Ordering those moves gives us a mixed-radix number system. The cube, musical notes and equations have their own number systems. The shared integer is how they translate into each other.

The full move or note history matters. A final cube or chess position can be reached in many ways. Keep the sequence, key and nonce if you want to reverse an encoding.

The score is a separate reversible musical arrangement, with an option to export an encrypted MIDI file.

For the maths and implementation details:

- [Encoding format](docs/format.md)
- [Physics grammar](docs/physics-format.txt)
- [Security notes](SECURITY.md)

## Run locally

Plain HTML, CSS and JavaScript. The source lives in `src/`; the build packs everything into a single `index.html`.

```sh
npm install
npx playwright install chromium
npm run build
npm test
```

On Linux, use `npx playwright install --with-deps chromium` if dependencies are missing. Set `CHROMIUM_PATH` to use an existing Chromium installation. Tests cover round trips, controls, MIDI import/export and mobile layout in an offline browser context.

## Licence

[MIT](LICENSE) for QUBIT's original code. See [credits](NOTICE.md) for the licences of the chess engine, artwork, samples and opening data.
