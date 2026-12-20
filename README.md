# QUBIT

Translate between equations, text, chess moves, Rubik's cube turns and music.

Started with the Schrödinger equation and a Rubik's cube. Somewhere along the way, the Bongcloud got a soundtrack.

![QUBIT](docs/screenshot.png)

## Try it

[Open QUBIT](https://chortingg.github.io/qubit/).

Or open `index.html` in a browser. No build or server required.

Play chess, turn the cube, play the keyboard, or enter an equation. The other views update as you go. Switch between **Raw**, **Physics**, and **Text** to see the same code in a different form.

Try Double Bongcloud from the score menu. Or import one of the [example MIDI files](examples/), using the public key `qubit-demo`.

## How it works

Each supported representation ranks to a natural number, and each view can recover its canonical representation from that number. The chess and cube codes are complete move sequences. Music has both a raw note/chord representation and a reversible four-voice score.

- [Encoding format](docs/format.md)
- [Physics grammar](docs/physics-format.txt)
- [Security notes](SECURITY.md)

## Develop

The app is plain HTML, CSS and JavaScript. The source is in `src/`; the standalone `index.html` embeds the source and assets.

```sh
npm install
npx playwright install chromium
npm run build
npm test
```

Linux CI may need `npx playwright install --with-deps chromium`. Set `CHROMIUM_PATH` to use an existing Chromium executable. The tests run in an offline browser context and cover the round trips, controls, MIDI import/export and mobile layout.

## Licence

[MIT](LICENSE) for the original code. The bundled engine, artwork, samples and opening data have their own licences; see [credits](NOTICE.md).
