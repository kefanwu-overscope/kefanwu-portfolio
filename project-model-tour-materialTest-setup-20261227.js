// The material tests' set-up in numbers (millimetres; X right, Y up, Z to the front; the pull runs along X 0, Z 0; Y 0 is the bench): shared by the model's
// generator (tools/material-test-20261227/), the tour's rig and its checks. Measured: the frame's overall size (published), the 100 mm between the
// jaws, the 73.37 mm span, each specimen's size. The rest is scaled from photographs: tools/model-tour/material-tour/README.md.
export const S = 0.002; // model units to a millimetre
export const toModel = ([x, y, z]) => [x * S, -z * S, y * S];
export const FRAME = Object.freeze({ high: 1358, wide: 382, front: 240, back: -260, bed: 240 });
export const JAW = Object.freeze({ low: 430, high: 530, half: 14.65, deep: 15, grip: 40 });       // the two jaw faces, 100 mm apart
export const GAUGE = JAW.high - JAW.low;
export const STRIP = Object.freeze({ wide: 25.25, thick: 0.2032, from: 396, to: 564 });
export const CELL_FOOT = 737;                                                                       // the load cell's lower face at rest
export const SPAN = 73.37;
export const FIXTURE = Object.freeze({ origin: 300, bar: [300, 320], pin: 347, roller: 5, block: 4 });
export const ROD = Object.freeze({ radius: 2.965, length: 305, y: 347 + 5 + 2.965 });               // rod 4: 5.93 mm
export const NOSE = Object.freeze({ long: 105, tip: 5 });
export const NOSE_DOWN = ROD.y + ROD.radius + NOSE.long - CELL_FOOT;                                // the crosshead's way at which the nose just touches
export const TABLE = 470;                                                                           // the cutting table's face
export const CLOTH = Object.freeze({ x: 90, back: -180, cut: 30, front: 55, y: 0.25, thick: 0.4 }); // the piece of fabric on it: 180 x 235, the strip in front of the cut
export const CALIPER = Object.freeze({ x: 15.2, open: 82 });
