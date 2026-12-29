// The team's robot, drawn part by part in millimetres. Every position is measured on their CAD turntable; colours, tape,
// covers, wiring and the ring follow the photographs and the autonomous run. No lettering, no logos.
import * as T from '../../vendor/three/0.185.0/build/three.module.js';
import {kit,X,Y,Z,tau,v} from './kit.mjs';
import {finger} from './grip.mjs';
import {drive} from './drive.mjs';
import {C,arm,hand,up,baseX,baseZ,mast,knee,footZ,toe,wrist,ring,lean,gearX,pitch,winch,poleX,poleH,coneBase,coneTop} from '../../project-model-tour-ftc-rig-20270102.js';

export function robot(add){
  drive(add);
  const {put,box,cyl,bolt,rounded,face,channel,strip,rail,wire,ringPlate}=kit(add);
  const N=[Math.cos(mast),0,Math.sin(mast)],S=[-Math.sin(mast),0,Math.cos(mast)],back=n=>n.map(k=>-k);

  // Horizontal slides over the wheels: a fixed stage, a middle stage and a front stage with the arm's carriage.
  for(const side of [-1,1]){
    const out=[0,side,0];
    rail('track',[32,side*171.5,148],464,27,13,0,X);
    rail('rail1',[32,side*158,148],464,27,12,0,X);
    box('rail2','slide',[42,side*148.5,148],464,5,25);
    for(const x of [120,205])cyl('track','dark',[x,side*178.1,148],2,.4,Y,10);
    rounded('track','white',[255,side*171.5,164.6],52,17,6,2);box('track','white',[262,side*171.5,133],38,15,3);
    rounded('rail1','white',[252,side*158,164.6],44,11,6,2);box('rail1','white',[260,side*158,133],34,11,3);
    strip('rail2',[133,side*141,164],X,Y,218,13);
    // Carriage: channel blocks, the bar that carries the front link, and the shaft blocks further in.
    channel('rail2',[270,side*114,153],Y,X,48,{leg:9});
    for(const z of [139,167])for(const y of [99,129])bolt('rail2',[294,side*y,z],X,2.6);
    strip('rail2',[296.4,side*146,128],Z,Y,106,14);
    cyl('rail2','steel',[baseX+toe,side*127,footZ],4,42,Y,12);
    box('rail2','alloy',[290,side*146,footZ],16,10,14);
    box('rail2','alloy',[283,side*148.5,148],24,5.8,24);
    channel('rail2',side>0?[262,66,158]:[262,-82,158],Y,X,side>0?48:18,{leg:40,bare:side>0?'':'lr'});
    // The folding pair: square black tube, rubber on the upper face, hinge bolts, red tape at the ends.
    for(const [g,y] of [['kneeA',134.5],['kneeB',117]]){
      const c=side*y;
      const tube=new T.Shape([[-13,-14],[knee+13,-14],[knee+13,14],[-13,14]].map(p=>new T.Vector2(...p)));
      for(const [x,z] of [[0,0],[knee,0],[knee*.5,0]]){const h=new T.Path();h.absarc(x,z,3,0,tau,true);tube.holes.push(h);}
      put(g,'black',new T.ExtrudeGeometry(tube,{depth:15,bevelEnabled:true,bevelThickness:.8,bevelSize:.8,bevelSegments:1}).translate(0,0,-7.5).rotateX(Math.PI/2),[0,c,0]);
      box(g,'rubber',[knee/2,c,15.4],knee-60,11,1.6);
      if(g==='kneeA'){cyl(g,'steel',[0,c+side*8.6,0],7,1.6,Y,18);bolt(g,[knee,c+side*7.4,0],out,4.4);}
      else{cyl(g,'steel',[0,c-side*9.8,0],5,3,Y,6);cyl(g,'steel',[knee,c-side*9.8,0],5,3,Y,6);}
      if(g==='kneeA')cyl(g,'steel',[knee,side*125.8,0],7,1.6,Y,18);
      const bands=g==='kneeB'?[knee-26,knee-60]:[knee-34];
      for(const x of bands)box(g,'tape',[x,c,0],17,17.4,30.4);
      if(side<0){
        // Spiral wrap around the cable that runs up one link and down the next.
        const n=g==='kneeA'?1:-1,z=24.5;
        cyl(g,'rubber',[knee/2,c,z],6.6,knee-70,X,16);
        const turns=26,helix=Array.from({length:turns*10+1},(_,i)=>v([42+i*(knee-84)/(turns*10),c+7*Math.cos(i*tau/10),z+7*Math.sin(i*tau/10)]));
        add(g,'black',new T.TubeGeometry(new T.CatmullRomCurve3(helix),turns*10,1.5,5));
        for(const x of [90,200,310,410])box(g,'wire',[x,c,8.6],3.6,17.6,47.4);
      }
    }
  }
  box('guard','black',[166,-164.5,170],104,27,5);
  for(const x of [124,208])bolt('guard',[x,-164.5,172.5],Z,2.8);
  cyl('rail2','steel',[baseX,-24,baseZ],4,132,Y,6);
  box('rail2','servo',[270,-73,150],40,20,41);box('rail2','servo',[266,26,147],40,20,41);box('rail2','black',[270,-73,172],41,21,3);
  cyl('rail2','steel',[270,12,baseZ],9,8,Y,20);

  // The arm: two black tubes, a block between them and plates that hold the wrist.
  for(const s of [-1,1]){
    box('arm','black',[62,s*22,0],168,13,31);
    box('arm','rubber',[70,s*22,16],130,10,1.4);
    cyl('arm','steel',[0,s*30,0],7,3,Y,18);
    strip('arm',[178,s*27,0],X,Z,100,14);
    bolt('arm',[arm,s*28.2,0],[0,s,0],3.2);
    for(const x of [134,166])bolt('arm',[x,s*28.2,0],[0,s,0],2.6);
    box('arm','tape',[118,s*22,0],16,14.4,32);
  }
  channel('arm',[150,0,-2],Z,X,48,{leg:40,wide:29});
  // The claw. Its zero is the centre of the closed ring; the wrist lies `hand` behind it and `up` below.
  const w=[-hand,0,-up-6];
  const cube=(g,c,l)=>{for(const s of [-1,1]){face(g,[c[0],s*(l/2-1.2),c[2]],X,s>0?back(Z):Z,l,l);face(g,[c[0]+s*(l/2-1.2),0,c[2]],s>0?Y:back(Y),Z,l-5,l);}};
  cube('claw',w,42);cube('claw',[w[0]+45,0,w[2]],42);
  face('claw',[w[0]+22,0,w[2]+20.2],X,Y,85,41);
  cyl('claw','steel',[-hand,0,-up],4,50,Y,6);
  box('claw','servo',[w[0]+26,0,-80],56,21,32);box('claw','label',[w[0]+26,0,-96.3],50,18,.6);box('claw','black',[w[0]+26,0,-94],57,22,2);
  for(const s of [-1,1])for(const x of [w[0]+6,w[0]+50])bolt('claw',[x,s*21,w[2]+(x>-90?9:-9)],[0,s,0],2.6);
  for(const s of [-1,1]){cyl('claw','steel',[-gearX,s*pitch,-26],7,12,Z,18);bolt('claw',[-gearX+31,s*13,w[2]+21.2],Z,2.4);}
  box('claw','black',[-140,0,-46],10,26,24);
  for(const side of [-1,1])finger(add,bolt,side,{pitch,x:gearX});

  // The lift: three grooved slides side by side, leaning 30 degrees, the last one in front.
  const y0=65;
  rail('mast',lean(124.5,y0,317),458,21,26,mast);
  rail('slide1',lean(147.5,y0,308),400,21,26,mast);
  rail('slide2',lean(170.5,y0,308),400,21,26,mast);
  put('slide2','alloy',new T.BoxGeometry(2.4,30,400),lean(182.2,y0,308),mast);
  for(const s of [130,230,330,430,495])cyl('slide2','dark',lean(183.6,y0,s),2,.5,N,10);
  // Guide blocks at the top of the two lower stages, each around the stage it carries.
  for(const [g,n,s,h] of [['slide1',159,480,50],['mast',136,122,38]]){
    for(const d of [-1,1]){
      const holes=[];for(const a of h>40?[-12,0,12]:[-8,8])for(const b of [-16,-5.5,5.5,16])holes.push([a,b,2.5]);
      face(g,lean(n,y0+d*15.6,s),S,d>0?back(N):N,h,40,holes);
      for(const a of [-1,1])cyl(g,'dark',lean(n-14,y0+d*17,s+a*h*.24),2,.5,Y,8);
    }
    box(g,'white',lean(n-11.5,y0,s+h/2-7),2.4,26,14,mast);
  }
  box('mast','alloy',lean(124,y0,86),44,34,8,mast);
  box('mast','alloy',[74,y0,104],34,34,42);
  for(const d of [-1,1])bolt('mast',[91,y0+d*10,108],X,3);
  channel('mast',[-91.5,59,223],Z,back(X),372);
  for(const z of [70,110,380])bolt('mast',[-91.5,34.8,z],back(Y),3);
  box('mast','black',lean(122,82.2,526),20,2.4,24,mast);
  const pulley=(g,x,y,s)=>{cyl(g,'dark',lean(x,y,s),8,5,Y,24);cyl(g,'steel',lean(x,y,s),3,9,Y,12);for(const d of [-3,3])cyl(g,'dark',lean(x,y+d,s),9.6,1,Y,24);};
  pulley('mast',133,86,528);pulley('slide1',155,88,502);box('slide1','black',lean(152,83.4,496),16,2.2,26,mast);
  for(let i=0;i<3;i++)cyl('rope'+i,'wire',[0,0,200],1,400,Z,8);
  wire('mast','wire',[[winch[0]-15,90,winch[2]+6],[-100,88,300],lean(141.6,86,500),lean(141.6,86,528)],1,20,6);
  // Winch: a printed two-step spool on the left, its gearmotor outside it.
  const spool=[[0,-15],[24,-15],[24,-12.5],[17,-11],[17,-1.5],[22,0],[22,2],[13,3.5],[13,11],[20,12.5],[20,15],[0,15]].map(p=>new T.Vector2(...p));
  put('winch','white',new T.LatheGeometry(spool,40),[0,0,0]);
  for(let k=0;k<5;k++){put('winch','wire',new T.TorusGeometry(17.3,.9,6,32).rotateX(Math.PI/2),[0,-9.6+k*1.8,0]);}
  for(let k=0;k<3;k++)bolt('winch',[8*Math.cos(k*tau/3),-15,8*Math.sin(k*tau/3)],back(Y),2);
  box('mast','alloy',[winch[0],118,118],44,2.4,72);cyl('mast','alloy',[winch[0],122,winch[2]],17,6,Y,28);
  // Ring servo on the front stage, its mount beside the slides.
  const P=wrist,at=(n,y,s)=>lean(n,y,s);
  face('slide2',at(186.5,54,384),S,back(Y),92,54);
  channel('slide2',at(178,37,384),S,back(Y),96,{leg:18,wide:44});
  box('slide2','servo',at(178,41,372),30,14,56,mast);
  for(const [n,s] of [[162,345],[194,345],[162,424],[194,424]])bolt('slide2',at(n,28,s),back(Y),2.4);
  // Pole guide: a white fork behind the slides, on a perforated plate from the front stage.
  const plate=new T.Shape([[-67,273],[8,342],[30,316],[-5,271]].map(p=>new T.Vector2(...p)));
  for(let i=0;i<5;i++)for(let k=0;k<4;k++){
    const [x,z]=[-48+i*17+k*8.5,280+i*15.6-k*9.4],r=(i+k)%2?2.2:5;
    if(z<276+r||x>26||(x+2)*.767-(z-271)*.642>-r-2||(z-273)*.736-(x+67)*.677>-r-2)continue;
    const h=new T.Path();h.absarc(x,z,r,0,tau,true);plate.holes.push(h);
  }
  add('slide2','alloy',new T.ExtrudeGeometry(plate,{depth:2.4,bevelEnabled:false,curveSegments:5}).rotateX(Math.PI/2).translate(0,28,0));
  box('slide2','alloy',at(185.6,44,262),3,36,44,mast);
  const gx=P[0]-ring[0],f=new T.Shape(),cx=gx-32,ro=63,ri=47,q=1.42,mid=(ro+ri)/2,at2=(r,a)=>[cx+r*Math.cos(a),C+r*Math.sin(a)];
  f.moveTo(16,C-6);f.lineTo(16,24);f.lineTo(cx+56,27);f.lineTo(...at2(ro,1.15));f.absarc(cx,C,ro,1.15,q,false);
  f.absarc(...at2(mid,q),(ro-ri)/2,q,q+Math.PI,false);f.absarc(cx,C,ri,q,-q,true);f.absarc(...at2(mid,-q),(ro-ri)/2,-q+Math.PI,-q+tau,false);
  f.absarc(cx,C,ro,-q,-.62,false);f.lineTo(cx+84,C-24);f.closePath();
  add('slide2','fork',new T.ExtrudeGeometry(f,{depth:20,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:1,curveSegments:16}).translate(0,0,239));
  for(const x of [-52,-30])bolt('slide2',[x,14,260],Z,2.6);
  box('slide2','alloy',[-42,25.6,262],44,3,12);

  // The ring that carries the turned cone: an open C, on a flat link from the orange servo horn.
  const len=Math.hypot(ring[0],ring[2]),dir=[ring[0]/len,0,ring[2]/len],side=[-dir[2],0,dir[0]];
  cyl('bucket','orange',[0,56,0],20,4,Y,36);
  for(let k=0;k<8;k++)cyl('bucket','dark',[13*Math.cos(k*tau/8),53.8,13*Math.sin(k*tau/8)],1.8,.5,Y,8);
  cyl('bucket','steel',[0,59,0],6,4,Y,16);
  strip('bucket',[dir[0]*len*.5,52.6,dir[2]*len*.5],dir,side,len+26,13);
  for(const k of [-7,9])bolt('bucket',[dir[0]*k,51.4,dir[2]*k],back(Y),2.6);
  ringPlate('bucket','white',[ring[0],0,ring[2]],53,48.4,28,1.04,tau-1.04);
  box('bucket','white',[ring[0],49.6,ring[2]],30,3,27);
  for(const k of [-7,7])bolt('bucket',[ring[0]+dir[0]*k,47.6,ring[2]+dir[2]*k],back(Y),2.4);

  // Black battery tray, the control hub in its cover, connectors and status lights.
  const tray=[-143.5,-8.5];
  for(const s of [-1,1]){box('electronics','black',[tray[0]+s*27.5,tray[1],148],3,115.8,166);box('electronics','black',[tray[0],tray[1]+s*56.4,148],52,3,166);}
  box('electronics','black',[tray[0],tray[1],67],56,113.8,4);rounded('electronics','dark',[tray[0],tray[1]-10,196],40,78,52,6);
  rounded('electronics','black',[56,-70,128],150,92,46,7);
  rounded('electronics','black',[66,-70,176],126,88,50,9);
  rounded('electronics','dark',[66,-70,202],112,74,3,6);
  for(const x of [16,116])for(const y of [-100,-40])bolt('electronics',[x,y,203.5],Z,2.4);
  for(let i=0;i<4;i++){
    box('electronics','white',[-20.6,-100+i*20,137],5,13,9);box('electronics','wire',[-23.3,-100+i*20,137],.6,9,5);
    box('electronics','white',[-20.6,-100+i*20,119],5,13,9);box('electronics','wire',[-23.3,-100+i*20,119],.6,9,5);
  }
  for(let i=0;i<5;i++){box('electronics','edge',[132.4,-104+i*17,128],2,11,8);}
  for(let i=0;i<3;i++)box('electronics','green',[133.2,-92+i*8,190],1,5,3);
  for(let i=0;i<4;i++)box('mast','green',lean(134.6,51.6,150+i*7),4,.8,4,mast);
  // Motor leads, servo leads and the battery cable, bundled in front of the tray as on the robot.
  const leads=[[-112,-1],[-72,-1],[-32,1],[8,1]];
  for(const [i,[x,s]] of leads.entries())for(const [d,c] of [[-3,'red'],[3,'wire']])
    wire('loom',c==='red'?'tape':'wire',[[x+d,s*62,56],[x+d,s*70,74],[x-6+d,s*44+(s>0?-26:0),96],[-52-i*5+d,-30-i*8,122+i*7],[-44+d,-82+i*20,150+i*3],[-25,-100+i*20+d*.6,137]],1.7,30);
  for(const [i,c] of ['lead','orange','tape','lead','wire','orange'].entries())
    wire('loom',c,[[-24,-96+i*12,120],[-44-i*3,-88+i*10,116+i*8],[-60-i*4,-46+i*9,170+i*4],[-34+i*5,-30+i*7,212-i*5],[-6+i*3,6+i*4,176-i*6],[20,22+i*2,118]],1.45,34);
  wire('loom','tape',[[tray[0]+18,-40,222],[-104,-52,229],[-60,-84,214],[-32,-108,158],[-24,-112,128]],2.2,28);
  wire('loom','wire',[[tray[0]+18,-48,222],[-106,-60,226],[-64,-92,206],[-34,-114,150],[-24,-116,126]],2.2,28);
  box('loom','white',[-60,-70,222],16,11,9);

  // Field elements: ribbed cones that nest, and the sprung pole.
  function cone(g){
    const H=coneBase,t=coneTop,wall=3.2;
    const line=[[47,-H],[51,-H],[51,-H+3],[48,-H+4],[48,-H+12],[50.4,-H+13],[50.4,-H+15],[43,-H+16],[25,t-3],[22.6,t],[17,t],[17,t-3],[21.6,t-4],[43-wall,-H+14],[47,-H+2],[47,-H]].map(p=>new T.Vector2(...p));
    put(g,'cone',new T.LatheGeometry(line,56).rotateX(Math.PI/2),[0,0,0]);
    for(let i=0;i<24;i++){const a=i*tau/24;add(g,'cone',new T.BoxGeometry(3,1.6,9).translate(49.2,0,-H+8).rotateZ(a));}
  }
  for(let i=0;i<6;i++)cone('cone'+i);
  cyl('pole','yellow',[poleX,C,(poleH+58)/2],13.3,poleH-58,Z,36);cyl('pole','dark',[poleX,C,poleH+.1],11,.4,Z,28);
  cyl('pole','alloy',[poleX,C,2],46,4,Z,48);
  wire('pole','steel',Array.from({length:8*12+1},(_,i)=>[poleX+10*Math.cos(i*tau/12),C+10*Math.sin(i*tau/12),6+i*54/96]),1.9,96,6);
}
