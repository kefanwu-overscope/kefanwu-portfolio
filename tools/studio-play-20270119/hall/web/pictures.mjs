// node pictures.mjs [quality]: the prints and the screens of the machines as WebP, assets/play/20270122/hall/pic/. Names stay those of the drawn hall without their ending.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { OUT, RAW, WORK, ZONES, KIND, save } from './lib.mjs';
const sharp = createRequire(process.env.PLAYWRIGHT_MODULE + '/')('sharp'), done = {};
export async function pictures() {
  const all = {};
  for (const z of ZONES) if (fs.existsSync(path.join(RAW, z + '.json'))) for (const m of JSON.parse(fs.readFileSync(path.join(RAW, z + '.json'), 'utf8')).materials) if (m.picture) (all[m.picture.replace(/\.\w+$/, '')] ||= { from: m.path, ...m, zones: [] }).zones.push(z);
  for (const [name, m] of Object.entries(all)) {
    const kind = KIND(m), wide = kind === 'screen' ? 1024 : name === 'road' ? 1024 : name.startsWith('side') ? 384 : 768, own = SCREENS[name] && fs.existsSync(SCREENS[name].from) ? SCREENS[name] : null, from = own ? own.from : m.from.replaceAll('\\', '/'), to = own?.as || name, file = `pic/${to}.webp`;
    if (!fs.existsSync(from)) { console.log('no picture', from); continue; }
    let q = sharp(from); const meta = await q.metadata(); if (own) q = q.extract(crop(meta, own));
    q = q.resize({ width: Math.min(wide, meta.width) }); if (own?.soft) q = sharp(await q.png().toBuffer()).blur(own.soft);
    const b = await q.webp({ quality: own?.fine || 74, effort: 6, smartSubsample: kind !== 'screen' }).toBuffer({ resolveWithObject: true });
    save(path.join(OUT, file), b.data); done[name] = { file, bytes: b.data.length, size: [b.info.width, b.info.height], ...(kind === 'screen' ? { power: +m.power.toFixed(3), gamma: +m.gamma.toFixed(2), sat: +m.sat.toFixed(2) } : {}) };
    if (b.data.length > 12000) { const s = await sharp(b.data).resize({ width: Math.round(b.info.width / 2) }).webp({ quality: own?.less || 62, effort: 6, smartSubsample: true }).toBuffer(), small = `pic/${to}-s.webp`; save(path.join(OUT, small), s); Object.assign(done[name], { small, smallBytes: s.length }); }      // for phones and for what stands far away
  }
  return done;
}
// pictures of the games themselves in place of the drawn stand-ins, made by screens.cjs with the interface the owner chose: { from, at: [middle x, middle y, width] in parts of the picture, ratio }.
// Where such a picture is missing the drawn one stays.
const GAMES = process.env.HALL_GAMES || path.join(WORK, 'screens') + '/';
// A second word: the new name of a picture that was taken again; the machine in the scene keeps asking for the old one.
export const SCREENS = Object.fromEntries(Object.entries({      // name: the shape of the machine's screen, width to height. BEAT THE CURE (a clock), STRETCH GOAL (lamps) and POOL SNIPER (the table) have none
  'screen-cone': [1.875, 'screen-cone-9'], 'screen-lap': [1.875, 'screen-lap-9'], 'screen-send': [2.717, 'screen-send-9'], 'screen-ride-8': [1.5556, 'screen-ride-9'], 'screen-jet': [1.1365, 'screen-jet-9'], 'screen-fret-8': [0.5596, 'screen-fret-9'],
  'screen-strings': [0.9, 'screen-strings-9'], 'screen-weld-8': [1.55, 'screen-weld-10'], 'screen-hold-8': [2.2321, 'screen-hold-9'], 'screen-duct-8': [3.4847, 'screen-duct-9'], 'screen-scan2': [1.5882, 'screen-scan-10'],
  'screen-duty': [1.7857, 'screen-duty-11'], 'screen-seat': [1.7857, 'screen-seat-11'], 'screen-cones': [1.7857, 'screen-cones-11'],
}).map(([name, given]) => [name, [given].flat()]).map(([name, [ratio, as = name]]) => [name, { from: GAMES + as + '.png', as, ratio, ...(name === 'screen-scan2' ? { soft: 0.7, fine: 42, less: 25 } : ['screen-jet', 'screen-weld-8'].includes(name) ? { fine: 44, less: 40 } : { fine: 60, less: 50 }) }])); // fine and less: how good the large and the small file are; soft: a cloud of points is the dearest thing there is for a picture file; the lake and the brushed steel follow
export const crop = (meta, { at = [.5, .5, 1], ratio }) => { const w = Math.round(meta.width * at[2]), h = Math.min(meta.height, Math.round(w / ratio)), left = Math.round(Math.min(meta.width - w, Math.max(0, at[0] * meta.width - w / 2))), top = Math.round(Math.min(meta.height - h, Math.max(0, at[1] * meta.height - h / 2))); return { left, top, width: w, height: h }; };
