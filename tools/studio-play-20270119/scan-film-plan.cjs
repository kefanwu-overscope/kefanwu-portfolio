// What the hand in the films does, hunt after hunt: places of the picture (shares of its width and height, and seconds it stays there) over which the beam
// runs before it goes to the thing asked for; 'wrong': it marks another thing it has seen; dwell: how long the beam stays on the thing.
module.exports = {
  desk: [{ over: [[0.30, 0.52], [0.62, 0.56]] }, { over: [[0.88, 0.46]] }, { over: [[0.94, 0.26]] }, { over: [[0.10, 0.44], 'wrong'], dwell: 0.35 }],
  phone: [{ over: [[0.25, 0.50], [0.70, 0.54]] }, { over: [[0.94, 0.46, 0.2]] }, { over: [[0.4, 0.32]] }, { over: [[0.05, 0.50, 0.5], 'wrong'], dwell: 0.35 }],
};
