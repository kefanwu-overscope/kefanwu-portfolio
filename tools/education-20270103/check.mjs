// Inspect the packed geometry, not the builder's unquantized vertices.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pairsOf, readPackage, watcher } from '../brake-front-20261223/check.mjs';
import { CENTRE, UNITS_PER_MM } from '../brake-front-20261223/parts.mjs';
import { buildTimeline, channelAt } from '../../project-model-tour-20261221.js';
import { partsAt } from '../home-models-20261224/projects/education/card.mjs';
import { UNIT } from '../../telecaster-frame-20261229.js';
import { TOUR } from '../../project-model-tour-education-20270103.js';
import {RIG,rest} from '../../education-rig-20270103.js';
const root = new URL('../../', import.meta.url), folder = 'assets/studio-motion/education-20270103/', file = /education-20270103\/(manifest\.\w+\.json)/.exec(readFileSync(new URL('project-case-3d.js',root),'utf8'))[1];
const { manifest, parts } = readPackage(fileURLToPath(new URL(folder + file, root))), at = process.argv.indexOf('--fps'), fps = at > 0 ? Number(process.argv[at + 1]) : 15, state = RIG.prepare(manifest), nodes = new Map(manifest.nodes.map((n) => [n.name, n]));
// The reader gives the brake's millimetres about the brake's middle: back to this package's own (every part here is stored in its place in the finished guitar).
for (const part of parts) { const { position, quaternion } = nodes.get(part.name).transform; if ([...position, ...quaternion.slice(0, 3)].some((v) => Math.abs(v) > 1e-9)) throw new Error(`${part.name}: stored out of its place`); part.position = part.position.map((v, i) => (v * UNITS_PER_MM + CENTRE[i % 3]) / UNIT); }

// Permit terminal contacts only. A string may touch its nut, barrel and post.
const terminal = (a,b) => {
  if (a.group==='strings') return ['nut','barrels','posts'].includes(b.name);
  const [id,kind]=a.name.split('_');
  if (kind==='tail') return b.name==='pots'||b.name===id+'_socket';
  if (kind==='lead') return b.name===id+'_plug'||b.name===({front:'front_base',rear:'rear_base',jack:'jack_shoulder'})[id];
  return false;
};
const bodies = parts.filter(p=>!/^(bag|beam|nozzle|rail|fill)/.test(p.group));
const pairs = pairsOf(bodies,(a,b)=>(a.group!==b.group||/^(fix|spring)/.test(a.group))&&!terminal(a,b)&&!terminal(b,a));
const position=(item,c,low=0)=>{
  const w=RIG.transform(state,{channels:c},item);
  return !w.visible?null:{p:w.position.map((x,k)=>x/UNIT-(k===2&&item.group==='guard'?low:0)),q:w.quaternion};
};
const ref=watcher(bodies);
ref.look(bodies.map(b=>position(b,rest)),'rest',pairs);
const scan=watcher(bodies);
const timeline=buildTimeline(TOUR);
const sampled=new Set();
function check(pose,label){
  const key=JSON.stringify(pose);
  if(sampled.has(key))return;
  sampled.add(key);
  // Disjoint boxes in world space cannot intersect. Cull them before
  // asking the triangle watcher to compare relative transformations.
  const bounds=pose.map((p,i)=>{
    if(!p||p.q[0]||p.q[1]||p.q[2])return null;
    const [x,y,z]=p.p,[l,b,d,r,t,u]=limits[i];
    return [x+l,y+b,z+d,x+r,y+t,z+u];
  });
  scan.look(pose,label,pairs.filter(([i,j])=>{
    const a=bounds[i],b=bounds[j];
    if(!a||!b)return true;
    return a[3]>=b[0]&&a[4]>=b[1]&&a[5]>=b[2]&&b[3]>=a[0]&&b[4]>=a[1]&&b[5]>=a[2];
  }));
}
const limits=bodies.map(({position:p})=>{
  const m=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  p.forEach((v,i)=>{const k=i%3;m[k]=Math.min(v,m[k]);m[k+3]=Math.max(v,m[k+3])});
  return m;
});
for(let i=0;i<=Math.ceil(timeline.duration*fps);i++){
  const t=Math.min(i/fps,timeline.duration);
  const c=Object.fromEntries(RIG.channels.map(k=>[k,channelAt(timeline,t,k)]));
  // The printer head follows the top of a growing print, tested separately.
  if(c.nozzle>0){
    const tip=position(parts.find(p=>p.name==='print_tip'),c).p[2];
    if(tip<22.225*(2*c.print-1)+.24)throw Error('Print head under the current layer at '+t);
  }

  if(c.print>.12&&c.print<.51&&c.nozzle>0&&position(parts.find(p=>p.name==='print_tip'),c).p[2] < 22.225*(2*c.print-1)+.76)throw Error('Nozzle touches the web');
  const pose=bodies.map(b=>position(b,c));
  check(pose,t.toFixed(3)+'s');
}
if(process.argv.includes('--card'))for(let i=0;i<=150;i++){
  const at=partsAt(i/150);
  check(bodies.map(b=>{
    if(['plugs','sockets','wires','tails','strings'].includes(b.group))return null;
    const p=position(b,rest);
    if(p)p.p[2]+=at(b.group)[2];
    return p;
  }),'card '+i);
}
console.log('poses checked at',fps,'Hz;',scan.looks(),'relative poses. Contacts at rest:',Object.keys(ref.found));
const bad=Object.entries(scan.found).filter(([name])=>!ref.found[name]);
console.log('additional crossings',bad);
const control=watcher(bodies);
control.look(bodies.map(b=>position(b,rest,3)),'guard too low',pairs);
if(!Object.keys(control.found).some(k=>!ref.found[k])||bad.length||Object.keys(ref.found).length)process.exitCode=1;
