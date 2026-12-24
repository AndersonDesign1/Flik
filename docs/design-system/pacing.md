# Pacing

How Flik's marketing pages move. The home page set this pace and it was approved in December 2026, so it is the rule for every marketing page. Don't change the numbers without asking.

The idea: **calm and bold**. Type and objects stay as big as the wall. The calm comes from giving each thing its own moment.

## The rules

1. **One push, one moment.** One push of the wheel, trackpad, a key or a finger moves the page to its next stop, however hard the push. The page holds there until the next one.
2. **Nothing is skipped.** Every section and every step of a pinned scene is a stop.
3. **Scenes have a top speed.** The scroll plays a scene, but a hard flick can't play it faster than the eye follows.
4. **A begun move finishes itself.** Nothing is ever left halfway. No clocks, and nothing needs a click to go on.
5. **One thing leads.** The main thing moves and stops, then the rest answers, then the caption fades in. The old caption is gone before the new one comes.
6. **Nothing crosses in front of the product.** Side objects come and go by their own side.
7. **Decoration moves a little.** It never carries meaning, so the section is complete without it.
8. **Every section is one whole screen,** clear of the navbar.
9. **The reader can always leave.** The scrollbar, links, Home, End, Tab and find in page take over at once.

## The numbers

| What                                  | Value                                     | Where                 |
| ------------------------------------- | ----------------------------------------- | --------------------- |
| Speed of the page                     | 1.05 windows a second, about 1.5 s a move | `screens.tsx` `PACE`  |
| Softness of the stop                  | spring pull of 11, never overshoots       | `screens.tsx` `PULL`  |
| Quiet before the next push counts     | 130 ms                                    | `gesture.ts` `QUIET`  |
| Steady scrolling moves on after       | 550 ms                                    | `gesture.ts` `LEAN`   |
| Speed of a scene                      | 0.4 to 0.8 steps a second                 | `useSteps(…, pace)`   |
| Length of a step                      | 80 to 90 svh                              | `--step` on the track |
| Main move done by                     | 0.7 of the step                           | the scene's `draw`    |
| Caption fades in                      | 0.75 to 1 of the step                     | the scene's `draw`    |
| Lean and drift of decoration, at most | 14° and 10%                               | `useDrift`            |

## Building a page

```tsx
<Screens />                                  {/* once per page */}
<section className={screen.screen} data-screen>…</section>

<section className={styles.track} data-screen ref={track}>  {/* height: calc(100svh + 3 * var(--step)) */}
  <Stops steps={3} />
  <div className={styles.stage}>…</div>      {/* position: sticky; top: 0; height: 100svh */}
</section>
```

`useSteps(track, 3, draw, 0.6)` calls `draw(at)` with where the scene is, from 0 to 3. Whole numbers are the places to rest, so each one must be a finished picture.

- **Touch** uses the browser's own snapping (`globals.css`, `pointer: coarse`), one stop to a swipe.
- **Reduced motion** gets plain scrolling, and `draw` only ever gets whole numbers.
- **Without scripts** each scene is one screen and shows its first step, so that step must stand on its own.

## Before you ship

- Push hard, softly, steadily, and with the keys: each push lands on the next stop.
- Stop at every step and read it. Nothing is cut off, covered or mid-move.
- Look at 1440 × 780, 1280 × 720, 820 × 1180 and 390 × 844.
- Turn on reduced motion, then turn off scripts.
