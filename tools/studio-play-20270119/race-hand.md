# The hand on the wheel (`race-hand.js`): CONE RUSH and FULL THROTTLE

One module between an arrow key, a mouse, a thumb or a stick and the front wheels of both cars. It shapes what the player does and nothing else: **no car is braked, pushed, held straight or caught by it.**

| file | what |
|---|---|
| `play/20270203/race-hand.js` | rules only: `FEEL` (three settings), `keyed` (one step of a hand that has a key), `reached` (mouse, thumb, stick), `createKeys` (how long a key was really down), `REACH`, `landed` |
| `drive-car.js` `angleFor`, `handsAndFeet`; `steering-core.js` `angleFor`, `steerBy` | each game's own way from the hand to an angle of its wheels |
| `drive-hands.js`, `steering.js` | keys, mouse, touch and gamepad of each game |
| `race-hud.js` | the line `Steering` in the pause list of these two games: Soft, Normal, Quick; kept in `localStorage` as `kw-arcade-steering`, one choice for both |
| `tools/play-tests/race-hand.test.mjs` | the promises below as tests |
| `tools/play-tests/steer-feel.mjs` | measures the first table (`node tools/play-tests/steer-feel.mjs [soft, quick]`) |
| `tools/play-tests/steer-hold.mjs` | a player made of numbers holds the car in its lane (second table); takes a folder, so an older version can be measured the same way |
| `tools/play-tests/race-hand-browser.cjs` | real keys at the real pace in Chrome, and the pause line in both games |

## Why the version before could not be driven with keys

Measured in that version, with its own cars:

1. **CONE RUSH did nothing when a key was tapped.** The hand wheel had to cross the free play at the pace of a slow hand: the car first turned 0.03 to 0.12 s after the key, a tap of 60 ms at 10 degrees did nothing at all, one of 100 ms nothing at 100 km/h. So one pressed longer, and then it was too much.
2. **Then it swung past.** A held key took the car up to 43 % past the turning it held afterwards (CONE RUSH) and 23 % past it (FULL THROTTLE), and it was straight again only 0.33 to 0.63 s after the key was let go, in CONE RUSH after swinging to the other side by up to 41 %.
3. **Equal taps were not equal.** Keys were read once a picture, so a tap of 60 ms was 50 or 67 ms long: up to 24 % apart in FULL THROTTLE and 83 % in CONE RUSH.
4. **A held key meant something else at every speed**, because it was an angle and not what the tyres can do with it.
5. **The camera of CONE RUSH came late and moved by itself**: it followed the car 67 ms late, slid sideways by up to 0.24 m, and tipped the horizon by 1.6 degrees in every corner. (The same movement of the car through both cameras: now 17 ms, 0.06 m, 0.)
6. In FULL THROTTLE the counter-steer of a key was as slow as steering in, so the tail could not be caught with keys: with 0.22 s of reaction, the best of eight habits, 66 to 78 degrees of slide at 45 to 55 km/h. With this hand 18 to 41 degrees and straight again in 2 to 5 s, by the player's own counter-steer (before the calmer set-up; today: drive.md, "What the driver has to do himself").

## How it works now

- **The hand asks for a share of what the front tyres can hold at this speed** (0 straight, 1 the tightest corner), not for an angle. Each game knows its own tyres and turns the share into an angle. A tap turns the car by nearly the same angle at any speed, and a held key ends where the tyres hold best, not at the end of the steering's way.
- **A held key goes there evenly and arrives softly** (`out`, `ease`), so the tyres' side force has no jump to swing after. FULL THROTTLE's car is heavier to turn at speed, so its hand arrives more softly there (`heavy`).
- **Let go is quicker than turning in, the other key is quicker still** (`home`, `over`): that is what lets a person catch a tail with two keys.
- **A press has its true length** (`createKeys`): from the keys' own times, shared out over the steps of the rules, at any number of pictures a second. Of two keys held the later one counts.
- **The free play is crossed quickly** (CONE RUSH, `CROSSES` 240 degrees a second at the hand wheel, with a click), as a driver's hand does it, and the car answers at once after it. What 10 degrees cost: the car wanders and shakes more, tails off a little, and a small correction is a little less exact.
- Mouse and thumb go one to one. Zero is where the button or the finger came down, and it follows past the end, so the way back begins at once. All of it after 13 % of the window's width or 58 px.
- **Heard before it is lost**: the front tyres begin to scrub at 45 to 50 % of their best slip.

## Where it was looked up

Ideas and ways of working only. No file, name, picture, sound or number table of any game was taken, and no such name stands on a page.

- Players' settings for a keyboard in Assetto Corsa: counter-steer quicker than steering, slower steering at speed (steamcommunity.com/app/244210/discussions/0/350542050094261908; gameskinny.com, best mouse and keyboard controls). Taken: `over` quicker than `out`.
- What its controller settings mean: speed sensitivity, filter, gamma (simracingsetup.com/assetto-corsa/assetto-corsa-controller-settings). Taken: less angle at speed, but worked out from the tyres and not by a slider; a filter only as a soft arrival, never on the way in; gamma as `curve`.
- Rates in and out, quicker against the turn (gist.github.com/ikt32/207027cc29f1869a43f6ccef054e3845). Taken: the same order.
- An input method for BeamNG that ends at the front tyres' best slip (github.com/adam10603/BeamNG-Advanced-Steering). Taken: that end. **Not taken: its counter-steer by itself**; here only the player catches a tail.
- Tyres: the side force builds up over a way and not a time (en.wikipedia.org/wiki/Relaxation_length); the wheel goes light before the grip is gone (en.wikipedia.org/wiki/Pneumatic_trail). A key cannot go light, so the scrub is heard early.

