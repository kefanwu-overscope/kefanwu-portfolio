// Shape references and interpretation: README.md. Units: mm, in the guitar frame.
import { positions as holes, guard, FLOOR } from '../../education-frame-20270103.js';
import { SLOTS as TELE } from '../telecaster-20261229/slots.mjs';
import { SLOTS as OPTICAL } from '../scanner-20261223/slots.mjs';
import { SLOTS as PRINT } from '../pool-20261229/slots.mjs';
export const SLOTS = {
  ...TELE,
  zip:{name:'Folded seam',srgb:'#91a2ae',roughness:.42,finish:{film:{tint:'#9eacb5',edge:'#68808f',wall:.5,most:.84,gloss:.35}}},
  plate:{name:'Print bed',srgb:'#393e45',roughness:.81,surface:{scale:620,bumpStrength:.14,bumpDistance:.0004,roughnessVariation:.1}},
  fill:{name:'PLA web',srgb:'#496189',roughness:.64},
  graphite:{name:'Fan housing',srgb:'#333941',roughness:.52},
  navy: {...PRINT.blueUp, name:'Navy PLA',srgb:'#1f2536', finish:{timber:'printed',specular:.2}},
  gray: {...PRINT.blueUp,name:'Gray printed cover',srgb:'#78818c',finish:{timber:'printed',specular:.28}},
  copper:{name:'Copper shielding',srgb:'#cf9573',metalness:1,roughness:.24,finish:{timber:'foil'}},
  clear:OPTICAL.acrylicFace, edge:{...OPTICAL.acrylicEdge,vertexColors:false,finish:{film:{tint:'#78929e',edge:'#587585',wall:.43,most:.71,shade:.18,gloss:.42}}},
  black:{name:'Blackened screws',srgb:'#303337',metalness:.6,roughness:.4},
  yellow:{name:'Yellow lead',srgb:'#ffc11b'}, white:{name:'White lead',srgb:'#eeeeea'},
  pouch:{name:'Bag film',srgb:'#bac8d2',roughness:.65,finish:{creased:{unit:.0028,size:11,depth:1.32},film:{tint:'#d9e5ee',edge:'#677787',wall:.13,most:.64,shade:.18,gloss:.92}}},
  label:{name:'Paper label',srgb:'#f2eee5'}, cut:{name:'Cutting point',srgb:'#f28931'}
};
import * as F from '../../telecaster-frame-20261229.js';
import { add, asPublished, block, circle, crease, cross, cylinder, extrude, frame, inset, join, lathe, map, move, panScrew, place, ring, roundedRect, scale, sub, through, tidy, tube, unit } from '../scanner-20261223/mesh.mjs';

const { TOP, BACK, SCALE } = F, list = [];
let shown = true;
// done: a mesh with its own normals (and uv); raw: its points stay in the order they were made in (the tour moves them), smooth all over
const inOrder = (mesh) => { const { position, index } = mesh, normal = new Array(position.length).fill(0); for (let i = 0; i < index.length; i += 3) { const [a, b, c] = index.slice(i, i + 3).map((v) => position.slice(3 * v, 3 * v + 3)), n = cross(sub(b, a), sub(c, a)); for (const v of index.slice(i, i + 3)) for (let k = 0; k < 3; k++) normal[3 * v + k] += n[k]; } for (let i = 0; i < normal.length; i += 3) { const l = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1; for (let k = 0; k < 3; k++) normal[i + k] /= l; } return { position, normal, index }; };
export const put = (name, group, slot, mesh, { angle = 33, done = false, raw = false, at = [0, 0, 0] } = {}) => { list.push({ name, group, slot, at, visible: shown, mesh: raw ? inOrder(mesh) : done ? mesh : crease(tidy(mesh, 1e-4), angle) }); };
export const hide = (fn) => { shown = false; fn(); shown = true; };
// A skin through closed rings of the same number of points, its two ends closed.
export function loft(rings) {
  const out = { position: [], index: [] }, m = rings[0].length;
  for (const r of rings) for (const p of r) out.position.push(...p);
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; out.index.push(a, b, d, a, d, c); }
  for (const [end, flip] of [[0, true], [rings.length - 1, false]]) { const c = out.position.length / 3, mid = rings[end].reduce((s, p) => add(s, scale(p, 1 / m)), [0, 0, 0]); out.position.push(...mid); for (let j = 0; j < m; j++) { const a = end * m + j, b = end * m + (j + 1) % m; out.index.push(...(flip ? [c, b, a] : [c, a, b])); } }
  return out;
}

