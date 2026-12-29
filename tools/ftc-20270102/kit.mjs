// Small drawing helpers shared by the drive base and the upper structure. Millimetres, assembled coordinates.
import * as T from '../../vendor/three/0.185.0/build/three.module.js';
import {pattern,perforated} from './channel.mjs';
export const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],tau=Math.PI*2;
export const v=p=>new T.Vector3(...p);
const add3=(p,q,k=1)=>p.map((n,i)=>n+q[i]*k),cross=(a,b)=>v(a).cross(v(b)).toArray();
export function kit(add){
  // a turns a part about the robot's cross axis: its z leans back, as the lift does.
  const put=(g,s,b,p,a=0)=>add(g,s,b.rotateY(-a).translate(...p));
  const box=(g,s,p,l,w,h,a=0)=>put(g,s,new T.BoxGeometry(l,w,h),p,a);
  const cyl=(g,s,p,r,l,axis=Z,n=20,top=r)=>put(g,s,new T.CylinderGeometry(top,r,l,n).applyQuaternion(new T.Quaternion().setFromUnitVectors(v(Y),v(axis).normalize())),p);
  function bolt(g,p,d=Z,r=3.4){
    cyl(g,'steel',add3(p,d,1.5),r,3,d,12);
    cyl(g,'black',add3(p,d,3.06),r*.55,.14,d,6);
  }
  function rounded(g,s,p,l,w,h,r=4,axis=Z){          // plate l x w with rounded corners, h thick along axis
    const a=l/2,b=w/2,o=new T.Shape();o.moveTo(-a+r,-b);o.lineTo(a-r,-b);o.absarc(a-r,-b+r,r,-Math.PI/2,0);o.lineTo(a,b-r);o.absarc(a-r,b-r,r,0,Math.PI/2);
    o.lineTo(-a+r,b);o.absarc(-a+r,b-r,r,Math.PI/2,Math.PI);o.lineTo(-a,-b+r);o.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5);
    put(g,s,new T.ExtrudeGeometry(o,{depth:h,bevelEnabled:false,curveSegments:5}).translate(0,0,-h/2).applyQuaternion(new T.Quaternion().setFromUnitVectors(v(Z),v(axis))),p);
  }
  // One face of a channel. u runs along it, w across; the visible side is u x w.
  const face=(g,c,u,w,l,b,holes=pattern(l,b),t=2.4)=>perforated(add,g,c,u,w,l,b,t,holes);
  // U-channel: along a, web on the side n, legs `leg` deep. bare: faces left without holes because nothing shows them.
  function channel(g,c,a,n,len,{leg=48,wide=48,bare=''}={}){
    const b=cross(n,a),web=add3(c,n,leg/2-1.2);
    face(g,web,a,b.map(k=>-k),len,wide,bare.includes('w')?[]:undefined);
    for(const s of [-1,1])face(g,add3(add3(c,b,s*(wide/2-1.2)),n,-1.2),a,n.map(k=>k*s),len,leg-2.4,bare.includes(s<0?'l':'r')?[]:undefined);
  }
  function strip(g,c,a,w,len,wide=12,t=2.4){           // flat bar with one row of holes
    face(g,c,a,w,len,wide,Array.from({length:Math.floor(len/8)-1},(_,i)=>[(i-(Math.floor(len/8)-2)/2)*8,0,2]),t);
  }
  // Aluminium slide: a grooved profile swept along z, width across y, depth across x. a leans it.
  function rail(g,p,len,depth,width,a=0,along=Z){
    const d=depth/2,w=width/2,k=Math.min(3,d*.32),q=Math.min(3.6,w*.3),j=Math.min(3,d*.36);
    const o=[[-d,-w],[-j,-w],[-j,-w+2.4],[j,-w+2.4],[j,-w],[d,-w],[d,-q],[d-k,-q],[d-k,q],[d,q],[d,w],[j,w],[j,w-2.4],[-j,w-2.4],[-j,w],[-d,w],[-d,q],[-d+k,q],[-d+k,-q],[-d,-q]];
    const s=new T.Shape(o.map(([x,y])=>new T.Vector2(x,y)));
    const b=new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,curveSegments:3}).translate(0,0,-len/2);
    if(along===X)b.rotateY(Math.PI/2);
    // The sawn ends are a finish of their own: as bright as the sides they burn out, and only specks of the profile are left of them.
    for(const [slot,{start,count}] of [['cut',b.groups[0]],['slide',b.groups[1]]]){
      const part=new T.BufferGeometry();
      for(const k of ['position','normal'])part.setAttribute(k,new T.BufferAttribute(b.attributes[k].array.slice(start*3,(start+count)*3),3));
      if(slot==='cut'){put(g,slot,part,p,a);continue;}
      // (the open grooves lie in their own shade: in the photographs they are the dark lines along the slides)
      const [q3,n3]=['position','normal'].map(k=>part.attributes[k].array),[u,v3]=along===X?[2,1]:[0,1];
      const all=(i,axis,size)=>[0,1,2].every(j=>Math.abs(Math.abs(q3[3*(i+j)+axis])-size)<.01),deep=i=>!all(i,u,d)&&!all(i,v3,w);
      const sides={slide:[],groove:[]};
      for(let i=0;i<q3.length/3;i+=3)sides[deep(i)?'groove':'slide'].push(i,i+1,i+2);
      for(const [name,list] of Object.entries(sides)){
        const own=new T.BufferGeometry();
        for(const [k,from] of [['position',q3],['normal',n3]])own.setAttribute(k,new T.BufferAttribute(Float32Array.from(list.flatMap(i=>[from[3*i],from[3*i+1],from[3*i+2]])),3));
        put(g,name,own,p,a);
      }
    }
  }
  function wire(g,s,pts,r,n=28,m=7){put(g,s,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v)),n,r,m),[0,0,0]);}
  function ringPlate(g,s,p,ro,ri,h,from,to,a=0){      // part of a flat ring, h high, about the vertical
    const o=new T.Shape();o.absarc(0,0,ro,from,to,false);o.absarc(0,0,ri,to,from,true);o.closePath();
    put(g,s,new T.ExtrudeGeometry(o,{depth:h,bevelEnabled:false,curveSegments:36}).translate(0,0,-h/2),p,a);
  }
  return {put,box,cyl,bolt,rounded,face,channel,strip,rail,wire,ringPlate};
}
