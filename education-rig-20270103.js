// Shared positions: source millimeters, absolute time, no integration or random state.
import { U, TOP, guard, pass, along, positions, bags, bagAt, inBag } from './education-frame-20270103.js';
import { SCALE } from './telecaster-frame-20261229.js';
export const clamp = v => Math.min(1,Math.max(0,v));
export const smooth = x => { const v=clamp(x); return v*v*(3-2*v); };
export const spot = xyz => xyz.map(v=>v*U);
const gone = { visible:false, position:[0,0,0], quaternion:[0,0,0,1] };
const show = (p,opacity=1,q=gone.quaternion,scale) => opacity<=0 ? gone : {position:spot(p),visible:true,opacity,quaternion:q,scale};
function turn(point,a,z,alpha){
  const [x,y]=point, s=Math.sin(a), c=Math.cos(a);
  return show([x-x*c+y*s,y-y*c-x*s,z],alpha,[0,0,Math.sin(a/2),Math.cos(a/2)]);
}
export const rest = {
  body:1,copper:1,neck:1,guard:1,front:1,bridge:1,rear:1,controls:1,jack:1,shield:1,
  fix1:1,fix2:1,fixA:1,fixB:1,fixC:1,fixD:1,fixE:1,
  liftA:0,liftB:0,liftC:0,liftD:0,liftE:0,liftN:0,lift1:0,lift2:0,foil:0,
  ...Object.fromEntries(bags.map(id=>["packet"+id,1])),bags:0,lay:7,plug:0,frontWire:1,rearWire:1,wires:1,strung:1,swing:0,tone:0,print:1,nozzle:0,bed:0,deck:0,laser:0,cut:0,stock:0,withdraw:0
};
const rise = {guard:'A',front:'A',bridge:'B',rear:'B',controls:'C',jack:'D',shield:'E',neck:'N'};
const lift = (c,id) => ({A:94,B:98,C:115,D:-64,E:-110,N:104})[id]*c['lift'+id];
const screws = {1:positions.primary,2:positions.secondary,...positions};
const trays={
  1:[204,9,145],2:[-60,12,144],A:[105,27,108],B:[-17,24,76],
  C:[68,-53,81],D:[-37,-55,63],E:[87,-42,78]
};
// How far bag i of the set still hangs over its place: they are laid down one after another.
export const over=(i,c)=>54*(1-smooth(c.lay-i));
export function pouch(i,c){
  if(c.bags>.5){const [x,y,z]=bagAt(i);return [x,y,z+over(i,c)];}
  const id=bags[i],f=c['packet'+id];
  return f>0&&f<.24 ? trays[id] : null;
}
const lengths={1:18.5,2:17,A:11,B:13,C:7,D:0,E:12};
function fastener(id,k,spring,c){
  const inSet=c.bags>.5, f=inSet?0:c['packet'+id];
  if(!inSet&&f===0)return gone;
  const [x,y]=screws[id][k];
  const z0=spring?16:id==='D'?27.3:TOP+({1:3,2:1.6,A:3,B:1.6,C:4.4,E:3})[id]+.025;
  const fix=clamp(c['fix'+id]);
  const h=id==='B'?34*(1-clamp(fix*1.8))+6*(1-smooth((fix-.58-.055*k)/.22)):36*(1-fix);
  const z=(id==='1'?lift(c,'A'):id==='2'?lift(c,'B'):0)+(spring?-c['lift'+id]*15:h);
  const angle=spring?0:id==='B'?Math.min(9,h*1.5):(1-fix)*10;
  if(!inSet&&f>=.99999)return turn([x,y],angle,z,1);
  const base=inSet?pouch(bags.indexOf(id),c):trays[id];
  const u=smooth((f-.24)/.68);
  const [dx,dy,dz]=inBag(id,k,spring);
  // Turn a horizontal screw upright about its middle before going down
  // through the hole. The two sets of coils enter the gap from the side.
  const tilt=id==='D'?0:(1-u)*Math.PI/2;
  const yaw=(1-u)*(.14*Math.sin(7*k+id.charCodeAt(0)))+angle*smooth((u-.78)/.22);
  const sa=Math.sin(tilt),ca=Math.cos(tilt),sn=Math.sin(yaw),cs=Math.cos(yaw);
  const half=spring?0:lengths[id]/2;
  const rx=x*cs-sn*(y*ca-z0*sa),ry=x*sn+cs*(y*ca-z0*sa),rz=y*sa+z0*ca;
  const p=spring?smooth((f-.24)/.32):u;
  const v=spring?smooth((f-.51)/.37):u;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const axis=spring?smooth((f-.52)/.42):u;
  const pos=[
    lerp(base[0]+dx,x,axis)-rx+sn*sa*half,
    lerp(base[1]+dy,y,v)-ry-cs*sa*half,
    lerp(base[2]+dz,z0+z,p)-rz+ca*half*(1-p)+
      (inSet?0:spring?0:18*Math.sin(u*Math.PI))
  ];
  const a=tilt/2,b=yaw/2;
  return show(pos,1,[Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.sin(b)*Math.cos(a),Math.cos(a)*Math.cos(b)]);
}
export function place(name,group,c){
  if(group.startsWith('bag')){
    const home=pouch(+group[3],c);
    return home?show(home):gone;
  }
  if(group==='stock'||group==='bed'||group==='honey')return c[group==='honey'?'deck':group]>.5?show([0,0,-100*c.withdraw]):gone;
  if(group==='fill')return c.body>.5&&c.print>.12&&c.print<.51?show([0,0,TOP*(2*c.print-1)+.12]):gone;
  if(group==='nozzle'||group==='rail'){
    if(!c.nozzle)return gone;
    const [x,y]=along(pass,2*c.print%1);
    return show([group==='rail'?85:x,y,TOP*(2*c.print-1)+.92+85*(1-c.nozzle)]);
  }
  if(group==='laser'||group==='beam'){
    if(!c.laser)return gone;
    const [x,y]=along(guard,c.cut);
    return show([x,y,TOP+3+(1-c.laser)*63],group==='beam'?Number(c.cut>0&&c.cut<1):1);
  }
  if(group==='strings')return show([0,0,0],smooth(6*c.strung-(Number(name.slice(-1))-1)));
  if(group==='wires'||group==='plugs')return show([0,0,0],+( (name.startsWith('front')?c.frontWire:name.startsWith('rear')?c.rearWire:c.wires)>.5));
  if(group==='sockets'||group==='tails')return show([8*c.plug,0,0],+(c.wires>.5));
  if(group==='copper'){
    const index=+name.split('_')[1],p=smooth((1-c.foil)*11-index);
    return p>0&&c.copper>.5?show([0,0,(1-p)*32]):gone;
  }
  if(group==='body')return show([0,0,0],+(c.body>.5));
  if(group.startsWith('fix')||group.startsWith('spring')){
    return fastener(group.at(-1),+name.split('_').at(-1)||0,group.startsWith('spring'),c);
  }
  const z=lift(c,rise[group])-(group==='front'?42*c.lift1:group==='rear'?42*c.lift2:0);
  if(name.endsWith('_tone'))return turn([30,-88],-c.tone*2.9,z,+(c.controls>.5));
  return show([0,0,z],+(c[group]>.5));
}
const stringShape = {
  changed:({channels:c})=>c.swing,
  write({channels:c},pos,rest,normal){
    if(!c.swing)return false;
    pos.set(rest.position);normal.set(rest.normal);
    for(let i=0;i<pos.length;i+=3){
      const x=pos[i]/U;
      if(x>0&&x<SCALE)pos[i+1]+=U*3.7*c.swing*Math.sin(Math.PI*x/SCALE);
    }
    return 'normals';
  }
};
const grow={
  changed:({channels:c})=>c.print,
  write({channels:c},pos,rest,normal){
    if(c.print===1)return false;
    pos.set(rest.position);normal.set(rest.normal);
    const level=U*TOP*(2*c.print-1);
    for(let i=2;i<pos.length;i+=3)if(pos[i]>level)pos[i]=level+(pos[i]-TOP*U)*.002;
    return 'normals';
  }
};
export const RIG = {
  placed:true, deferParts:true, warmHidden:true, precompile:true, fades:true, channels:Object.keys(rest),
  prepare(manifest){
    if(manifest.project!=='education')throw Error('Unexpected kit');
    return new Map(manifest.nodes.map(n=>[n.name,n.group]));
  },
  pose(state,{channels={}}={}){
    const c={...rest,...channels};return {channels:c,key:Object.values(c).join()};
  },
  transform(state,pose,part){return place(part.name,state.get(part.name)||part.group,pose.channels)},
  carry(state,pose,group,point,name){
    const transform=place(name||'',group,pose.channels);
    return point.map((v,i)=>v+transform.position[i]);
  },
  reshape:{string_3:stringShape,body:grow},points:{},procedural:[]
};
