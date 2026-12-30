// Made by tools/studio-play-20270119/scan-pack.py from the hall's Blender model (layout version 8). Do not edit: make it again.
// Angles in degrees as the eye in the scanner's booth sees them: yaw 0 looks down the hall to the doors, + to the right; pitch 0 is level, + up.
// The game's points are calculated from that model. The project's scanner has not measured this hall.
export const HALL = Object.freeze({ eye: [0.0, 21.35, 2.25], yaw: [-56.0, 56.0], pitch: [-46.0, 38.0], deep: 16, size: [1792, 1344], near: 1.0, far: 24.0, folder: 'assets/play/20270119/scanner/', files: {hall: 'hall.3aded1caaa7491bb.webp', depth: 'depth.96e898959efcb36e.bin.gz', round: 'round.9bd9f2ceab66183d.webp', cards: 'cards.fc7d926b7197f632.webp'}, home: [[38.47, 3.85, 42.33, 9.5]] });
// box: what a thing covers; cells, bits: its outline in cells of 0.25 degrees, row by row from the lower left, eight to a byte, lowest bit first, count of them; piece: x, y, width, height of its
// piece of the depth picture, at: where that begins in the file; file: the piece of the lit picture; distance: metres. Spots go from easy to hard.
export const CELL = 0.25;
export const THINGS = Object.freeze([
  { id: 'cone', name: 'Cone', spots: [
    {box: [-10.93, -24.01, -5.18, -17.26], cells: [23, 27], bits: 'e00300f8ff00feff9fffffcffffff3ff7ffcff1fe0ff07c0ff01e0ff00f03f00f81f00f80f00fc0700fe0100ff00007f00803f00c00f00e00700f00300f00100f800003c00001e00000e00000700', count: 263, piece: [696, 864, 136, 176], at: 2408448, distance: 5.3, file: 'cone-0.8a2b10c093b52dc5.webp'},
    {box: [42.54, -14.9, 47.54, -8.65], cells: [20, 25], bits: '0080efffc3fffff1ff0ff0ff00ff07e07f00fe07e07f00fe03e03f00fc03c03f00fc01c01f00f801801f00f801800f00f800000f00f0000007007000000700', count: 199, piece: [1552, 728, 128, 168], at: 2432384, distance: 5.59, file: 'cone-1.d9dce0f16a7778d7.webp'},
    {box: [-15.46, -10.83, -13.21, -7.83], cells: [9, 12], bits: 'fcfff3c383070f1e1c3060c08001', count: 49, piece: [624, 712, 88, 112], at: 2453888, distance: 12.02, file: 'cone-2.26ab536c70adca57.webp'} ] },
  { id: 'eight', name: '8-ball', spots: [
    {box: [12.21, -23.09, 17.21, -18.59], cells: [20, 18], bits: 'c03f00ff0ff8ffc1ff3ffeffe7ff7ffefff7fffffffffffffffffffffffffeffe7ff7ffcff83ff1ff0ff00fc03', count: 290, piece: [1072, 888, 120, 136], at: 2463744, distance: 5.32, file: 'eight-0.58ae60599ba0e4b2.webp'},
    {box: [39.69, 0.65, 44.19, 5.15], cells: [18, 18], bits: 'c007c0ff80ff07ff3ffefff9fff7ffdfffffffffffffffffffff7ffefff9ffc7ff0ffe1ff03f003f00', count: 253, piece: [1512, 504, 112, 136], at: 2480064, distance: 5.91, file: 'eight-1.efe88955f8047b79.webp'},
    {box: [10.61, -0.19, 12.36, 1.06], cells: [7, 5], bits: '7efffff701', count: 30, piece: [1040, 568, 80, 104], at: 2495296, distance: 13.05, file: 'eight-2.9827456ddb10c3ac.webp'} ] },
  { id: 'tire', name: 'Tire', spots: [
    {box: [17.51, -18.11, 22.01, -13.36], cells: [18, 19], bits: '800780ff80ff0fff3ffcfff9efef9fff7ffeffffffffffffff5fff7ffffdfde7ff0fff3ffc7fc0ff00f800', count: 261, piece: [1152, 800, 120, 144], at: 2503616, distance: 6.96, file: 'tire-0.dd5ec4352241ba9e.webp'},
    {box: [21.18, -14.04, 24.93, -10.29], cells: [15, 15], bits: 'c003fc07ffc7fff3f3fbfb7df7bffffffd9f9edfcfffc7ffc17f800700', count: 162, piece: [1216, 752, 96, 128], at: 2520896, distance: 9.07, file: 'tire-1.ce69b2a48ac69a8b.webp'},
    {box: [23.87, -10.59, 26.87, -7.59], cells: [12, 12], bits: 'f0c03ffee7f55fffff7ffff5cfef7ffc031f', count: 107, piece: [1256, 712, 96, 112], at: 2533184, distance: 12.12, file: 'tire-2.4a60ac3b863b3496.webp'} ] },
  { id: 'guitar', name: 'Guitar', spots: [
    {box: [-4.16, -16.86, -1.16, -7.36], cells: [12, 38], bits: '000400fce77ffefffffffffffeef7ffcc77ffce77ffee6476c000660000660000660000660000660000660000660000660000660000cc00008', count: 186, piece: [808, 712, 88, 208], at: 2543936, distance: 7.56, file: 'guitar-0.ce403e787d883095.webp'},
    {box: [30.13, -12.58, 32.38, -5.58], cells: [9, 28], bits: 'befcffffffdfbf3f7ffefc798600010204081020408000010204183060800001', count: 103, piece: [1360, 680, 80, 176], at: 2562240, distance: 10.01, file: 'guitar-1.34859cceb1e6b551.webp'},
    {box: [-22.18, -7.24, -20.68, -2.99], cells: [6, 17], bits: 'ffff7b9e670000000000402008', count: 35, piece: [520, 632, 64, 144], at: 2576320, distance: 17.24, file: 'guitar-2.1154f5b8e75d7c9b.webp'} ] },
  { id: 'trophy', name: 'Trophy', spots: [
    {box: [-36.6, -13.11, -32.35, -8.11], cells: [17, 20], bits: 'f80bf07fe0ff80ff01fe0170004000800080030002000e003e00fe00ff0ffd27f98ff93ff37ffaffc3ff01', count: 158, piece: [288, 720, 112, 144], at: 2585536, distance: 6.01, file: 'trophy-0.240ddce61e3f7707.webp'},
    {box: [13.67, -12.01, 15.67, -9.01], cells: [8, 12], bits: 'fcfc7c3010103078fcfcfffc', count: 53, piece: [1096, 736, 80, 112], at: 2601664, distance: 10.71, file: 'trophy-1.84e8a6abe6ff0935.webp'},
    {box: [15.19, 0.08, 16.69, 1.33], cells: [6, 5], bits: '8ce7fb3f', count: 22, piece: [1112, 568, 80, 104], at: 2610624, distance: 13.42, file: 'trophy-2.fd6ecc90d8415d8d.webp'} ] },
  { id: 'disc', name: 'Brake disc', spots: [
    {box: [-14.41, -18.27, -9.41, -12.52], cells: [20, 23], bits: 'c03f00ff0ff0ff00fc03000200d600d83e40ff07f8dfe033ff3cf3efffffcdfffffcfcfccfefffff7ef3cf33fef4ff81ff0fd07e005403000200', count: 266, piece: [640, 792, 128, 152], at: 2618944, distance: 7.0, file: 'disc-0.582ebc72bfb8f7b5.webp'},
    {box: [-17.63, -13.56, -13.88, -9.31], cells: [15, 17], bits: 'f807fc03200018003fe0fff8fd9c7cfebfffde7dfffeefe4707ef81ff803f000', count: 147, piece: [592, 736, 104, 136], at: 2638400, distance: 9.51, file: 'disc-1.0109e67a94a8a771.webp'},
    {box: [-48.89, -14.07, -45.14, -9.82], cells: [15, 17], bits: 'f007fc07200010002fc03ff81f9cfdfeffffff79deffefedf7e6e37ff01fd002', count: 152, piece: [96, 744, 104, 136], at: 2652544, distance: 9.16, file: 'disc-2.32cfd85ba44e95f2.webp'} ] },
  { id: 'headphones', name: 'Headphones', spots: [
    {box: [34.47, -12.81, 39.22, -8.81], cells: [19, 16], bits: '1c00f001cc0ff07ec0ff03fe1ff07f80df03fc04e02300080340300083030c783880ff00f001', count: 118, piece: [1424, 728, 120, 128], at: 2666688, distance: 6.25, file: 'headphones-0.69c3e1250350125e.webp'},
    {box: [32.83, 0.77, 38.33, 5.27], cells: [22, 18], bits: '18008c0f80f703f0ff01fc7f00ff1fc0ff07f0ff00fc3e003f078047008030002018000c0e8001077080070fc0ff01c01f00', count: 153, piece: [1400, 504, 128, 136], at: 2682048, distance: 5.41, file: 'headphones-1.e03c70b0a676364a.webp'},
    {box: [-27.14, -9.35, -23.89, -6.85], cells: [13, 10], bits: '06e0c01df8037fe00d980022200c067f00', count: 48, piece: [440, 696, 96, 104], at: 2699456, distance: 13.69, file: 'headphones-2.12b879aee66546b3.webp'} ] },
  { id: 'duck', name: 'Rubber duck', spots: [
    {box: [25.4, -21.71, 29.65, -17.46], cells: [17, 17], bits: 'c01fe0ffe0ffe3ffe7ffcfffdfffbfff7ffffff8ffe1ffc7ff8fff0ff03fc03f003f003c00', count: 206, piece: [1280, 872, 112, 128], at: 2709440, distance: 5.7, file: 'duck-0.b1a890173f982f9f.webp'},
    {box: [-46.84, -20.45, -42.84, -16.45], cells: [16, 16], bits: 'f003fc0ffe1ffe3ffe7ffe7ffefffefffe7ffe1fff1ffe1ffe01fe01fc007800', count: 176, piece: [128, 856, 104, 128], at: 2723776, distance: 6.08, file: 'duck-1.4ef841dbad3972fe.webp'},
    {box: [19.04, -7.26, 21.54, -4.26], cells: [10, 12], bits: 'f8f1efffffffffcf1ffff0c30f3e70', count: 88, piece: [1176, 656, 88, 112], at: 2737088, distance: 17.56, file: 'duck-2.955a27a0a3560a16.webp'} ] },
  { id: 'aircraft', name: 'Aircraft', spots: [
    {box: [-0.63, 7.97, 3.62, 12.22], cells: [17, 17], bits: '02601ce071c0c3c1f38fe7ff97ff3fff7ff8ffc0ff03ff03ce070e8f0f9c0f200100010000', count: 147, piece: [864, 288, 120, 248], at: 2746944, distance: 10.15, file: 'aircraft-0.c08fbbf996378cd4.webp'},
    {box: [-35.39, 8.09, -27.64, 13.34], cells: [31, 21], bits: '0004000000020000001e0000007f0008007f3e06007c3f0300fccf0000fe770000ff3f0000e03ff0ff010fffff3fc7ffdf1ffbffef83f3ff078c0100c00700c0c103003ce8030006f40100007c0040001e00', count: 239, piece: [296, 280, 192, 248], at: 2776704, distance: 8.4, file: 'aircraft-1.fd05390d78307440.webp'},
    {box: [26.45, 2.67, 31.95, 6.67], cells: [22, 16], bits: '400000107000383c00be0e00dc23fefffcfffffffffffcff3ffcff0f803f03f0ce00fc23e073001c00000100', count: 167, piece: [1288, 368, 144, 248], at: 2824320, distance: 11.59, file: 'aircraft-2.a2c61ce2469ea5ee.webp'} ] }
]);
