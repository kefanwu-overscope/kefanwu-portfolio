// Which parts stand in the finished module (restNodes) and which wait, hidden, for a tour's scenes (setNodes). A set shares the geometry of the part it
// repeats: only its place and its finish are its own.
import { CHAIN, deckParts, flatPlates, laidBeads, linkMeshes, oldSteering, parts, SECOND_MODULE_MM, UNITS_PER_MM, ORIGIN } from './parts.mjs';

// The deck is not in the module at rest, and so neither are the screws that go into it: bracket, idlers and top mount hang from it.
export const whole = () => parts({ hand: -1 }), withDeck = ({ group }) => group === 'deck_screws';
export const restNodes = () => whole().filter((part) => !withDeck(part));
// The second module is there for the picture of both wheels, a robot's width away: what cannot be seen from there is left out of it, and its chains run as links.
export const SECOND_WITHOUT = ['Base screws', 'Upper spacer', 'Turntable screws', 'Turntable screw nuts', 'Collar set screw', 'Hub set screw', 'Hub bearing shields', 'Axle bearing seal, outer', 'Axle bearing seal, motor side', 'Sleeve screw', 'Flange coupling screws',
  'Encoder shaft', 'Encoder face, hole floors', 'Cradle screws', 'Mount bolt nuts', 'Stepper cover screws', 'Stepper cover screw recesses', 'Stepper screws', 'Bracket inserts', 'Idler bearing races', 'Idler bearing seals',
  'Drive chain links', 'Drive chain pin ends', 'Steering chain links', 'Steering chain pin ends'];
export const SETS = {
  second: 'the other front module, 815 mm outboard: every part that can be seen from there, mirrored, except the gear motor, its bolts and the slotted plate, which are its own',
  old: 'the steering drive before the redesign: 10-tooth sprocket and flat stepper plate, for the same stepper close to the 80 (OLD_STEERING); no idlers; its 96 slack links are the final chain\'s',
  flat: 'the three housing plates lying flat, side by base by side, bare',
  bare: 'housing and motor mount in bare steel, in the same place as the painted ones, with the weld beads as they are laid (the painted ones are almost flush)',
  printed: 'the test fit: black printed housing and green printed motor mount, in the same place',
  deck: 'the maple deck both modules hang from, and the screws that hold bracket, idlers and top mount to it',
  link: 'one link of each kind for either chain, in its own frame: kit.mjs says where they stand at any angle',
};
const still = { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] };
const shifted = ([u, v, w]) => ({ ...still, position: [-u * UNITS_PER_MM || 0, v * UNITS_PER_MM, w * UNITS_PER_MM] });
export const OTHER_MODULE = { position: [2 * ORIGIN[0] + SECOND_MODULE_MM * UNITS_PER_MM, 0, 0], quaternion: [0, 0, 0, 1], scale: [-1, 1, 1] };
const HANDED = (part) => ['drive_motor', 'slot_bolts'].includes(part.group) || part.name === 'Slotted motor plate';
const BARE = { 'Housing side, motor side': 'Bare steel, sides', 'Housing side, outer': 'Bare steel, sides', 'Housing base with its ear': 'Bare steel, base', 'Housing cross bar': 'Bare steel, bar', 'Housing beads, motor side': 'Weld bead', 'Housing beads, outer side': 'Weld bead', 'Housing bead along the ear': 'Weld bead', 'Housing beads, cross bar': 'Weld bead',
  'Slotted motor plate': 'Bare steel, base', 'Motor mount side plate': 'Bare steel, sides', 'Motor mount gusset': 'Bare steel, bar', 'Motor mount beads': 'Weld bead' };

export function setNodes(rest) {
  const own = parts({ hand: 1 }).filter(HANDED), of = (name, list = rest) => list.find((part) => part.name === name), nodes = [];
  for (const part of rest.filter(({ name }) => !SECOND_WITHOUT.includes(name))) nodes.push({ ...(HANDED(part) ? of(part.name, own) : part), name: `Second module: ${part.name}`, group: `second:${part.group}`, transform: OTHER_MODULE });
  const old = oldSteering();
  for (const { group, name, slot, mesh } of old.parts.filter((part) => part.group !== 'steering_chain')) nodes.push({ group: `old:${group}`, name: `Old layout: ${name}`, slot, mesh });
  for (const { of: name, transform } of flatPlates(rest)) nodes.push({ ...of(name), name: `Flat: ${name}`, group: 'flat:plates', slot: BARE[name], transform });
  const laid = laidBeads(); for (const [name, slot] of Object.entries(BARE)) { const like = of(name) || of('Housing beads, outer side'); nodes.push({ ...like, ...(laid[name] ? { mesh: laid[name] } : {}), name: `Bare: ${name}`, group: `bare:${like.group}`, slot }); }
  for (const name of Object.keys(BARE)) if (BARE[name] !== 'Weld bead') nodes.push({ ...of(name), name: `Printed: ${name}`, group: `printed:${of(name).group}`, slot: of(name).group === 'housing' ? 'Black print' : 'Green print' });
  for (const { name, slot, mesh } of [...deckParts(), ...whole().filter(withDeck)]) nodes.push({ group: 'deck:deck', name, slot, mesh });
  const second = whole().find(({ name }) => name === 'Bracket screws'); nodes.push({ group: 'deck:deck', name: 'Second module: Bracket screws', slot: second.slot, mesh: second.mesh, transform: OTHER_MODULE });
  nodes.push(...linkKit());
  return nodes;
}
// One inner link, one outer link and one link's pin ends of each chain. They are placed by kit.mjs's matrices, so they are not moved or mirrored here.
export const linkKit = () => ['drive', 'steering'].flatMap((kind) => { const set = linkMeshes(CHAIN[kind], CHAIN[kind].detail); return [['inner', kind === 'drive' ? 'Nickel chain' : 'Dark chain'], ['outer', kind === 'drive' ? 'Nickel chain' : 'Dark chain'], ['pins', 'Bright pin ends']].map(([part, slot]) => ({ group: `link:${kind}`, name: `Link: ${kind} chain, ${part}`, slot, mesh: set[part], loose: true })); });
