import * as T from '../../vendor/three/0.185.0/build/three.module.js';
const tau=2*Math.PI;
const rad=a=>a*tau/360;

// Equal counter-rotating gears. One tooth faces the other wheel's space at
// zero opening. Both generated profiles keep a small flank clearance.
export function gearProfile(pitch,side) {
  const teeth=32, points=[], tooth=tau/teeth;
  const base=pitch*Math.cos(rad(20)),tip=pitch+1.01,root=pitch-1.34;
  const involute=r=>{const a=Math.acos(base/r);return Math.tan(a)-a};
  const flank=r=>tooth*.212+involute(pitch)-involute(Math.max(base,r));
  for(let i=0;i<teeth;i++){
    const mid=(i+(side>0?.5:0))*tooth;
    for(const sign of [-1,1]){
      const radii=[root,base,pitch,tip];
      for(const r of sign>0?radii.reverse():radii){
        const a=mid+sign*flank(r);
        points.push([r*Math.cos(a),r*Math.sin(a)]);
      }
    }
  }
  return points;
}

// One printed finger: a rounded root with two screws, a waist, then half of the ring. The second finger is the first
// turned over about its own axis, so the faces keep their winding. Red tape lines the grip and wraps it at intervals.
export function finger(add,bolt,side,{pitch,x,inner=33.2,outer=47.5,low=-9,high=10}){
  const g='jaw'+side,a=rad(150),b=rad(14),root=15;
  const on=(r,t)=>[x+r*Math.cos(t),r*Math.sin(t)-pitch];
  const addPlate=(s,shape,lo,hi,bevel=0)=>{
    const data=new T.ExtrudeGeometry(shape,{depth:hi-lo-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,
      bevelSize:bevel,bevelSegments:2,curveSegments:18}).translate(0,0,lo+bevel);
    if(side<0)data.rotateX(Math.PI).translate(0,0,hi+lo);
    add(g,s,data);
  };
  const arc=(r1,r2,lo,hi,start,end,slot)=>{
    const h=new T.Shape();
    h.moveTo(...on(r1,start));h.absarc(x,-pitch,r1,start,end,true);
    h.lineTo(...on(r2,end));h.absarc(x,-pitch,r2,end,start,false);h.closePath();addPlate(slot,h,lo,hi);
  };
  const h=new T.Shape(),[ix,iy]=on(inner,a),[ox,oy]=on(outer,a);
  h.moveTo(0,-root);
  h.bezierCurveTo(ix*.55,-root,ix-9,iy-9,ix,iy);
  h.absarc(x,-pitch,inner,a,b,true);
  h.absarc(...on((outer+inner)/2,b),(outer-inner)/2,b-Math.PI,b,false);
  h.absarc(x,-pitch,outer,b,a,false);
  h.bezierCurveTo(ox-6,oy-7,ox-12,root,0,root);
  h.absarc(0,0,root,Math.PI/2,Math.PI*1.5,false);
  addPlate('white',h,low,high,.9);
  arc(inner-1.2,inner+.05,low+.3,high-.3,a,b,'tape');
  for(const angle of [140,108,76,44,20]){
    const w=rad(4.4),t=rad(angle);
    arc(inner-1.6,outer+1.5,low-.5,high+.5,t+w,t-w,'tape');
  }
  const gear=new T.Shape(gearProfile(pitch,side).map(p=>new T.Vector2(...p))),shaft=new T.Path();
  shaft.absarc(0,0,4,0,tau,true);gear.holes.push(shaft);
  addPlate('dark',gear,-17,low);
  add(g,'steel',new T.CylinderGeometry(4,4,high+22,20).rotateX(Math.PI/2).translate(0,0,(high-26)/2));
  for(const d of [-1,1])bolt(g,[d*7.4,d*side*2,high],undefined,3);
}
