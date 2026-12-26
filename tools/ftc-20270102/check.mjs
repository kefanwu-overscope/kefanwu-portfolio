import { watcher,pairsOf } from '../brake-front-20261223/check.mjs';
import { parts } from './package.mjs';
import {hand} from '../home-models-20261224/projects/ftc/card.mjs';
import { TOUR } from '../../project-model-tour-ftc-20270102.js';
import { buildTimeline,channelAt } from '../../project-model-tour-20261221.js';
import { RIG, U, RESTING, joints } from '../../project-model-tour-ftc-rig-20270102.js';
const raw=parts(),state=RIG.prepare({nodes:raw}),bodies=raw.map(p=>({...p,position:Float64Array.from(p.position)}));
// Touching is a hit in the triangle test. Exclude the sliding bearings, pins,
// axles and cord/anchor seats explicitly; retain checks against all other groups.
const seated = new Set([
 'track:rail1','rail1:rail2','rail2:arm','track:kneeA','rail2:kneeB','kneeA:kneeB',
 'arm:claw','claw:jaw-1','claw:jaw1','mast:slide1','slide1:slide2','slide2:bucket',
 'mast:winch','rail1:track','rail1:frame','track:frame','kneeA:frame','belts:wheelFL','belts:wheelFR','belts:wheelRL','belts:wheelRR',
 'frame:wheelFL','frame:wheelFR','frame:wheelRL','frame:wheelRR'
].map(x=>x.split(':').sort().join(':')));
const pairs=pairsOf(bodies,(a,b)=>a.group!==b.group && ![a,b].some(x=>x.group.startsWith('rope')) &&
  [a,b].some(x=>/^(guard|arm|jaw|claw|cone|bucket|slide|rail|knee|winch|wheel)/.test(x.group)) &&
  !seated.has([a.group,b.group].sort().join(':')));
// Exact separating-axis rejection on the transformed local bounds before
// building the more expensive per-pair motion keys of the triangle watcher.
const bounds=bodies.map(({position:p})=>{
 const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
 for(let i=0;i<p.length;i++){const k=i%3;lo[k]=Math.min(lo[k],p[i]);hi[k]=Math.max(hi[k],p[i]);}
 const half=lo.map((x,i)=>(hi[i]-x)/2+.0001);
 return {c:lo.map((x,i)=>(hi[i]+x)/2),half};
});
const count=Number(process.argv[2])||90;
// An optional third argument, such as 2/6, takes every sixth pose from the second on, so several processes share the work.
const [share,shares]=(process.argv[3]||'1/1').split('/').map(Number);let turn=0;
const w=watcher(bodies);
function scan(input,label,handPose){
 if(turn++%shares!==share-1)return;
 const pose=RIG.pose(state,{channels:{...RESTING,field:1,...input}});
 if(handPose){pose.m=handPose;pose.j=joints(handPose);}
 const places=bodies.map((part,i)=>{
   const tr=RIG.transform(state,pose,part);if(!tr.visible)return null;
   const p=tr.position.map(n=>n/U),q=tr.quaternion;
   const [x,y,z,w]=q,{c,half}=bounds[i];
   const rows=[[1-2*y*y-2*z*z,2*(x*y-z*w),2*(x*z+y*w)],
     [2*(x*y+z*w),1-2*x*x-2*z*z,2*(y*z-x*w)],
     [2*(x*z-y*w),2*(y*z+x*w),1-2*y*y-2*x*x]];
   const mid=rows.map((r,k)=>p[k]+r[0]*c[0]+r[1]*c[1]+r[2]*c[2]);
   const h=rows.map(r=>Math.abs(r[0])*half[0]+Math.abs(r[1])*half[1]+Math.abs(r[2])*half[2]);
   return {p,q,mid,h};
 });
 w.look(places,label,pairs.filter(([i,j])=>{
    const a=places[i],b=places[j];
    if(!a||!b)return false;
    for(let k=0;k<3;k++)if(Math.abs(a.mid[k]-b.mid[k])>a.h[k]+b.h[k])return false;
    return true;
 }));
}
for(let i=0;i<=count;i++){
 scan({phase:i/count},'single:'+i);
 scan({phase:i/count,stack:1},'stack:'+i);
}
for(let i=0;i<=count*6;i++)scan({sequence:1,reel:24.645*i/(count*6)},'sequence:'+i);
for(let i=0;i<=32;i++)scan({field:0,panels:1,spin:i*Math.PI/128},'drive:'+i);
for(let i=0;i<=count;i++)scan({field:0},'card:'+i,hand(i/count));
const timeline=buildTimeline(TOUR);
for(const b of timeline.beats.slice(8))for(let i=0;i<=30;i++){
 const t=b.start+b.duration*i/30;
 scan(Object.fromEntries(RIG.channels.map(k=>[k,channelAt(timeline,t,k)])),b.id+':'+i);
}
console.log(w.looks(),'distinct overlapping-box poses tested by triangle watcher');
for(const [key,val] of Object.entries(w.found)) console.log(key,val.first,val.places);
if(Object.keys(w.found).length)process.exitCode=1;