const drill = (points,r=1.65) => points.map(([x,y])=>circle(x,y,r,14));
const pickup = {a:[44,24], b:[30,-24]};
// Each string rises beside its bridge spring, then crosses onto the saddle.
const strings = F.STRING_HOLES.map(([x,y])=>[x,y+3.48]);
const mount = [...holes.A,...holes.B];
// Open pockets and the two channels to the controls are indentations in the perimeter.
const back = [[-33,-21],[9,-66]], tail = [[170,49],[137,67],[12,67],[-33,22]];
const shoulder = [[138,-66],[170,-47],[192,-29],[213,-28],[213,28],[191,29]];
const bridgeWell = [[32,-39],[27,-37],[14,-20],[24,36],[46,42],[63,38],[66,-12],[48,-40],[41,-40]];
const neckWell = [[128,8],[128,35],[132,42],[140,44],[160,44],[168,40],[171,33],[171,-33],[166,-42],[160,-44],[139,-44],[132,-40],[128,-34],[128,-6]];
const main = [...back,[32,-66],...bridgeWell,[41,-66],[52,-66],...neckWell,[66,-66]];
const foot = [...back,...shoulder,...tail];
const perimeter = [...main,...shoulder.slice(0,2),[178,-40.45],[178,41.38],...tail];
put('body','body','navy',join(extrude(foot,drill(strings,1.6),BACK,FLOOR,.45),
  extrude([...main,...shoulder,...tail],drill([...strings,...mount]),FLOOR,F.POCKET_FLOOR),
  extrude(perimeter,drill([...strings,...mount]),F.POCKET_FLOOR,TOP,.35)));