## What came of it

Arrow keys, setting Normal, in the rules (`steer-feel.mjs`). Before is the version that was online on 2026-12-30.

| | first turn after the key, ms | 63 % of the turning, ms | past it | taps of equal length apart | straight again, ms |
|---|---|---|---|---|---|
| wanted | 30 | 120 to 180 | under 10 % | 3 % | 200 to 300 |
| FULL THROTTLE 40 / 70 / 100 km/h, before | 25 / 25 / 25 | 200 / 192 / 183 | 7 / 15 / 23 % | 24 % | 333 / 383 / 408 |
| now, with the set-up of 2026-12-31 | 25 / 28 / 28 | 165 / 152 / 148 | 0 / 0 / 0 % | 0.3 % | 168 / 192 / 195 |
| CONE RUSH, 1 degree, before | 33 / 42 / 42 | 225 / 183 / 167 | 4 / 30 / 43 % | 14 to 17 % | 358 / 367 / 358 |
| now | 18 / 22 / 22 | 152 / 135 / 118 | 1 / 1 / 2 % | 0.9 % | 175 / 165 / 215 |
| CONE RUSH, 5 degrees, before | 58 / 75 / 83 | 225 / 200 / 183 | 3 / 27 / 40 % | 43 to 83 % | 392 / 630 / 600 |
| now | 18 / 22 / 25 | 152 / 135 / 118 | 1 / 1 / 2 % | 1.9 % | 182 / 165 / 148 |
| CONE RUSH, 10 degrees, before | 83 / 108 / 117 | 233 / 217 / 208 | 2 / 21 / 32 % | no answer to 60 ms | 542 / 592 / 575 |
| now | 22 / 28 / 28 | 152 / 135 / 118 | 1 / 1 / 2 % | 8.8 / 3.0 / 1.3 % | 185 / 168 / 148 |

Two stand beside the mark: the smallest taps at 10 degrees and 40 km/h (9 %), and both cars are straight again quicker than asked for, mostly under 200 ms.
The three settings, first corner of the range at 70 km/h, FULL THROTTLE: 63 % after 202, 152 and 122 ms; past it by 0, 0 and 3 % (Soft, Normal, Quick; at 100 km/h Quick goes 6 % past it).

The player made of numbers (0.22 s late, two keys, no press under 60 ms, each press up to 10 % wrong; 20 runs each, the best habit of 72 looked for on other runs):

| | off his line, m | cones | parts missed | grass, s | total or time, s | at the end |
|---|---|---|---|---|---|---|
| CONE RUSH, before | 1.26 | 8.3 | 0.70 | | 105.4 | 20 of 20 |
| now | 0.65 | 2.5 | 0 | | 81.1 | 20 of 20 |
| held at 10 degrees, before / now | 1.39 / 0.67 | 11.9 / 4.5 | 1.45 / 0 | | 120 / 85.0 | |
| held at 1 degree, before / now | 1.08 / 0.61 | 5.5 / 1.8 | 0.45 / 0 | | 97.5 / 79.8 | |
| FULL THROTTLE, before | 2.55 | | | 32 to 35 | | 0 of 60 |
| now, corners at 75 / 86 / 95 % of what the car can (set-up of 2026-12-31) | 0.40 / 0.51 / 1.00 | | | 0 / 0.4 / 3.1 | 189 / 181 / 177 | 20 of 20 each |

In Chrome at the real pace (a picture every 7 ms, `race-hand-browser.cjs`): from the key's own time to the first picture in which the car turns, 19 to 22 ms in the middle in CONE RUSH and 35 ms in FULL THROTTLE, each press from a car that runs straight. The screen's own delay comes on top.

**What that does not show.** (The rest of this paragraph was measured with the hand alone, before the car's set-up changed; today's figures of all players are in drive.md.) This player never got FULL THROTTLE home before; the players of `drive-people.mjs`, who know their own car, always did. For them the places and most lap times stayed as they were (good on keys 64.2 s a lap, 63.0 before; good on a gamepad, best lap of a time attack, 61.7, 58.1 before); what they gained is less grass for beginners and a slide that can be caught (drive.md).

Who steers into a slide with a key gets a wheel that goes as far as the front axle slides, and a little more (`HANDS.into`). Only while he holds that key: with no key or the other one nothing of it happens.

In the page, a key held for 150 ms: Soft asks for 0.51 of the front tyres' grip, Quick for 0.82.

**Nobody has felt it.** No person has driven either car since the change; phone, mouse and gamepad are only computed and clicked through. The player made of numbers learns one habit and sees no traffic.

## If it feels wrong

One place for both games, `FEEL` in `race-hand.js`: `out` how quickly a held key turns in; `ease` more: softer, less swing; `home` how quickly it is straight again; `over` how quickly the other key takes over; `curve` more: finer near the middle for mouse, thumb and stick.
Then `steer-feel.mjs`, `steer-hold.mjs`, `race-hand.test.mjs`, `steering-people.mjs` and `drive-people.mjs`.
