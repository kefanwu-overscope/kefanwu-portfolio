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

// Rounded palm, narrowing into a constant-section circular jaw. Flip the
// profile across its joint for the second finger, preserving the face winding.
export function finger(add,bolt,side,catcher){
  const g=(catcher?'cup':'jaw')+side,pitch=catcher?18:17,x=catcher?71:67;
  const inner=catcher?42.9:31.4,outer=catcher?53:41.35;
  const low=catcher?-6.85:-1.15,high=catcher?10.25:14;
  const a=rad(catcher?157:153),b=rad(catcher?36:17);
  const on=(r,t)=>[x+r*Math.cos(t),r*Math.sin(t)-pitch];
  const addPlate=(s,shape,lo,hi,bevel=0)=>{
    const data=new T.ExtrudeGeometry(shape,{depth:hi-lo-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,
      bevelSize:bevel,bevelSegments:2,curveSegments:16}).translate(0,0,lo+bevel);
    if(side<0)data.rotateX(Math.PI).translate(0,0,hi+lo);
    add(g,s,data);
  };
  const ring=(r1,r2,lo,hi,start,end,slot)=>{
    const h=new T.Shape();
    h.moveTo(...on(r1,start));
    h.absarc(x,-pitch,r1,start,end,true);
    h.lineTo(...on(r2,end));h.absarc(x,-pitch,r2,end,start,false);
    h.closePath();addPlate(slot,h,lo,hi);
  };
  const h=new T.Shape(),root=catcher?10.6:12.55;
  h.moveTo(0,-root);
  const [ix,iy]=on(inner,a),[ox,oy]=on(outer,a);
  h.bezierCurveTo(ix*.8,-root,ix-6,iy-9,ix,iy);
  h.absarc(x,-pitch,inner,a,b,true);
  const mid=(outer+inner)/2;
  h.absarc(...on(mid,b),(outer-inner)/2,b-Math.PI,b,false);
  h.absarc(x,-pitch,outer,b,a,false);
  h.bezierCurveTo(ox-5,oy-8,ox-10,root,0,root);
  h.absarc(0,0,root,Math.PI/2,Math.PI*1.5,false);
  const hub=new T.Path();hub.absarc(0,0,3.9,0,tau,true);h.holes.push(hub);
  addPlate('white',h,low,high,.52);
  ring(catcher?41.52:30.04,inner+.06,low+.25,high-.25,a,b,'tape');
  for(const angle of (catcher?[133,70]:[131,65,26])){
    const width=rad(catcher?3.6:4.2),t=rad(angle);
    ring(inner-.26,outer+.78,low-.24,high+.24,t+width,t-width,'tape');
  }
  const gear=new T.Shape(gearProfile(pitch,side).map(p=>new T.Vector2(...p)));
  const shaft=new T.Path();shaft.absarc(0,0,4,0,tau,true);gear.holes.push(shaft);
  addPlate(catcher?'white':'dark',gear,catcher?-10.65:-9,low);
  // Bearing and paired socket heads, on the broad face of the printed root.
  add(g,'steel',new T.CylinderGeometry(3.7,3.7,high+10,24).rotateX(Math.PI/2).translate(0,0,(high-10)/2));
  for(const d of [-1,1])bolt(g,[d*6.8,0,high],undefined,2.12);
}