const copperLoops = [bridgeWell,neckWell,[[54,-65],[128,6],[128,-5],[65,-65]],[[33,-65],[40,-65],[40,-40],[33,-40]]];
// Tape in strips on the floors, then along the open walls and folded some 5 mm over
// the body's face, cut at the corners. The face lies flat below the bridge and
// guard, and keeps clear of the bolts. Distances in mm.
const bolts=Object.values(holes).flat();
const outward=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [-(b[1]-a[1])/l,(b[0]-a[0])/l];};
// (one length of tape along a run of the wall's corners, its free edge cut by hand)
const lip=(run,j,wide=4.8)=>{
  const inner=[],outer=[],turn=run.slice(1).map((b,i)=>outward(run[i],b));
  run.forEach((p,i)=>{
    const mean=[0,1].map(k=>(turn[i-1]||turn[i])[k]+(turn[i]||turn[i-1])[k]),l=Math.hypot(...mean),way=mean.map(v=>v/l);
    const steps=i===run.length-1?1:Math.max(1,Math.ceil(Math.hypot(run[i+1][0]-p[0],run[i+1][1]-p[1])/6));
    inner.push([p[0]-.58*way[0],p[1]-.58*way[1]]);
    for(let k=0;k<steps;k++){
      const at=k?[0,1].map(c=>p[c]+(run[i+1][c]-p[c])*k/steps):p,to=k?turn[i]:way,u=at[0]*.21+at[1]*.17;
      let r=wide+.7*Math.sin(j*13)+.12*Math.sin(j*5+u*2.9);
      while(r>1&&bolts.some(b=>Math.hypot(b[0]-at[0]-r*to[0],b[1]-at[1]-r*to[1])<2.8))r-=.1;
      outer.push([at[0]+r*to[0],at[1]+r*to[1]]);
    }
  });
  return extrude([...inner,...outer.reverse()],[],TOP+.004+.002*(j%2),TOP+.019+.002*(j%2));
};
// Where one length ends and the next begins: at the corners, not oftener than the tape needs to lie flat.
function runs(loop,most=1.1){
  const out=[[loop[0]]];let turned=0;
  loop.slice(1).forEach((p,i)=>{
    out.at(-1).push(p);const next=loop[i+2];if(!next)return;
    const a=outward(loop[i],p),b=outward(p,next),angle=Math.acos(Math.min(1,a[0]*b[0]+a[1]*b[1]));
    turned+=angle;if(turned>most){out.push([p]);turned=0;}
  });
  // (a hair's gap at each cut)
  const near=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*.12/l,a[1]+(b[1]-a[1])*.12/l];};
  return out.map(run=>[near(run[0],run[1]),...run.slice(1,-1),near(run.at(-1),run.at(-2))]);
}
function clip(loop,y,side){
  const points=[];
  loop.forEach((p,i)=>{
    const q=loop[(i+1)%loop.length];
    if((p[1]-y)*side>=0)points.push(p);
    if((p[1]-y)*(q[1]-y)<0)points.push([p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]),y]);
  });
  return points;
}
for(const [i,loop] of copperLoops.entries()){
  const floor=inset(loop,-.38);
  if(i>1){
    const strip=extrude(floor,[],FLOOR+.06,FLOOR+.35);
    // (the long channel's walls and folds, up to the neck pickup's own)
    const wall=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]),o=[-(b[1]-a[1])/d,(b[0]-a[0])/d],at=(p,r)=>[p[0]+r*o[0],p[1]+r*o[1]];return extrude([at(a,-.58),at(b,-.58),at(b,-.34),at(a,-.34)],[],FLOOR+.4,TOP-.04);};
    const long=(j,from,to)=>{const p=loop[j-1],q=loop[j],at=u=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u];return [wall(at(from),at(to)),lip([at(from),at(to)],j,3.6)];};
    put('foil_'+(i+6),'copper','copper',i===2?join(strip,...long(1,.03,.92),...long(3,.1,.96)):strip);
    continue;
  }
  for(let k=0;k<3;k++){
    const slab=clip(clip(floor,-45+k*30,1),-15+k*30,-1),h=FLOOR+.28+.05*k;
    put('foil_'+(4*i+k),'copper','copper',extrude(slab,[],FLOOR+.056,h,.04));
  }
  const edge=inset(loop,-.34), inner=inset(loop,-.58);
  const walls=extrude([...edge,...inner.slice().reverse()],[],FLOOR+.4,TOP-.04);
  const lips=runs(loop).map((run,j)=>lip(run,j+1));
  put('foil_'+(4*i+3),'copper','copper',join(walls,...lips));
}
const neckSlot=F.stadium([150,-26],[150,26],8.35);
const panelSlot=F.stadium([30,-88],[142,-88],12.6);
const guardHoles=[neckSlot,panelSlot,...drill(holes.D,5.3),...drill([...holes.primary,...holes.A,...holes.C,...holes.E])];
// (the hole of screw A3 at (169, 46) lies 0.08 mm from the sheet's edge and crosses its chamfer: 5.5 mm2 of 17,504 too much on each face)
const sheet=asPublished('screw A3 on the chamfer',()=>extrude(guard,guardHoles,TOP+.05,TOP+3,.38));
const slices=[[],[]];
for(let i=0;i<sheet.index.length;i+=3){
  const tri=sheet.index.slice(i,i+3);
  slices[Number(tri.some(k=>sheet.position[k*3+2]!==sheet.position[tri[0]*3+2]))].push(...tri);
}
for(const [i,slot] of ['clear','edge'].entries())put('pickguard_'+slot,'guard',slot,{...sheet,index:slices[i]});
const RADIUS = 241, crown = (y) => -(y * y) / (2 * RADIUS); // the fingerboard's and frets' round
// ---- the neck ----
{
  const back = (x) => { const t = Math.min(1, Math.max(0, (x - 262) / (610 - 262))); return 23.4 - 2.9 * t; }; // how deep the neck is under the board's top
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const n = 22, ringAt = (x) => { // from the low side under the board, round the back
    const half = F.boardHalf(x), z0 = F.BOARD_TOP - 5 + Math.min(-0.02, crown(half) + 1.6), heel = 1 - ease(244, 272, x), deep = back(x), points = [];
    for (let k = 0; k <= n; k++) { const a = Math.PI * k / n, c = Math.cos(a), s = Math.sin(a), roundY = half * Math.sign(c) * Math.abs(c) ** 0.82, roundZ = F.BOARD_TOP - 5 - (deep - 5) * s ** 0.78;
      const e = 9, boxY = half * Math.sign(c) * Math.min(1, Math.abs(c) ** (2 / e) * 1.0), boxZ = F.BOARD_TOP - 5 - (F.BOARD_TOP - 5 - (F.POCKET_FLOOR+.15)) * Math.min(1, s ** (2 / e) * 1.0); points.push([x, roundY + (boxY - roundY) * heel, Math.min(z0, roundZ + (boxZ - roundZ) * heel)]); }
    return points; };
  const xs = [F.POCKET_END + 0.4, 200, 225, 240, 246, 252, 258, 264, 272, 285, 310, 360, 420, 480, 540, 600, 632, SCALE - 2];
  put('neck', 'neck', 'maple', loft(xs.map(ringAt)), { angle: 40 });
  // the head: a flat blade a little under the board, six keys in one line
  const [x0] = [SCALE], at = ([x, y]) => [x0 + x, y], edge = F.smooth([[-3, -21.4], [10, -21.6], [22, -23], [40, -27.4], [60, -32.6], [90, -38.4], [120, -41.6], [138, -43.6], [148, -47.4], [158, -52.2], [170, -53.8], [181, -49.4], [188, -39.5], [188, -27], [181, -15.5], [168, -7.6], [150, -1.2], [120, 7.4], [90, 16], [60, 24.4], [42, 29.4], [29, 31.6], [18, 30.4], [10, 26.4], [3, 22.6], [-3, 21.4]].map(at), 3);
  put('head', 'neck', 'maple', extrude(edge, [], F.HEAD_FACE - F.HEAD_THICK, F.HEAD_FACE, 1.6), { angle: 40 });
  // the round behind the nut, from the blade up to the board
  put('head_scarf', 'neck', 'maple', loft([[SCALE - 4, 0], [SCALE + 6, 0.1], [SCALE + 12, 0.45], [SCALE + 18, 0.85], [SCALE + 25, 1]].map(([x, t]) => { const top = F.BOARD_TOP - 5 + (F.HEAD_FACE - F.BOARD_TOP + 5) * t, half = 21.2 + 1.6 * t, low = F.HEAD_FACE - 13 + 2 * (1 - t); return [[x, half, top], [x, half, low + 6], [x, half * 0.8, low + 1], [x, 0, low - 1.6 * (1 - t)], [x, -half * 0.8, low + 1], [x, -half, low + 6], [x, -half, top]]; })), { angle: 50 });
  const m = 12, slab = (x) => { const h = F.boardHalf(x), topRow = Array.from({ length: m + 1 }, (unused, k) => { const y = h - 2 * h * k / m; return [x, y, F.BOARD_TOP + crown(y)]; }); return [...topRow.reverse(), [x, h, F.BOARD_TOP - 5], [x, -h, F.BOARD_TOP - 5]].reverse(); };
  put('fingerboard', 'neck', 'board', loft([178.6, 260, 350, 450, 550, SCALE - 2.6].map(slab)), { angle: 24 });
  const wire = (x) => { const h = F.boardHalf(x) - 0.4, path = Array.from({ length: 9 }, (unused, k) => { const y = -h + 2 * h * k / 8; return [x, y, F.BOARD_TOP + crown(y) - 0.1]; }); return tube(path, 1, 6, { outline: [[1.25, 0], [0.8, 0.85], [0, 1.15], [-0.8, 0.85], [-1.25, 0]].map(([a, b]) => [a, -b]).reverse(), up: [1, 0, 0] }); };
  for (let k = 1; k <= F.FRETS; k++) put(`fret_${String(k).padStart(2, '0')}`, 'neck', 'nickel', wire(F.fretAt(k)), { angle: 50 });
  const dots = [3, 5, 7, 9, 12, 15, 17, 19, 21].flatMap((k) => { const x = (F.fretAt(k) + F.fretAt(k - 1)) / 2; return k === 12 ? [[x, 13], [x, -13]] : [[x, 0]]; });
  put('dots', 'neck', 'dot', join(dots.map(([x, y]) => place(cylinder(3.1, -0.4, 0.06, 20), [x, y, F.BOARD_TOP + crown(y)], [[1, 0, 0], [0, 1, -y / RADIUS], [0, y / RADIUS, 1]]))));
  put('nut', 'neck', 'bone', block([SCALE - 2.6, -21.3, F.BOARD_TOP - 5], [SCALE + 0.9, 21.3, F.NUT_Z + 0.5], 0, 0.5));
  // keys: post, washer, housing, shaft and button (one mesh on each side of the blade)
  const key = ([x, y], k) => { const out = F.stringY(0, SCALE) + 13.8 - 7.2 * k + 7.5, button = [x, out + 9, F.HEAD_FACE - F.HEAD_THICK - 6.5];
    return { posts: [move(ring(3.05, 5.4, 0, 1.4, 20, 0.4), [x, y, F.HEAD_FACE]), move(lathe([[0, -2], [3, -2], [3, 6], [2.4, 7.2], [2.4, 9], [3, 10.2], [3, 12.4], [2.4, 13], [0, 13]], 18), [x, y, F.HEAD_FACE])],
      back: [move(extrude(roundedRect(-9, -8, 9, 8, 3, 3), [], -11, 0, 1.4), [x, y, F.HEAD_FACE - F.HEAD_THICK]), place(cylinder(2.1, y + 7 - y, button[1] - y, 12), [x, y, button[2]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]]), move(map(lathe([[0, -7.4], [3.4, -7], [4.6, -4], [4.6, 4], [3.4, 7], [0, 7.4]], 18), (p) => [p[0], p[2], p[1] * 0.62]), add(button, [0, 0, 0]))] }; };
  const keys = F.posts.map(key);
  put('posts', 'neck', 'chrome', join(keys.map((k) => k.posts))); put('keys', 'neck', 'chrome', join(keys.map((k) => k.back)));
}
const screw = (at, head = 5.4, long = 9, axes = undefined) => place(panScrew({ head, high: 1.7, shank: 2.6, long, segments: 18 }), at, axes);
const post=(x,y,r,z,h)=>move(cylinder(r,z,h,20,.2),[x,y,0]);
const screws=(key,pts,z,long)=>pts.forEach(([x,y],k)=>put('bolt_'+key+'_'+k,'fix'+key,'black',join(screw([x,y,z+.025],5.15,long),tube(Array.from({length:Math.floor((long-1)*7)},(_,i)=>[x+1.35*Math.cos(i*.78),y+1.35*Math.sin(i*.78),z-.56-i/7]),.16,4))));
const springs=(key,pts,from,to)=>pts.forEach(([x,y],k)=>put('coil_'+key+'_'+k,'spring'+key,'steel',tube(
  Array.from({length:81},(_,i)=>[x+2.15*Math.cos(i*Math.PI/8),y+2.15*Math.sin(i*Math.PI/8),from+.39+(to-from-.78)*i/80]),.36,7)));
