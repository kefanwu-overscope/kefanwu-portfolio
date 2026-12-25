// The saved study of the vine robot's reinforcement as its tour draws it (seven-tours-20261223): the field, its loads and its fixture, as the tour
// published before had them (project-model-tour-vineRobot-20261221.js, 2026-12-05). The field, registered to the package's plates, brackets, connectors
// and joints, ships byte for byte in assets/model-tour/vineRobot-fea-20261205/ with its provenance. Its legend is the field's own: 0 to 1.475 mm, 0 to
// 119.5 MPa, the study's numbers the owner chose for the page (2026-12-04).
export const FEA = Object.freeze({
  provenanceUrl: 'assets/model-tour/vineRobot-fea-20261205/provenance.json',
  field: Object.freeze({ url: 'assets/model-tour/vineRobot-fea-20261205/reinforcement-field.bin.gz', part: 'mat_aero_part_3', fields: ['displacement', 'vonMises'],
    // The sweep runs up from the study's fixed edges (the bottom plate's long edges, z 0.2447) to the plates' tops.
    axial: Object.freeze({ from: [0.12, 0, 0.2447], to: [0.12, 0, 2.2016], axis: [0, 0, 1] }),
    // The FE surface is drawn 0.6 mm nearer the camera in depth than it sits (source units, 0.00661 per mm), so the parts' own facets never cut through it.
    lift: 0.6 * 0.00661 }),
  // The asset header's own legend maxima (fields[].legendMaxMm / legendMaxMPa) and SolidWorks' maxima.
  legend: Object.freeze({ displacementMax: 1.475, stressMax: 119.5 }),
  solidWorks: Object.freeze({ displacementMaxMm: 1.4754107, vonMisesNodalMaxMPa: 119.53051 }),
  strings: Object.freeze({ legend: 'Displacement (mm)', legendMin: '0', legendMax: '1.475', stressLegend: 'Von Mises stress (MPa)', stressLegendMax: '119.5', fixture: 'Fixed' }),
  // The load (500 lbf on each of four plates, acting outward on their inner faces), drawn as arrows standing off the plates' outer faces; the fixture (two
  // long edges of the bottom plate), beside the edges' middles. No leader: the bottom plate's stress peak sits on the fixed edges, an effect of the restraint.
  loads: Object.freeze([
    ...[0.75, 1.25, 1.75].map((z) => Object.freeze({ part: 'mat_aero_part_3', at: [0.12, -0.8007, z], dir: [0, -1, 0] })),
    ...[0.75, 1.25, 1.75].map((z) => Object.freeze({ part: 'mat_aero_part_6', at: [0.12, 0.8006, z], dir: [0, 1, 0] })),
    ...[0.75, 1.25, 1.75].map((z) => Object.freeze({ part: 'mat_aero_part_0', at: [1.0682, 0, z], dir: [1, 0, 0] })),
    ...[-0.3, 0.12, 0.54].map((x) => Object.freeze({ part: 'mat_aero_part_1', at: [x, 0, 0.2029], dir: [0, 0, -1] })),
  ]),
  fixtures: Object.freeze([
    Object.freeze({ part: 'mat_aero_part_1', at: [0.1229, -0.6799, 0.2447], normal: [0, -1, 0] }),
    Object.freeze({ part: 'mat_aero_part_1', at: [0.1229, 0.6798, 0.2447], normal: [0, 1, 0] }),
  ]),
});
