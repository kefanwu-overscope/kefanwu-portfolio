// The drive base: channel frame, motor bank, belts, mecanum wheels and the red side panels.
import * as T from '../../vendor/three/0.185.0/build/three.module.js';
import {kit,X,Y,Z,tau,v} from './kit.mjs';
import {wheelX,wheelY} from '../../project-model-tour-ftc-rig-20270102.js';

export function drive(add){
  const {put,box,cyl,bolt,rounded,face,channel,strip}=kit(add);
  const axis=48,web=135;
  function ring(g,s,ro,ri,l,c,n=28){
    const o=new T.Shape();o.absarc(0,0,ro,0,tau,false);const h=new T.Path();h.absarc(0,0,ri,0,tau,true);o.holes.push(h);
    put(g,s,new T.ExtrudeGeometry(o,{depth:l,bevelEnabled:false,curveSegments:n/2}).translate(0,0,-l/2).rotateX(Math.PI/2),c);
  }
  // Two low side channels, web outward, and two deep cross channels with the motor bank between them.
  for(const side of [-1,1]){
    channel('frame',[43,side*(web-6),59],X,[0,side,0],456,{leg:12,bare:'lr'});
    for(const x of wheelX){
      ring('frame','steel',11,5,4,[x,side*(web+1.6),axis]);
      cyl('belts','steel',[x,side*(web+7),axis],4,34,Y,6);
      for(const d of [-12,12])bolt('frame',[x+d,side*web,axis+12],[0,side,0],2.6);
    }
    // Brackets between the wheels reach around the folding links and carry the slide from outside.
    for(const x of [-20,90]){
      box('frame','alloy',[x,side*156,77],26,44,2.4);
      face('frame',[x,side*176.8,105],Z,X,58,26);
      for(const z of [88,122])bolt('frame',[x,side*178,z],[0,side,0],2.6);
    }
  }
  for(const [x,n] of [[247,1],[76,1],[-161,-1]]){
    channel('frame',[x,0,59],Y,[n,0,0],244,{bare:n<0?'wlr':''});
    for(const side of [-1,1])for(const z of [47,71])bolt('frame',[x+n*24,side*112,z],[n,0,0],2.6);
  }
  // The front channel is wrapped in red tape between the brackets.
  box('frame','tape',[247.4,0,83.4],49.5,150,.7);box('frame','tape',[271.7,0,70],.7,150,27);

  // Four gearmotors side by side in alternating directions, a fifth for the slides at the rear corner.
  const motors=[[-112,1,111,wheelX[1]],[-72,1,96,wheelX[0]],[-32,-1,-96,wheelX[1]],[8,-1,-111,wheelX[0]]];
  function motor(x,s,z,y0=0){
    cyl('motors','steel',[x,y0-s*18,z],18.2,58,Y,36);
    cyl('motors','label',[x,y0-s*20,z],18.35,30,Y,36);
    cyl('motors','black',[x,y0-s*54,z],18,14,Y,30);
    cyl('motors','alloy',[x,y0+s*30,z],18.6,38,Y,36);
    for(const d of [12,20,48])ring('motors','edge',18.8,18,.9,[x,y0+s*d,z]);
    cyl('motors','steel',[x,y0+s*52,z],9,6,Y,24);
    for(let k=0;k<6;k++)cyl('motors','dark',[x+13*Math.cos(k*tau/6),y0+s*49.4,z+13*Math.sin(k*tau/6)],1.8,1.4,Y,8);
    for(const d of [-8,8])cyl('motors','brass',[x+d,y0-s*62,z],1.5,3,Y,8);
  }
  for(const [x,s,lane,target] of motors){
    motor(x,s,axis);
    cyl('motors','steel',[x,(s*54+lane)/2,axis],3,Math.abs(lane-s*54)+8,Y,6);
    belt(x,target,lane);for(const xx of [x,target])pulley(xx,lane);
    if(Math.abs(target-0)<400)cyl('belts','steel',[target,(lane+Math.sign(lane)*150)/2,axis],4,Math.abs(150-Math.abs(lane))+8,Y,6);
  }
  motor(-200,-1,58,58);
  box('motors','alloy',[-200,4,58],42,3,44);
  function pulley(x,y){
    cyl('belts','dark',[x,y,axis],14.5,9,Y,32);
    for(const d of [-5.2,5.2])ring('belts','steel',17,4,1.1,[x,y+d,axis]);
    ring('belts','alloy',7,4,13,[x,y,axis],20);
  }
  function belt(a,b,y){
    const lo=Math.min(a,b),hi=Math.max(a,b),r=15,w=8,line=[];
    for(let i=0;i<=16;i++){const t=-Math.PI/2+i*Math.PI/16;line.push([hi+r*Math.cos(t),r*Math.sin(t)]);}
    for(let i=0;i<=16;i++){const t=Math.PI/2+i*Math.PI/16;line.push([lo+r*Math.cos(t),r*Math.sin(t)]);}
    const o=new T.Shape(line.map(p=>new T.Vector2(...p))),hole=new T.Path(line.map(([x,z])=>{const c=x>=hi?hi:x<=lo?lo:x;const k=(r-1.6)/r;return new T.Vector2(c+(x-c)*k,z*k);}).reverse());
    o.holes.push(hole);
    put('belts','rubber',new T.ExtrudeGeometry(o,{depth:w,bevelEnabled:false}).translate(0,0,-w/2).rotateX(Math.PI/2),[0,y,axis]);
    for(let x=lo+4;x<hi-3;x+=5)for(const d of [-1,1])box('belts','black',[x,y,axis+d*(r-2.1)],2,w,1.2);
  }

  // Mecanum wheels: rubber rollers at 45 degrees between two spoked side plates.
  for(const [name,x,side,hand] of [['wheelFL',wheelX[0],1,-1],['wheelFR',wheelX[0],-1,1],['wheelRL',wheelX[1],1,1],['wheelRR',wheelX[1],-1,-1]]){
    const y=side*wheelY;
    cyl(name,'dark',[x,y,axis],13,34,Y,28);
    for(const s of [-1,1]){
      const o=new T.Shape();o.absarc(0,0,35,0,tau,false);
      for(let i=0;i<5;i++){const h=new T.Path(),a=i*tau/5;h.moveTo(17*Math.cos(a+.22),17*Math.sin(a+.22));h.lineTo(29*Math.cos(a+.16),29*Math.sin(a+.16));h.absarc(0,0,29,a+.16,a+1.09,false);h.lineTo(17*Math.cos(a+1.03),17*Math.sin(a+1.03));h.closePath();o.holes.push(h);}
      const b=new T.ExtrudeGeometry(o,{depth:2.4,bevelEnabled:false,curveSegments:20}).translate(0,0,-1.2).rotateX(Math.PI/2);
      put(name,'dark',b,[x,y+s*17,axis]);
      ring(name,'steel',11,4.2,2,[x,y+s*18.6,axis]);
      for(let i=0;i<5;i++){const a=i*tau/5+.65;bolt(name,[x+13.4*Math.cos(a),y+s*18.2,axis+13.4*Math.sin(a)],[0,s,0],1.7);}
    }
    for(let i=0;i<10;i++){
      const a=-Math.PI/2+i*tau/10,out=v([Math.cos(a),0,Math.sin(a)]),dir=v([-Math.sin(a)*hand,1,Math.cos(a)*hand]).normalize();
      const c=v([x,y,axis]).addScaledVector(out,38.4),q=new T.Quaternion().setFromUnitVectors(v(Y),dir);
      const line=[[0,-24],[4.6,-24],[6.6,-20],[8.4,-12],[9.3,0],[8.4,12],[6.6,20],[4.6,24],[0,24]].map(p=>new T.Vector2(...p));
      put(name,'roller',new T.LatheGeometry(line,14).applyQuaternion(q),c.toArray());
      for(const e of [-1,1])cyl(name,'steel',c.clone().addScaledVector(dir,e*25).toArray(),2,3.4,dir.toArray(),8);
    }
  }

  // Red panels on both sides and the back, white covers over the slides, a blank field marker at each front corner.
  for(const side of [-1,1]){
    const y=side*228;
    box('panels','red',[-58,y,100],342,3,124);
    const o=new T.Shape();
    o.moveTo(-31,-9);o.lineTo(-31,6);o.quadraticCurveTo(-31,18,-19,18);o.lineTo(25,18);o.quadraticCurveTo(31,18,31,12);o.lineTo(31,-9);o.lineTo(28.4,-9);o.lineTo(28.4,11);o.quadraticCurveTo(28.4,15.4,24,15.4);
    o.lineTo(-18,15.4);o.quadraticCurveTo(-28.4,15.4,-28.4,6);o.lineTo(-28.4,-9);o.closePath();
    const b=new T.ExtrudeGeometry(o,{depth:330,bevelEnabled:false,curveSegments:8}).translate(0,0,-165);
    // The profile's x points inward, its y up: a turn, never a mirror, so the faces keep their side.
    b.applyMatrix4(side>0?new T.Matrix4().makeBasis(v([0,-1,0]),v(Z),v([-1,0,0])):new T.Matrix4().makeBasis(v(Y),v(Z),v(X)));
    put('panels','cover',b,[-62,side*200,170]);
    for(const [x,z] of [[-210,60],[-210,140],[-60,60],[96,140]])bolt('panels',[x,side*229.5,z],[0,side,0],2.6);
    for(const x of [-20,90])box('panels','alloy',[x,side*203,77],16,46,2.4);
    const m=[76,side*231,92];
    box('panels','tag',m,50,2,50);
    for(const d of [-1,1]){box('panels','cover',[m[0]+d*28,m[1],m[2]],7,5,63);box('panels','cover',[m[0],m[1],m[2]+d*28],50,5,7);}
  }
  box('panels','red',[-230.5,0,100],3,459,124);
  for(const y of [-205,-70,70,205])for(const z of [62,140])bolt('panels',[-232,y,z],[-1,0,0],2.6);
}