put('neck_pickup','front','mirror',extrude(F.stadium([150,-26],[150,26],7.6,12),[],9.6,29,1.1));
put('front_base','front','bobbin',extrude(roundedRect(143,-41,157,41,3),drill(holes.primary),7.4,9.5,.24));
springs('1',holes.primary,9.5,TOP); screws('1',holes.primary,TOP+3,18.5);
put('rear_pickup','rear','bobbin',extrude(F.stadium(pickup.a,pickup.b,8.45,12),[],10,28.8,.78));
put('rear_base','rear','slotDark',extrude(F.rounded([[17,-18],[26,-35],[42,-34],[58,-5],[55,30],[44,37],[26,30]],4),drill(holes.secondary),7.8,9.9,.3));
put('rear_poles','rear','pole',join(Array.from({length:6},(_,i)=>post(30+2.8*i,-24+i*9.6,2.5,28.6,29.35))));
springs('2',holes.secondary,10,TOP); screws('2',holes.secondary,TOP+1.6,17);
const bridge=roundedRect(-29,-37,62,37,4);
const throughHoles=[...drill(holes.secondary),...drill(strings,1.5),...drill(holes.B),F.stadium(pickup.a,pickup.b,9.2)];
put('baseplate','bridge','mirror',join(extrude(bridge,throughHoles,TOP+.03,TOP+1.6,.26),
  ...[-37,35.5].map(y=>block([-26,y,TOP+1.6],[58,y+1.5,TOP+9],.55,.22)),
  block([-29,-35,TOP+1.6],[-27.5,35,TOP+9],.6,.28)));
