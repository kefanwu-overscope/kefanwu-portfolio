import * as T from '../../vendor/three/0.185.0/build/three.module.js';
import { pattern,perforated } from './channel.mjs';
import { finger } from './grip.mjs';
import { drive } from './drive.mjs';
import { wrist, poleX, poleH, stackX, arm, baseX, baseZ, mast, upper, plus } from '../../project-model-tour-ftc-rig-20270102.js';

const X=[1,0,0],Y=[0,1,0],Z=[0,0,1], tau=Math.PI*2;
const v=p=>new T.Vector3(...p);
export function robot(add){
  drive(add);
  const put=(g,s,b,p,a=0)=>add(g,s,b.rotateY(-a).translate(...p));
  const box=(g,s,p,l,w,h,a=0)=>put(g,s,new T.BoxGeometry(l,w,h),p,a);
  function cyl(g,s,p,r,l,axis=Z,n=20){
    put(g,s,new T.CylinderGeometry(r,r,l,n).applyQuaternion(new T.Quaternion().setFromUnitVectors(v(Y),v(axis))),p);
  }
  function bolt(g,p,d=Z,r=3){
    cyl(g,'steel',p,r*1.34,.8,d,16);
    cyl(g,'steel',plus(p,d.map(x=>x*1.3)),r,2,d,20);
    cyl(g,'black',plus(p,d.map(x=>x*2.38)),r*.54,.2,d,6);
  }
  function beam(g,p,length,width=32){
    perforated(add,g,p,X,Z,length,width,2.4,pattern(length,width));
    for(const sign of [-1,1]){
      const centre=plus(p,[0,Math.sign(p[1])*6.8,sign*(width/2-1)]);
      perforated(add,g,centre,X,Y,length,11,2,
        Array.from({length:8},(_,i)=>[(i-3.5)*16,0,1.95]));
    }
  }
  function wire(g,s,pts,r){
    const curve=new T.CatmullRomCurve3(pts.map(v));
    put(g,s,new T.TubeGeometry(curve,32,r,8),[0,0,0]);
  }
  // A pair follows one routed centreline. Sweep both paths once at export
  // so even the close view needs no per-frame cable tessellation.
  function leads(group,points,turns){
    const path=new T.CatmullRomCurve3(points.map(v)),steps=turns*12;
    const {normals,binormals}=path.computeFrenetFrames(steps,false);
    for(const sign of [-1,1]){
      const line=Array.from({length:steps+1},(_,i)=>{
        const a=i*tau/12;
        return path.getPointAt(i/steps).addScaledVector(normals[i],sign*1.56*Math.cos(a))
          .addScaledVector(binormals[i],sign*1.56*Math.sin(a));
      });
      add(group,sign===1?'red':'wire',new T.TubeGeometry(new T.CatmullRomCurve3(line),steps,1.48,7));
    }
  }
  for(const side of [-1,1]){
    const y=side*123;
    box('track','steel',[0,y,89],344,25,10);
    box('track','dark',[0,y,94.5],342,13,1);
    // The dark cover beside the lower slide, with its two exposed screws.
    if(side<0){
      box('guard','black',[77,side*103,88],136,14,10);
      box('guard','dark',[77,side*103,93.4],133,13,.8);
      for(const x of [18,136])bolt('guard',[x,side*103,94],Z,2.4);
    }
    box('rail1','alloy',[0,y,99],342,18,8);
    box('rail2','steel',[0,y,107],342,14,8);
    for(let z of [99,107])for(let k of [-1,1])box(z===99?'rail1':'rail2','dark',[0,y+k*(z===99?9:7),z],342,.4,2);
    for(const dx of [-156,-116,-76,-36,4,44,84,124,156])
      bolt('track',[dx,side*135.7,89],[0,side,0],1.92);
    for(let x of [-157,-101,-45,11,67,123,157])bolt('rail2',[x,y,111],Z,2);
    box('track','black',[-136,side*144,103],32,16,42);
    box('rail2','alloy',[173,side*115,117],19,7,12);
    cyl('rail2','steel',[177,side*117,120],3.4,9,Y);
    for(const [g,d]of [['kneeA',144],['kneeB',126]]){
      const sy=d*side;
      box(g,'black',[177.5,sy,0],355,12,16);
      box(g,'dark',[177.5,sy+side*6.55,0],343,.4,6);
      for(const x of [0,355]){
        cyl(g,'black',[x,sy,0],10,14,Y);
        cyl(g,'steel',[x,sy,0],5,19,Y);
        bolt(g,[x,sy+side*10,0],[0,side,0],3.7);
      }
      if(side<0)box(g,g==='kneeA'?'white':'red',[g==='kneeA'?103:225,sy,0],21,13,17);
      if(side===-1){
        cyl(g,'rubber',[177.5,sy,12],4,324,X);
        // A single ridged sleeve wound along each link, built offline.
        const helix=Array.from({length:416},(_,i)=>new T.Vector3(16+i*.78,sy+3.98*Math.cos(i*tau/12),12+3.98*Math.sin(i*tau/12)));
        add(g,'black',new T.TubeGeometry(new T.CatmullRomCurve3(helix),416,.58,5));
        for(const x of [10,345])wire(g,'wire',[[x,sy,4],[x,sy,10],[x+(x<100?6:-6),sy,12]],2.25);
        for(let x=42;x<334;x+=78)box(g,'dark',[x,sy,4],3,15,26);
      }
    }
    beam('arm',[69,side*54,0],138);
    box('arm','black',[145,side*54,0],26,12,18);
    cyl('arm','alloy',[0,side*54,0],14,16,Y);
    bolt('arm',[0,side*63,0],[0,side,0]);
    cyl('arm','dark',[145,side*54,0],8,20,Y);
    bolt('arm',[145,side*65,0],[0,side,0]);
  }
  perforated(add,'rail2',[159,0,116],Y,X,233,19,6,pattern(233,19));
  for(const side of [-1,1]){
    box('rail2','alloy',[174,side*83,126],34,25,15);
    for(const x of [162,186])bolt('rail2',[x,side*96,126],[0,side,0],2.4);
    box('rail2','servo',[177,side*83,151],40,27,35);
    box('rail2','label',[177,side*83,168.7],25,17,.48);
    box('rail2','black',[177,side*98,151],42,4,37);
    cyl('rail2','steel',[177,side*65,151],7,11,Y);
    for(let dx of [-14,14])for(let dz of [-11,11])bolt('rail2',[177+dx,side*101,151+dz],[0,side,0],2);
  }
  // Opposed geared fingers. Both gear and its tape move with their jaw.
  box('claw','servo',[-67,-15,-31],34,23,39);
  box('claw','label',[-67,-26.64,-31],26,.4,26);
  for(const dx of [-13,13])for(const z of [-46,-16])bolt('claw',[-67+dx,-26.5,z],[0,-1,0],1.65);
  box('claw','black',[-67,-15,-49],35,24,5);
  perforated(add,'claw',[-67,0,-11],Y,X,76,34,3,pattern(76,34));
  for(const s of [-1,1]){
    cyl('claw','steel',[-67,s*47,0],4,17,Y);
    perforated(add,'claw',[-67,s*39,0],X,Z,32,31,2.6,pattern(32,31));
    cyl('claw','steel',[-67,s*17,-11],3.7,3);
    for(const dx of [-8,8])bolt('claw',[-67+dx,s*40.4,8],[0,s,0],1.96);
  }
  for(const side of [-1,1])finger(add,bolt,side,false);
  // Inclined rails: three profiles with continuous running lips.
  const local=(x,y,z)=>plus(wrist,[x*Math.cos(mast)-z*.5,y,x*.5+z*Math.cos(mast)]);
  for(let i=0;i<3;i++){
    const g=['mast','slide1','slide2'][i],y=104-15*i;
    box(g,'alloy',local(0,y,-81),34,10,324,mast);
    for(let x of [-13,13]){
      box(g,'steel',local(x,y,-81),6,13,324,mast);
      box(g,'dark',local(x*.65,y-5,-81),2,1,316,mast);
    }
    cyl('rope'+i,'wire',[0,0,175],1.05,350,Z,10);
    if(i<2){
      box(g,'steel',local(-22,y+6,68),17,2,6,mast);
      cyl(g,'black',local(-28,y,68),6,9,Y);
      cyl(g,'steel',local(-28,y,68),2.5,13,Y);
      bolt(g,local(-28,y-5,68),[0,-1,0]);
    }
    if(i===0)box('mast','steel',local(-21,97,-236),11,18,4,mast);
    if(i===1)box('slide1','steel',local(-21,97,-221),11,18,4,mast);
    if(i===2){
      box('slide2','steel',local(-32,82,-230),9,18,4,mast);
      box('slide2','steel',local(-24,74,-230),18,6,4,mast);
    }
    for(const z of [-232,-168,-104,-40,24,69]){
      cyl(g,'edge',local(0,y-5.16,z),3.25,.42,Y,14);
      cyl(g,'steel',local(0,y-5.45,z),1.96,.6,Y,6);
    }
    for(const z of [-232,69]){
      cyl(g,'black',local(0,y+5.5,z),7,1,Y);
      bolt(g,local(0,y+6,z),Y,2.5);
    }
  }
  wire('mast','wire',[[-134,-24,120],[-137,1,181],[-137,95,204],local(-36,104,23),local(-35,104,68),local(-33,104,73),local(-28,104,75),local(-21,104,68)],1.3);
  wire('slide1','wire',[local(-35,89,68),local(-33,89,73),local(-28,89,75),local(-23,89,73),local(-21,89,68)],1.3);
  box('mast','alloy',local(0,104,-248),38,15,10,mast);
  box('mast','alloy',[36,98,93],46,22,18);
  perforated(add,'mast',[-96,111,252],Z,X,296,32,3,pattern(296,32));
  for(const s of [-1,1])perforated(add,'mast',[-96+s*14.7,102,252],Z,Y,296,15,2.3,
    Array.from({length:18},(_,i)=>[(i-8.5)*16,0,2]));
  box('mast','alloy',[-96,100,89],36,22,10);
  for(let z of [326,342])bolt('mast',[-96,113,z],Y);
  for(const side of [-1,1])for(const x of [-12,12])
    bolt('mast',[36+x,98+side*7,102],Z,2.2);
  box('mast','dark',[-117,22,120],44,58,43);
  box('mast','alloy',[-117,22,96],50,60,7);
  cyl('winch','white',[0,0,0],16,26,Y,40);
  for(let y of [-13,13])cyl('winch','white',[0,y,0],23,3,Y,40);
  for(let y=-10;y<=10;y+=2)cyl('winch','dark',[0,y,0],17,1.3,Y,30);
  for(let x of [-12,12])bolt('winch',[x,-15,0],[0,-1,0],2);
  // The rotating cradle rides on the last rail. A fork straddles the upright.
  box('slide2','dark',local(0,56,0),36,24,32,mast);
  cyl('slide2','steel',local(0,25,0),7,53,Y);
  box('slide2','alloy',plus(wrist,[-9,74,-76]),106,10,9);
  box('slide2','fork',plus(wrist,[-67,0,-76]),14,142,8);
  for(let sign of [-1,1]) box('slide2','fork',plus(wrist,[-116,sign*62,-76]),86,10,8,0);
  box('bucket','steel',[25,0,0],50,14,10);
  cyl('bucket','brass',[0,0,0],12,10,Y);
  bolt('bucket',[0,-6,0],[0,-1,0],4);
  box('bucket','servo',[56,0,-15],30,47,8);
  box('bucket','label',[56,-23.6,-15],16,.36,5);
  for(const s of [-1,1]){
    cyl('bucket','steel',[60,s*18,-11],3.1,3);
    finger(add,bolt,s,true);
  }
  box('electronics','black',[-42,-68,109],99,54,45);
  box('electronics','dark',[-42,-68,133],102,56,4);
  for(const x of [-88,4])for(const y of [-90,-46])bolt('electronics',[x,y,135],Z,2.3);
  for(let i=0;i<6;i++){
    const x=-80+i*15;
    box('electronics','black',[x,-69,138],11,20,6);
    box('electronics','edge',[x,-69,141.4],8,14,.8);
    for(const d of [-1,1])box('electronics','wire',[x+d*1.9,-69,142],2.2,9,.65);
    if(i<3)cyl('electronics','green',[x,-87,136],1.85,1.6,Z,12);
  }
  // Follow the four motor end caps to the connector row. Staggered bend
  // heights keep the service loops together above the motor bank.
  for(const [i,x] of [-118,-77,-36,5].entries()){
    const s=i<2?1:-1;
    leads('loom',[[x,44*s,56],[x,49*s,73],[x,32*s,82],[i===0?-84:x,8,86+i*3],[i===0?-78:x,-15,99+i*6],
      [-79+i*17,-36,144+i*5],[-80+i*15,-55,161+i*4],[-80+i*15,-69,142]],4+i%2);
  }
  leads('loom',[[-20,-69,142],[-19,-67,166],[-49,-94,169],[-98,-99,156],[-133,-110,139],[-135,-135,128]],5);
  for(const x of [-86,-42,-2])box('electronics','edge',[x,-97,111],5,2,34);
  // Hollow field elements. Narrow red cone rim, lighter highlights on the two lips.
  function cone(g,x,z){
    const pts=[[49,-93],[53,-93],[53,-86],[49,-85],[25,20],[25,25],[24,27],[21,27],[21,21],[46,-85],[49,-93]];
    const b=new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),64).rotateX(Math.PI/2);
    put(g,'cone',b,[x,0,z]);
  }
  for(let i=0;i<6;i++)cone('cone'+i,0,0);
  cyl('pole','yellow',[poleX,0,poleH/2],10,poleH,Z,36);
  cyl('pole','dark',[poleX,0,poleH+.1],8,.3,Z);
  cyl('pole','alloy',[poleX,0,2],42,4,Z,48);
}
