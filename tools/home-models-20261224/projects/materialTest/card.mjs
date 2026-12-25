import { during } from '../../page/motion.mjs';
import { FILM, FILM_ROWS, filmAt } from '../../../../project-model-tour-materialTest-shapes-20261227.js';
import { GAUGE, JAW, S } from '../../../../project-model-tour-materialTest-setup-20261227.js';

// One tensile test of the clear film: the crosshead rises 200 mm, the film goes to three times its length and necks (its shape is the tour's own, filmAt), and
// the curve measured on it (LDPE-1) is drawn beside the machine, piece by piece, each whole when the film has reached its strain.
export const TRAVEL = 200;
export const PIECES = 44, REACH = [0.0014, 0.0023, 0.0033, 0.0042, 0.0053, 0.0065, 0.0078, 0.0091, 0.0105, 0.012, 0.0137, 0.0156, 0.0176, 0.0199, 0.0226, 0.0256, 0.0286, 0.0326, 0.0369, 0.0437, 0.0516, 0.0635, 0.0817, 0.1162, 0.1588, 0.2033, 0.2329, 0.2652, 0.3036, 0.3421, 0.3879, 0.4357, 0.4737, 0.5193, 0.5586, 0.609, 0.6571, 0.7059, 0.7504, 0.8017, 0.8526, 0.9026, 0.9524, 1];                             // each piece's end, as a share of the 200 mm (the package's own list, source.cardGraph)
export const liftAt = (t) => { const u = Math.max(0, Math.min(1, (t - .1) / .8)); return u * u * u * (u * (6 * u - 15) + 10); };
export default {
  frames: 150, fps: 60, mode: 'assembly',
  what: 'One tensile test: the crosshead rises 200 mm and the clear film stretches to three times its length and necks, while its measured stress-strain curve is drawn beside the machine. The film is whole at the end.',
  pose(t, { pick }) {
    const lift = liftAt(t), travel = TRAVEL * lift, rows = filmAt(travel);
    for (const group of ['cross', 'grip_high']) pick(`group:${group}`).move([0, 0, travel * S]);
    if (travel > 0) pick('group:film').shape(([x, y, z]) => { const m = Math.max(0, Math.min(1, (z / S - JAW.low) / GAUGE)), [height, wide] = rows[Math.round(m * FILM_ROWS)]; return [x, y + Math.sign(y) * FILM.width / 2 * S * (wide - 1), (JAW.low + height) * S]; });
    const axes = during(t, .02, .1); if (axes > 0) pick('name:graph_axes').show(true).fade(axes);
    REACH.forEach((reach, k) => { const from = k ? REACH[k - 1] : 0, on = Math.max(0, Math.min(1, (lift - from) / (reach - from))); if (on > 0) pick(`name:graph_${String(k).padStart(2, '0')}`).show(true).fade(on); });
  },
};
