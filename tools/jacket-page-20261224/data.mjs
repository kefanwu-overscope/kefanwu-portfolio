// The numbers of the page's two charts. They are the numbers of the page's text (case-study-data.js); the room test
// tools/room-tests/jacket-page.test.mjs holds the two together.

// One Core Ultra 9 285K at four power settings. `loggedW`: package power in the log at the highest temperature
// (`about`: rounded). `modelW`: the power typed into the model for that run. `measured`: highest average core
// temperature in the log. `untuned` / `tuned`: the model's own maximum before and after `correction`, the fixed number of
// degrees its author took off that run by hand. All temperatures in degrees Celsius.
export const MODEL_RUNS = [
  { loggedW: 76, modelW: 76, measured: 44, untuned: 45.5, correction: 2, tuned: 43.5 },
  { loggedW: 121, modelW: 121, measured: 52, untuned: 60.1, correction: 9, tuned: 51.1 },
  { loggedW: 242, about: true, modelW: 250, measured: 75, untuned: 101.7, correction: 28, tuned: 73.7 },
  { loggedW: 265, about: true, modelW: 300, measured: 94, untuned: 117.8, correction: 27, tuned: 90.8 },
];

// The full-loop test: [minutes, degrees Celsius], an infrared thermometer aimed at the cold heatsink through the outlet,
// read every 30 seconds. Read off the team's own plot, to about 0.1 °C.
export const TEST_READINGS = [23.0, 17.9, 15.4, 13.1, 12.7, 10.8, 8.6, 7.3, 6.6, 6.0, 5.2, 6.1, 6.4, 5.5]
  .map((value, index) => [index / 2, value]);