const ys=F.STRING_HOLES.map(p=>p[1]),axis=F.SADDLE_Z-3.75;
put('barrels','bridge','brass',join(ys.map(y=>place(ring(1.25,3.7,-4.85,4.85,32,.34),[0,y,axis],frame([0,1,0])))));
put('set_screws','bridge','black',join(ys.map(y=>[
  ...[-3,3].map(d=>move(ring(.48,.92,TOP+1.6,axis+3.85,12,.09),[0,y+d,0])),
  place(cylinder(1,-29,-3.5,12),[0,y,axis],frame([1,0,0])),
  screw([-29,y,axis],4,2,frame([-1,0,0]))])));
put('tension','bridge','black',join(ys.map(y=>tube(Array.from({length:97},(_,k)=>[-26.7+k*.224,y+1.88*Math.cos(k*Math.PI/6),axis+1.88*Math.sin(k*Math.PI/6)]),.4,6))));
screws('A',holes.A,TOP+3,11); screws('B',holes.B,TOP+1.6,13);
const panelZ=TOP+3;
{
  const c = -88, slot = F.stadium([33, c], [47, c], 1.2, 5);
  put('control_plate', 'controls', 'mirror', extrude(F.stadium([58, c], [-72, c], 16, 14), [...drill([[66.5,c],[-81,c]]),slot, circle(-2, c, 4, 16), circle(-62, c, 4, 16)], panelZ + 0.02, panelZ + 1.4, 0.3));
  const tip = [30.5, c, panelZ + 20], root = [40, c, panelZ - 6];
  put('lever', 'controls', 'steel', tube([root, add(root, scale(sub(tip, root), 0.86))], 1, 4, { outline: [[1, 1.4], [-1, 1.4], [-1, -1.4], [1, -1.4]].map(([a, b]) => [a * 0.8, b]), up: [0, 1, 0] }));
  put('lever_tip', 'controls', 'bobbin', place(lathe([[0, -9], [3.4, -9], [4, -8.2], [4.4, 2], [4.4, 3.6], [3.6, 4.6], [0, 5]], 22), tip, frame(unit(sub(tip, root)))));
  const knob = [[0, 0], [9, 0], [9.4, 0.4], [9.4, 12.4], [9, 12.8], [8.4, 12.8], [8.4, 14], [7.6, 15.6], [4.6, 17.2], [0, 17.8]], ribs = (r) => (a) => r + 0.22 * Math.cos(a * 36);
  for (const [name, x] of [['volume', -2], ['tone', -62]]) {
    put(`knob_${name}`, 'controls', 'chrome', move(lathe(knob.slice(3), 40), [x, c, panelZ + 3.2]), { angle: 40 }); put(`knurl_${name}`, 'controls', 'knurl', move(lathe([[8, 0], [ribs(9), 0], [ribs(9.4), 0.5], [ribs(9.4), 12.3], [8, 12.4]], 144), [x, c, panelZ + 3.2]), { angle: 16 });
  }
  put('index_tone','controls','black',move(cylinder(1.15,panelZ+19.4,panelZ+20.9,16,.1),[-62,c+4.8,0]));
  put('pots', 'controls', 'phenolic', join([-2, -62].map((x) => move(cylinder(11.2, panelZ - 20, panelZ - 10, 30, 1), [x, c, 0])), block([20, c - 7, panelZ - 24], [52, c + 7, panelZ - 20], 1), block([24, c - 1.5, panelZ - 20], [51, c + 1.5, panelZ - 0.4])));
  put('pot_shafts', 'controls', 'steel', join([-2, -62].map((x) => move(cylinder(3.6, panelZ - 10, panelZ + 3.4, 16), [x, c, 0]))));
}
for(const node of list.filter(n=>n.group==='controls'))node.mesh.position=node.mesh.position.map((v,i)=>v+(i%3===0?92:0));
screws('C',holes.C,panelZ+1.4,7);
const jackAt=[-9,-81,0];
put('jack_barrel','jack','chrome',move(ring(3.35,4.85,4,31,32,.22),jackAt));
put('jack_shoulder','jack','bobbin',move(ring(4.9,8.7,6,TOP,28,.45),jackAt));
put('jack_nut','fixD','steel',move(lathe([[5.9,25.3],[7,25.3],[8,25.8],[8,28.7],[7,29.3],[5.9,29.3]],6),jackAt));
// ---- the strings: in at the back, up through the body, over the brass, along to the keys ----
export const stringPath = (k) => { // the string's own line, thinly sampled where it is straight
  const y = (x) => F.stringY(k, x), [px, py] = F.posts[k], up = [[-15, strings[k][1], BACK+6],[-15, strings[k][1], TOP],[-14.4,strings[k][1],TOP+5],[-9,strings[k][1],F.SADDLE_Z-3],[-5,strings[k][1]-.42,F.SADDLE_Z-.65],[-2.8,y(0)+1.6,F.SADDLE_Z-.08]];
  const speak = Array.from({ length: 29 }, (unused, i) => { const x = SCALE * i / 28; return [x, y(x), F.SADDLE_Z + (F.NUT_Z - F.SADDLE_Z) * i / 28]; }), over = [[SCALE + 6, y(SCALE) + (py - y(SCALE)) * 0.1, F.NUT_Z - 1.6]], a0 = Math.atan2(-3.2, 0), wind = Array.from({ length: 10 }, (unused, i) => { const a = a0 + Math.PI * 2 * i / 7, z = F.HEAD_FACE + 9.4 - 0.4 * i; return [px + 3 * Math.cos(a), py + 3 * Math.sin(a), z]; });
  return [...up, ...speak, ...over, ...wind];
};
for (let k = 0; k < 6; k++) put(`string_${k + 1}`, 'strings', 'string', tube(stringPath(k), F.STRING_R[k], 6, { caps: false }), { raw: true });
// Side protection, open to the body. The bosses meet the underside of the guard.
const ends=[[[-25,-77],[-20,-97],[0,-106],[0,-102],[-17,-94],[-21,-77]],
            [[159,-106],[161,-106],[172,-94],[172,-67],[168,-67],[168,-93],[159,-102]]];
