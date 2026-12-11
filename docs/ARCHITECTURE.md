# How jelly. is built

[Back to the README](../README.md)

This guide explains how the experiment works and what to keep in mind when changing it. The code is always the final reference for exact values.

## Where things live

```text
app/
  page.tsx                Interface, state and the Roll and Reset buttons
  layout.tsx              Page shell, fonts and metadata
  globals.css             Theme, responsive layout and reduced motion
components/dice/
  dice-scene.tsx          The 3D canvas, studio lights, camera and physics world
  rigid-die.tsx           One die: its physics body and collisions
  jelly-die-visual.tsx    How a die is drawn: mesh, pips and the wobble
  dice-styles.ts          The seven materials
  material-texture.ts     Marble veins and ice cloudiness, drawn with shaders
  dice-simulation.ts      Throwing, resetting and knowing when a roll is over
  dice-math.ts            Reading which face points up
  scene-config.ts         Shared sizes and settings
  tray.tsx                The tray and its walls
  feedback.ts             Sounds
scripts/
  test-physics.mjs        Physics tests without a browser
  build.mjs               Builds the site and checks nothing is missing
```

## Three layers, one job each

```mermaid
flowchart TD
  UI["Interface (React)"] -->|"roll or reset"| SIM["Simulation"]
  SIM -->|"throw, reset"| BODY["Dice bodies (Rapier)"]
  BODY -->|"position and rotation"| VISUAL["What you see (Three.js)"]
  BODY -->|"collision or tap"| VISUAL
  BODY -->|"impact or tap"| AUDIO["Sound"]
  SIM -->|"after every physics step"| TRACKER["Roll tracker"]
  TRACKER -->|"final rotations"| MATH["Face reading"]
  MATH -->|"results"| UI
```

- **React** only keeps what the interface needs: how many dice, which material, the result and whether a roll is in progress.
- **Rapier** owns positions, rotations and collisions.
- **Three.js** draws those bodies. The wobble changes the drawing, never the physics body or the rotation used to read the result.
- Fast-changing values live in refs, so React does not re-render 60 times a second.

## A roll, step by step

1. **Throw.** Each die gets a random starting position and rotation, plus a push and a spin. Heavier materials react less to the same push.
2. **Wait.** After every physics step the tracker checks the dice. A roll ends when all of them have been still for 18 steps in a row (0.3 seconds). If one moves again, the count restarts.
3. **Rescue.** If a die falls off the tray, flies too high or rests tilted against the wall, only that die is thrown again. It is never placed on a chosen face.
4. **Read.** For each die, the app turns its six face directions by the die's final rotation and picks the one pointing most upwards.

| Face direction on the die | Value |
|---|---|
| Up (+Y) | 1 |
| Down (−Y) | 6 |
| Front (+Z) | 2 |
| Back (−Z) | 5 |
| Right (+X) | 3 |
| Left (−X) | 4 |

Opposite faces add up to seven. The pips drawn on the dice must match this table.

## The physics world

- Fixed step of 1/60 s, with smoothing between steps.
- Gravity is tuned for the experiment, not for real-world sizes.
- Each die is a rounded cube 1.8 units wide. The tray has a radius of 5.15.
- Continuous collision detection stops fast dice from passing through walls.

Two lessons learned the hard way:

- **Removing dice.** Each die registers its body in a map and removes it explicitly when it unmounts. Without this, going from six dice to three left references to deleted bodies and crashed on the next reset.
- **Resetting.** After moving a die back, it stays awake for a moment. Putting it to sleep straight away could freeze the drawn die in its old position.

## Materials

Each material sets its physics (mass, friction, bounce and damping) and its look (colour, transparency, roughness, shine and texture).

| Material | Mass | Friction | Bounce | Feel |
|---|---:|---:|---:|---|
| Jelly | 1.00 | 0.68 | 0.32 | Translucent pink, soft wobble |
| Glass | 1.45 | 0.34 | 0.18 | Clear and rigid |
| Chrome | 2.80 | 0.48 | 0.09 | Heavy and metallic |
| Marble | 2.50 | 0.70 | 0.07 | Light stone with veins |
| Ice | 1.15 | 0.12 | 0.16 | Cloudy blue, slides easily |
| Rubber | 0.80 | 0.92 | 0.58 | Matte red, bounces and squishes |
| Porcelain | 1.80 | 0.55 | 0.13 | Warm, rigid and glazed |

Tapping a die only plays the wobble and a sound. Never add a physics push to the tap handler: it would change the result.

## Camera, light and performance

- The camera does not move during a roll. It only reframes when the window size changes.
- Reflections come from a generated studio environment, with no downloaded images.
- Pixel density is capped at 1.5, shadows use a 1024 × 1024 map and the scene loads after the interface.

## Sound and accessibility

- Sounds are generated in the browser after your first interaction, one timbre per material, at most one every 65 ms.
- Every control is a real button with a clear name. The result is announced to screen readers.
- Reduced motion removes the decorative animation and softens the wobble. The physics stay the same.

## Testing

`npm run test:physics` runs **7 materials × 3 dice counts (1, 3 and 6) × 8 seeds = 168 rolls**. It uses the same materials, throws, tracker and face reading as the app, and checks that every roll settles, every result is valid and reset works. If you change the tray or the die shape, update the test world too.

The tests do not replace a look in the browser. Before accepting an interaction change:

1. Load the page fresh and check the dice appear, not only the interface.
2. Switch between 1, 6, 3 and 1 dice, and try 2, 4 and 5.
3. Roll every material with 1, 3 and 6 dice.
4. Press Roll and Reset quickly several times: the dice return to the tray and the result clears.
5. Let a roll finish, check the faces and the total, and roll again.
6. Tap Jelly repeatedly: it changes shape, not position.
7. Mute and unmute.
8. Check keyboard focus, the announced result and reduced motion.
9. Check widths of 320, 390 and 768 px and desktop, with no sideways scroll.
10. Read the console after a full reload.

## Building and publishing

`npm run build` exports a static site to `dist/client/`. Then `scripts/build.mjs` checks that the page and every file it links to exist, so an empty site can never be published. Vercel runs that command on every push to `main`, as set in `vercel.json`.

A static site is enough because everything happens in the browser. If the project ever needs a server or saved data, this setup will need to change.

## Ideas for later

- **New material:** add it to `dice-styles.ts` and give it a sound in `feedback.ts`. The material picker updates by itself.
- **More dice:** check spacing, framing and performance, not just the button.
- Pending: dependency security review, measuring performance on real phones and automated interface tests.
