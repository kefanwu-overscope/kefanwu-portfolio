// For the checks and the film of Beat the Cure, in the page: where a place of the rules (x as seen, v; millimetres) lies in the window. Built from the play's own surface and camera.
import { fetchProjectBuffer } from '/studio-inspector-loader.js';
import { readBufferView } from '/studio-motion-runtime.js?v=page-integrated-20260930';
import { makeSurface } from '/play/20270204/carbon-surface.js';

export async function makeSpot(p) {
  const at = '/assets/play/20270119/carbonSeat/', about = await (await fetch(`${at}seat.json`)).json(), surface = makeSurface({ ...about.net, net: readBufferView(await fetchProjectBuffer(at + about.file), about.net.points) }), camera = p.context.stage.camera, where = [0, 0, 0];
  const project = (x, y, z) => { const e = camera.position.clone().set(x, y, z).project(camera); return [(e.x + 1) / 2 * innerWidth, (1 - e.y) / 2 * innerHeight]; };
  return Object.assign((x, v) => { surface.hand(x, v, where); return project(...where); }, { project, surface });
}
