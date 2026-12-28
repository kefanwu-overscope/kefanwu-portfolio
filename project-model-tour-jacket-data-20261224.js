// The numbers of the jacket tour's two charts (jacket-20261224), for the page at run time. They are the numbers of the page's figures:
// tools/jacket-page-20261224/data.mjs says where each comes from, and tools/room-tests/model-tour-jacket.test.mjs holds the two together.

// One Core Ultra 9 285K at four power settings. loggedW: package power in the log (about: rounded); modelW: the power typed into the model;
// measured: highest average core temperature in the log; untuned, tuned: the model's own maximum before and after the correction, the fixed number of degrees taken off that run by hand.
export const MODEL_RUNS = Object.freeze([
  { loggedW: 76, modelW: 76, measured: 44, untuned: 45.5, correction: 2, tuned: 43.5 },
  { loggedW: 121, modelW: 121, measured: 52, untuned: 60.1, correction: 9, tuned: 51.1 },
  { loggedW: 242, about: true, modelW: 250, measured: 75, untuned: 101.7, correction: 28, tuned: 73.7 },
  { loggedW: 265, about: true, modelW: 300, measured: 94, untuned: 117.8, correction: 27, tuned: 90.8 },
]);

// The full-loop test: [minutes, degrees Celsius], an infrared thermometer aimed at the cold heatsink through the outlet every 30 seconds.
export const TEST_READINGS = Object.freeze([[0, 23], [0.5, 17.9], [1, 15.4], [1.5, 13.1], [2, 12.7], [2.5, 10.8], [3, 8.6], [3.5, 7.3], [4, 6.6], [4.5, 6], [5, 5.2], [5.5, 6.1], [6, 6.4], [6.5, 5.5]]);
