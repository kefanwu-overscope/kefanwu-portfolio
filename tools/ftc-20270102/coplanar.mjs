// Search the whole robot for two faces of different parts that lie in one plane, look the same way and cover each other:
// the depth buffer cannot order them, so they flicker. Same finish on both sides cannot be seen and is only counted.
//   node tools/ftc-20270102/coplanar.mjs [least gap, mm = .08] [least shared area, mm2 = 4: less is a sliver under a fifth of a millimetre wide]
// Every add() call is one body. Poses: a cycle in steps of a twentieth and the joints' stations. The materials are single-sided, so faces that
// look opposite ways never meet in the depth buffer. Exit 1 when one is found.
import {pathToFileURL} from 'node:url';
import {robot} from './parts.mjs';
import {RIG,RESTING,U,units} from '../../project-model-tour-ftc-rig-20270102.js';

const clip=(poly,a,b)=>{ // keep what lies left of a -> b
  const out=[],side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],s=side(p),t=side(q);
    if(s>=0)out.push(p);
    if(s*t<0){const u=s/(s-t);out.push([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u]);}
  }
  return out;
};
const area=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-a[1]*b[0];}return s/2;};

export function bodies(){
  const list=[];
  robot((group,slot,geom)=>{
    const g=geom.attributes.position.array,index=geom.index?geom.index.array:Array.from({length:g.length/3},(_,i)=>i);
    list.push({group,slot,id:list.length,position:g,index});
  });
  return list;
}
export function coplanar(list,{gap=.08,least=4,phases=[...Array(21).keys()].map(i=>i/20).concat(.213,.442,.531,.69,.806)}={}){
  const state=RIG.prepare({nodes:[]}),found=new Map();let same=0;
  for(const phase of phases){
    const pose=RIG.pose(state,{channels:{...RESTING,field:1,phase}}),planes=new Map();
    for(const body of list){
      if(!units[body.group]&&!/^(pole|cone0)/.test(body.group))continue;
      const tr=RIG.transform(state,pose,{name:'',group:body.group});if(!tr.visible)continue;
      const [x,y,z,w]=tr.quaternion,o=tr.position.map(n=>n/U),k=tr.scale||[1,1,1];
      const m=[[1-2*y*y-2*z*z,2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*x*x-2*z*z,2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*y*y-2*x*x]];
      const at=i=>{const p=[0,1,2].map(c=>body.position[3*i+c]*k[c]);return m.map((r,c)=>r[0]*p[0]+r[1]*p[1]+r[2]*p[2]+o[c]);};
      for(let i=0;i<body.index.length;i+=3){
        const [a,b,c]=[0,1,2].map(n=>at(body.index[i+n]));
        const u=b.map((n,j)=>n-a[j]),v=c.map((n,j)=>n-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
        if(l/2<.2)continue;
        n.forEach((_,j)=>n[j]/=l);
        const d=n[0]*a[0]+n[1]*a[1]+n[2]*a[2],key=n.map(t=>Math.round(t*250)).join();
        if(!planes.has(key))planes.set(key,[]);
        planes.get(key).push({body,n,d,p:[a,b,c]});
      }
    }
    for(const faces of planes.values()){
      faces.sort((a,b)=>a.d-b.d);
      const n=faces[0].n,e=Math.abs(n[0])<.6?[1,0,0]:[0,1,0];
      const s=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]],sl=Math.hypot(...s);s.forEach((_,j)=>s[j]/=sl);
      const t=[n[1]*s[2]-n[2]*s[1],n[2]*s[0]-n[0]*s[2],n[0]*s[1]-n[1]*s[0]];
      for(const f of faces){f.q=f.p.map(p=>[p[0]*s[0]+p[1]*s[1]+p[2]*s[2],p[0]*t[0]+p[1]*t[1]+p[2]*t[2]]);if(area(f.q)<0)f.q.reverse();
        f.lo=[0,1].map(j=>Math.min(...f.q.map(p=>p[j])));f.hi=[0,1].map(j=>Math.max(...f.q.map(p=>p[j])));}
      for(let i=0;i<faces.length;i++)for(let j=i+1;j<faces.length&&faces[j].d-faces[i].d<gap;j++){
        const a=faces[i],b=faces[j];
        if(a.body===b.body||a.lo[0]>=b.hi[0]||b.lo[0]>=a.hi[0]||a.lo[1]>=b.hi[1]||b.lo[1]>=a.hi[1])continue;
        let poly=a.q;for(let e=0;e<3&&poly.length;e++)poly=clip(poly,b.q[e],b.q[(e+1)%3]);
        const both=poly.length>2?area(poly):0;if(both<.02)continue;
        if(a.body.slot===b.body.slot){same+=both;continue;}
        const key=[a.body.id,b.body.id].sort((p,q)=>p-q).join(':')+'|'+n.map(t=>t.toFixed(2));
        const e0=found.get(key)||{a:a.body,b:b.body,n,phase,area:0,gap:b.d-a.d,at:a.p[0]};
        if(e0.phase===phase)e0.area+=both;found.set(key,e0);
      }
    }
  }
  return {hits:[...found.values()].filter(h=>h.area>=least).sort((a,b)=>b.area-a.area),same};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const {hits,same}=coplanar(bodies(),{gap:Number(process.argv[2])||.08,least:Number(process.argv[3])||4});
  for(const h of hits)console.log(`${h.a.group}_${h.a.slot}#${h.a.id} ${h.b.group}_${h.b.slot}#${h.b.id}  ${h.area.toFixed(1)} mm2  gap ${h.gap.toFixed(3)}  n ${h.n.map(n=>n.toFixed(2))}  at ${h.at.map(n=>n.toFixed(0))}  phase ${h.phase}`);
  console.log(hits.length,'pairs of different finish;',same.toFixed(0),'mm2 of equal finish, all poses');
  if(hits.length)process.exitCode=1;
}