const vents=[20,50,80,110,140].flatMap(x=>[-5,7].map(z=>circle(x,z,2,12)));
put('protection','shield','gray',join(
  extrude([[-25,-77],[-20,-97],[0,-106],[161,-106],[172,-94],[172,-67],[-20,-67]],[],BACK,BACK+3,.8),
  ends.map(p=>extrude(p,[],BACK+3,TOP-.03,.55)),
  place(extrude([[0,BACK+3],[159,BACK+3],[159,TOP-.03],[0,TOP-.03]],vents,102,106,.32),
    [0,0,0],[[1,0,0],[0,0,1],[0,-1,0]]),
  holes.E.map(([x,y])=>move(ring(1.6,3.05,BACK+3,TOP-.03,20,.35),[x,y,0]))));
screws('E',holes.E,TOP+3,12);
// Visible harnesses, routed along the two open slots behind the guard.
for(const [id,shade,path] of [
  ['front','yellow',[[142,5,8],[137,4,7],[128,1,6],[61,-64,6],[62,-73,3],[70,-75,-2],[82,-77,-7],[93,-78,-7],[104,-78,-7]]],
  ['rear','yellow',[[40,-32,8],[36,-40,6],[36,-62,6],[36,-73,4],[41,-79,.5],[52,-84,-5],[63,-85,-6],[74,-85,-6]]],
  ['jack','white',[[-.6,-81,7],[3,-83,4],[10,-85,-3],[14,-86,-6]]]
]){
  for(const d of [0,2.7])put(id+'_lead_'+(d?'return':'hot'),'wires',d?'bobbin':shade,tube(through([...path.slice(0,-1),[path.at(-1)[0]-6.3,...path.at(-1).slice(1)]].map(([x,y,z])=>[x,y,z+d ]),6),1.15,10));
  const [x,y,z]=path.at(-1);
  const end={front:[122,-88,1.25],rear:[91,-88,5.35],jack:[30,-88,5.35]}[id];
  for(const d of [0,2.7])put(id+'_tail_'+(d?'return':'hot'),'tails',d?'bobbin':'white',
    tube(through([[x+5.9,y,z+d],[x+10,y,z+d],[end[0]+d-1.35,end[1],z+d+2],[end[0]+d-1.35,end[1],end[2]]],4),1.08,10));
  put(id+'_socket','sockets','graphite',join(block([x,y-2.7,z-2.1],[x+6,y+2.7,z+4.9],.6,.27),
    block([x+.5,y-3.4,z+.2],[x+4.9,y-2.65,z+2.4],.2,.13)));
  put(id+'_plug','plugs','bone',join(block([x-6,y-2.4,z-2],[x-.06,y+2.4,z+4.6],.6,.23),
    ...[1,2.5,4].map(t=>block([x-t-.5,y-2.8,z-1.86],[x-t,y-2.3,z+4.46],.12,.08))));
}
// Tour-only props, omitted from the finished guitar.
import {props} from './props.mjs';
hide(()=>{
  props(put);
  const blank=roundedRect(-45,-119,190,78,2);
  put('stock','stock','clear',extrude(blank,[inset(guard,-.55)],TOP+.05,TOP+3,.22));
  put('stock_edge','stock','edge',extrude(inset(blank,-.06),[inset(blank,.54)],TOP+.03,TOP+3.03,.06));
});
export const parts=()=>list;
