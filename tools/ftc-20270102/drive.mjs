import * as T from '../../vendor/three/0.185.0/build/three.module.js';

import { pattern, perforated } from './channel.mjs';

// Illustrated millimetres; X points toward intake, Y across chassis, Z up.
// All BufferGeometry passed to add() is already in world coordinates.
export function drive(add) {
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1);
  const emit=(group,slot,g)=>{ g.computeBoundingBox(); add(group,slot,g); };
  const box=(group,slot,x,y,z,c)=>emit(group,slot,new T.BoxGeometry(x,y,z).translate(...c));
  function cylinder(group,slot,r,l,c,axis=Y,n=24,rt=r) {
    const g=new T.CylinderGeometry(rt,r,l,n,1,false);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,axis.clone().normalize()));
    g.translate(...c); emit(group,slot,g);
  }
  function plate(group,slot,w,h,t,holes,c,u=X,v=Z) {
    const s=new T.Shape();
    s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath();
    for(const [a,b,r] of holes) {const p=new T.Path();p.absarc(a,b,r,0,Math.PI*2,true);s.holes.push(p);}
    const g=new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:5,steps:1});
    g.translate(0,0,-t/2);
    const n=new T.Vector3().crossVectors(u,v);
    g.applyMatrix4(new T.Matrix4().makeBasis(u,v,n));g.translate(...c);emit(group,slot,g);
  }
  function ring(group,slot,ro,ri,l,c,axis=Y,n=32) {
    const s=new T.Shape();s.absarc(0,0,ro,0,Math.PI*2,false);
    const p=new T.Path();p.absarc(0,0,ri,0,Math.PI*2,true);s.holes.push(p);
    const g=new T.ExtrudeGeometry(s,{depth:l,bevelEnabled:false,steps:1,curveSegments:n/2});
    g.translate(0,0,-l/2).applyQuaternion(new T.Quaternion().setFromUnitVectors(Z,axis.clone().normalize())).translate(...c);
    emit(group,slot,g);
  }
  function bolt(group,c,axis=Y,r=2.8) {
    cylinder(group,'steel',r*1.24,.65,c,axis,16);
    const p=V(...c).addScaledVector(axis,.9);
    cylinder(group,'dark',r,1.6,p.toArray(),axis,6);
    cylinder(group,'black',r*.43,.15,p.addScaledVector(axis,.86).toArray(),axis,6);
  }

  // Bent aluminium channels: a web, two flanges and actual through holes.
  for(const side of [-1,1]) {
    const bore=[[-141,-7,8.1],[141,-7,8.1]];
    perforated(emit,'frame',[0,side*139.75,55],[1,0,0],[0,0,1],360,58,2.5,pattern(360,58,bore));
    for(const z of [27.5,80.5]) {
      perforated(emit,'frame',[0,side*123.5,z],[1,0,0],[0,1,0],360,30,3,pattern(360,30));
      cylinder('frame','steel',1.4,360,[0,side*139.45,z],X,10);
    }
    // Bearing races and clamped wheel axles.
    for(const x of [-141,141]) {
      ring('frame','steel',10.8,4.2,3,[x,side*142.4,48]);
      ring('frame','black',8.2,4.1,1,[x,side*144.2,48]);
      const end=(x===141?116:101)-6;
      cylinder('belts','steel',4,166-end,[x,side*(166+end)/2,48]);
      for(const dx of [-12,12])bolt('frame',[x+dx,side*142.1,48],V(0,side,0),2.4);
    }
  }
  // Perforated front and rear cross-members, leaving the central bay open.
  for(const x of [-169,169]) {
    perforated(emit,'frame',[x,0,49],[0,1,0],[0,0,1],216,42,2.5,pattern(216,42));
    for(const z of [29,69]){
      const dir=Math.sign(x);
      perforated(emit,'frame',[x-dir*16,0,z],[0,1,0],[1,0,0],216,30,2.5,pattern(216,30));
      cylinder('frame','steel',1.35,216,[x,0,z],Y,10);
    }
    for(const side of [-1,1]) {
      const bracketX=x-Math.sign(x)*2;
      plate('frame','steel',24,26,2,[[0,-7,2.2],[0,7,2.2]],[bracketX,side*122,66],X,Z);
      box('frame','steel',2,23,24,[bracketX,side*111,66]);
      for(const z of [59,73])bolt('frame',[bracketX,side*123.6,z],V(0,side,0),2.6);
    }
  }
  // Flat internal bearing/motor mounting strips, as visible in the base photos.
  for(const y of [-77,77]) {
    const holes=[];for(let x=-152;x<=24;x+=16)holes.push([x+64,0,2.1]);
    plate('frame','alloy',208,19,2.5,holes,[-64,y,28],X,Y);
  }

  const motors=[[-118,-1,-116,141],[-77,-1,-101,-141],[-36,1,101,-141],[5,1,116,141]];
  for(const [x,side,lane,target] of motors) {
    // Silver can, dark gearcase, machined bearing collar and keyed output.
    cylinder('motors','steel',18,75,[x,0,48],Y,48);
    // Blank label band on the can and rolled seams at its ends.
    cylinder('motors','label',18.11,31,[x,-side*4,48],Y,48);
    for(const offset of [-26,26])ring('motors','edge',18.28,17.96,.78,[x,offset,48]);
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      cylinder('motors','edge',1.6,1.3,[x+13*Math.cos(a),side*72,48+13*Math.sin(a)],Y,10);
    }
    for(const y of [-35.5,35.5])ring('motors','alloy',18.25,17.8,.9,[x,y,48]);
    cylinder('motors','black',17.8,28,[x,side*51.5,48],Y,32);
    cylinder('motors','alloy',17.9,7,[x,side*68.2,48],Y,32);
    cylinder('motors','black',17.1,7,[x,-side*41,48],Y,32);
    ring('motors','steel',9,4,2.4,[x,side*72.7,48]);
    const start=side*72.5,end=lane;
    cylinder('motors','steel',3,Math.abs(end-start)+6,[x,(start+end)/2,48],Y,12);
    // Small motor-end terminals and attachment screws, deliberately unlabelled.
    for(const dx of [-8,8]) {
      cylinder('motors','brass',1.5,3,[x+dx,-side*46,48],Y,12);
      bolt('motors',[x+dx,side*72,58],V(0,side,0),1.5);
    }
    for(const dx of [-11,11]) {
      box('motors','alloy',4,13,9,[x+dx,side*74,31]);
      bolt('motors',[x+dx,side*74,36],Z,2.3);
    }
    // Each wheel has its own timing belt. Separate Y lanes clear crossing shafts.
    timingBelt(x,target,lane,48,15.8,8);
    for(const xx of [x,target]) pulley(xx,lane,48,15.1,8);
  }
  function pulley(x,y,z,r,width) {
    cylinder('belts','dark',r-.7,width,[x,y,z],Y,40);
    for(const yy of [y-width/2-.6,y+width/2+.6])ring('belts','steel',r+1.1,3.2,1.1,[x,yy,z],Y,32);
    for(let i=0;i<28;i++) {
      const a=i*2*Math.PI/28;
      const g=new T.BoxGeometry(1.25,width,.9).rotateY(a).translate(x+r*Math.sin(a),y,z+r*Math.cos(a));
      emit('belts','dark',g);
    }
    ring('belts','alloy',6,3.1,width+3,[x,y,z]);
  }
  function timingBelt(a,b,y,z,r,width) {
    const lo=Math.min(a,b),hi=Math.max(a,b),distance=hi-lo;
    const pts=[];
    for(let i=0;i<=24;i++){const t=-Math.PI/2+i*Math.PI/24;pts.push([hi+r*Math.cos(t),z+r*Math.sin(t)]);}
    for(let i=0;i<=24;i++){const t=Math.PI/2+i*Math.PI/24;pts.push([lo+r*Math.cos(t),z+r*Math.sin(t)]);}
    // Ribbon with square sides; real teeth point inward on both straight runs.
    const pos=[]; const tri=(a,b,c)=>pos.push(...a,...b,...c);
    for(let i=0;i<pts.length;i++) {
      const j=(i+1)%pts.length,p=pts[i],q=pts[j];
      const nx=(q[1]-p[1])/Math.hypot(q[0]-p[0],q[1]-p[1]), nz=-(q[0]-p[0])/Math.hypot(q[0]-p[0],q[1]-p[1]);
      const v=[[p[0],y-width/2,p[1]],[q[0],y-width/2,q[1]],[q[0],y+width/2,q[1]],[p[0],y+width/2,p[1]]];
      const w=v.map(k=>[k[0]+nx*1.5,k[1],k[2]+nz*1.5]);
      for(const f of [[v[0],v[1],v[2],v[3]],[w[3],w[2],w[1],w[0]],[v[0],w[0],w[1],v[1]],[v[2],w[2],w[3],v[3]]]){tri(f[0],f[1],f[2]);tri(f[0],f[2],f[3]);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();emit('belts','rubber',g);
    for(let x=lo+2;x<hi-1;x+=3.2)for(const dz of [-r+.45,r-.45])box('belts','black',1.45,width,.9,[x,y,z+dz]);
    for(const [cx,begin] of [[hi,-Math.PI/2],[lo,Math.PI/2]])for(let k=0;k<16;k++){
      const t=begin+(k+.5)*Math.PI/16;
      emit('belts','black',new T.BoxGeometry(1.5,width,.9).rotateY(Math.PI/2-t).translate(cx+(r-.4)*Math.cos(t),y,z+(r-.4)*Math.sin(t)));
    }
  }

  // Mecanum wheels: correctly handed, with separate barrel rollers and axles.
  for(const [name,x,y,hand] of [['wheelFL',141,-166,1],['wheelFR',141,166,-1],['wheelRL',-141,-166,-1],['wheelRR',-141,166,1]]) {
    cylinder(name,'dark',12,28,[x,y,48]);
    for(const off of [-9,9]) {
      ring(name,'black',32,10,3,[x,y+off,48]);
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        cylinder(name,'steel',2.2,22,[x+25*Math.cos(a),y,48+25*Math.sin(a)],Y,10);
        bolt(name,[x+17*Math.cos(a),y+off*1.2,48+17*Math.sin(a)],V(0,Math.sign(off),0),1.7);
      }
    }
    ring(name,'alloy',11.5,4.1,2,[x,y+Math.sign(y)*15,48]);
    cylinder(name,'steel',4,5,[x,y+Math.sign(y)*17,48],Y,6);
    for(let i=0;i<8;i++) {
      const a=-Math.PI/2+i*Math.PI/4;
      const radial=V(Math.cos(a),0,Math.sin(a));
      const axis=V(-Math.sin(a)*hand,1,Math.cos(a)*hand).normalize();
      const cross=new T.Vector3().crossVectors(axis,radial).normalize();
      const centre=V(x,y,48).addScaledVector(radial,38);
      cylinder(name,'steel',1.7,32,centre.toArray(),axis,10);
      const profile=[[-14,3.5],[-12,6.2],[-8,8.8],[-4,9.7],[0,10],[4,9.7],[8,8.8],[12,6.2],[14,3.5]];
      const p=[],indices=[];
      for(const [s,r] of profile)for(let k=0;k<=16;k++) {
        const t=k*Math.PI*2/16;
        const q=centre.clone().addScaledVector(axis,s).addScaledVector(radial,r*Math.cos(t)).addScaledVector(cross,r*Math.sin(t));p.push(q.x,q.y,q.z);
      }
      for(let j=0;j<profile.length-1;j++)for(let k=0;k<16;k++) {const n=j*17+k;indices.push(n,n+1,n+17,n+1,n+18,n+17);}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();emit(name,'roller',g);
      for(const end of [-1,1])cylinder(name,'black',3.7,1.3,centre.clone().addScaledVector(axis,end*14).toArray(),axis,16);
    }
  }

  // Three red sheet panels form a U, open at the intake. No applied lettering.
  for(const side of [-1,1]) {
    plate('panels','red',360,70,2,[],[-3,side*187,70]);
    for (const z of [35.4,104.6])cylinder('panels','red',1.1,359,[-3,side*187,z],X,10);
    for(const x of [-163,-71,67,164])for(const z of [42,98])bolt('panels',[x,side*188.1,z],V(0,side,0),2.1);
    // Mounts occupy the gap between wheels, clear of their swept volumes.
    for(const x of [-65,65]){
      box('panels','alloy',12,45,2,[x,side*163,77]);
      box('panels','alloy',12,2,21,[x,side*184.5,87.5]);
    }
  }
  // Rear wheels reach X=-189. Their upper/lateral corners need relief in the
  // rear sheet at X=-183; the continuous upper band preserves the red U.
  plate('panels','red',376,25,2,[],[-183,0,92.5],Y,Z);
  plate('panels','red',290,45,2,[],[-183,0,57.5],Y,Z);
  for(const y of [-174,-82,82,174])for(const z of [42,98])if(z>80||Math.abs(y)<145)bolt('panels',[-184.1,y,z],V(-1,0,0),2.1);
}
