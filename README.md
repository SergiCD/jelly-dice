# jelly.

**Chance has texture.** A small experiment about materials, physics and luck: pick how many dice you want, choose what they are made of and roll them onto a tray.

**Live:** [jelly-dice.vercel.app](https://jelly-dice.vercel.app)

![A pink jelly die resting on a white tray](docs/screenshot.jpg)

## What it does

- **Seven materials:** Jelly, Glass, Chrome, Marble, Ice, Rubber and Porcelain. Each one looks different and also behaves differently: chrome is heavy, ice slides, rubber bounces.
- **One to six dice** per roll.
- **Real results.** The number is not chosen in advance. The dice fall, bounce and stop, and the app reads which face ended up on top.
- **A little wobble.** Tapping a jelly or rubber die makes it squish. It is only a visual effect: it never pushes the die.
- **Sound** made in the browser for each material, with a mute button.
- Works with the keyboard, on mobile and with reduced motion.

## How it works, in plain words

The app is split into three layers that each do one job:

1. **React** handles the interface: the buttons, the material you picked and the result.
2. **Rapier**, a physics engine, decides where every die is and how it moves. It is the only source of truth for positions and collisions.
3. **Three.js** draws what Rapier says, with lights, shadows and materials.

The jelly effect is a trick worth knowing: the dice are solid blocks for the physics engine. The wobble only changes how they are drawn, never their real shape, so the result stays fair.

To know when a roll is over, the app waits until every die has been still for a short moment (0.3 seconds of simulation). Then it checks which side of each die points up. If a die falls off the tray or lands tilted against the wall, only that die is thrown again.

More detail, including the material settings and the test checklist, is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it locally

You need Node.js 22.13 or later and a browser with WebGL.

```bash
npm ci
npm run dev
```

Then open the address the terminal shows (usually `http://localhost:3000`).

| Command | What it does |
|---|---|
| `npm run dev` | Starts the local server |
| `npm run build` | Builds the static site into `dist/client/` and checks the page and its files are there |
| `npm run test:physics` | Runs 168 dice rolls without a browser and checks every result |
| `npm run lint` | Looks for common mistakes in the code |

## Tech

| Part | Tools |
|---|---|
| Interface | React 19, TypeScript, Tailwind CSS |
| 3D scene | Three.js through React Three Fiber and Drei |
| Physics | Rapier through React Three Rapier |
| Build | vinext and Vite, exported as a static site |
| Hosting | Vercel, on every push to `main` |

Everything runs in the browser: there is no server, no account and nothing is saved between visits.

## Known limits

- The materials are stylised, not physically exact, and the dice are not a certified random generator.
- Performance has been checked on desktop and in mobile sizes, not measured on low-end phones.
- `components/ui/` comes from the starter template and holds more components than the app uses.
