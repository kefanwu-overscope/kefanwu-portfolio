// The finishes of the circuit's boards (circuit.mjs), kept apart from the machine's own (slots.mjs spreads them in): one dull and one of
// bright metal, both coloured corner by corner, so that a whole board is two drawn parts.
export const CIRCUIT_SLOTS = Object.freeze({
  circuitDull: { name: 'Circuit boards and plastics', srgb: '#ffffff', roughness: 0.46, vertexColors: true },
  circuitMetal: { name: 'Circuit metal', srgb: '#ffffff', roughness: 0.3, metalness: 0.85, vertexColors: true },
});
