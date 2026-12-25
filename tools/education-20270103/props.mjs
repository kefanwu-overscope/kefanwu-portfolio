// Teaching props. All meshes are built into the package, including the cells,
// folds and perforations. Only their rigid placements change on stage.
import {block,circle,cylinder,extrude,frame,join,lathe,map,move,place,ring,roundedRect,through,tube} from '../scanner-20261223/mesh.mjs';
import {TOP} from '../../education-frame-20270103.js';
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const pipe=(points,r)=>tube(through(points,5),r,10);
const face=(shape,x,y,z)=>place(shape,[x,y,z],frame([0,-1,0]));
const axle=(shape,x,y,z)=>place(shape,[x,y,z],frame([1,0,0]));
export function props(put){
  // Pouches in their own frame. Bow the faces over the parts and pinch the margin.
  for(let i=0;i<7;i++){
    const g='bag'+i;
    const skin={position:[],index:[]};
    const n=12,m=16;
    for(let j=0;j<=m;j++)for(let k=0;k<=n;k++){
      const x=54*(k/n-.5),y=72*(j/m-.5),u=Math.min(1,(27-Math.abs(x))/7,(36-Math.abs(y))/5);
      const ripple=Math.sin(k*9+j*1.6+i)*.39+Math.cos(k*4-j*2.7)*.32;
      skin.position.push(x+.62*ripple,y+.63*ripple,1.1+u*6.8+ripple);
      if(j<m&&k<n){const a=j*(n+1)+k;skin.index.push(a,a+1,a+n+2,a,a+n+2,a+n+1);}
    }
    put(g+'_film',g,'pouch',join(skin,block([-27,-36,0],[27,36,.42],1.1,.1)));
    put(g+'_zip',g,'zip',join(
      ...[26,29].map(y=>block([-27,y,7.84],[27,y+1.4,8.98],.35,.28)),
      ...[-26.6,26.6].map(x=>tube([[x,-35,.74],[x,35,.74]],.48,5)),
      ...[-35.6,35.6].map(y=>tube([[-26,y,.73],[26,y,.73]],.5,5))));
    put(g+'_folds',g,'zip',join(range(7,j=>{
      const sign=j%2?1:-1,y=-30+8*j+Math.sin(j+i)*2.5;
      return tube([[sign*26,y,1.8],[sign*23,y+1.2,5.4],[sign*(17+Math.sin(i+j)*3),y+4.2,8.05]],.23,4);
    })));
    put(g+'_paper',g,'label',block([-16,1,8.7],[16,22,9.08],.6,.14));
  }
  // Print surface and an exposed layer of alternating infill.
  put('print_bed','bed','plate',block([-55,-128,-27.4],[234,89,-22.32],5,1));
  put('bed_edge','bed','graphite',block([-57,-130,-32],[236,91,-27.45],5,1));
  const grid=[];
  for(const sign of [-1,1])for(let i=-4;i<19;i++){
    const x=i*12, y0=Math.max(-53,5-x), y1=Math.min(53,168-x);
    if(y0>=y1)continue;
    grid.push(tube([[x+y0,sign*y0,0],[x+y1,sign*y1,0]],.63,5));
  }
  put('infill','fill','fill',join(grid));
  put('print_tip','nozzle','brass',lathe([[0,0],[.62,0],[3.2,4],[3.2,5],[4.6,5],[4.6,8],[3.1,8],[3.1,12],[0,12]],6));
  put('heat_block','nozzle','alloy',join(block([-9,-8,10],[10,9,21],1,.6),
    range(9,i=>cylinder(11,23+i*2.5,24+i*2.5,30,.27)),cylinder(5.5,21,49,20),
    block([-18,-13,48],[18,16,53],2,.6)));
  put('slide','rail','alloy',join(block([-143,24,48],[143,40,66],1,.7),block([-143,20,52],[143,24,62],.4,.2),
    range(19,i=>face(cylinder(1.55,0,1.1,10),-135+i*15,20,57))));
  put('extruder','nozzle','graphite',join(block([-20,-15,53],[20,17,75],2,1),
    block([-18,15,40],[18,18,71],1,.4),
    ...[-1,1].map(d=>block([d*15-2,-16,22],[d*15+2,13,49],1,.45))));
  put('cartridge','nozzle','brass',axle(cylinder(2.55,-10,12,18),0,0,15));
  put('fan_frame','nozzle','black',face(extrude(roundedRect(-18,-18,18,18,3),[circle(0,0,15.6,32)],0,8,.55),0,-14,40));
  const vanes=range(9,i=>{
    const a=i*2*Math.PI/9,c=Math.cos(a),s=Math.sin(a);
    return map(extrude([[4,0],[9,-2],[14,-.5],[15,3],[13,6],[8,4],[4,2]],[],1,2,.22),([x,y,z])=>[x*c-y*s,x*s+y*c,z+y*.25]);
  });
  put('fan','nozzle','graphite',face(join(vanes,cylinder(6,0,6,24,.5)),0,-16,40));
  put('fan_trim','nozzle','steel',join(face(cylinder(4,0,1,20,.25),0,-22,40),
    [-14,14].flatMap(x=>[-14,14].map(z=>face(cylinder(1.65,0,1.2,10,.2),x,-22,40+z)))));
  put('loom','nozzle','black',join(pipe([[8,2,74],[9,3,87],[26,7,101],[51,14,103],[83,34,92],[110,59,94],[123,82,111],[151,94,198]],3),
    pipe([[10,0,15],[24,1,18],[23,6,41],[17,4,59]],1.4),
    pipe([[10,3,15],[20,6,19],[22,10,39],[16,11,58]],1.15)));
  put('feed','nozzle','white',pipe([[-7,1,74],[-7,2,88],[-11,7,109],[-32,13,144]],1.65));
  // A dark honeycomb of shared edges, below the sheet.
  const cells=[], r=5.6, dy=Math.sqrt(3)*r;
  for(let i=0;i<29;i++)for(let j=0;j<21;j++){
    const x=-48+i*r*1.5,y=-122+dy*(j+.5*(i%2));
    const points=range(4,k=>[x+r*Math.cos(k*Math.PI/3),y+r*Math.sin(k*Math.PI/3)]);
    for(let k=0;k<3;k++){
      const a=points[k],b=points[k+1];
      cells.push([a[0],a[1],TOP-.24],[b[0],b[1],TOP-.24],[a[0]+.34*(a[1]-b[1])/r,a[1]+.34*(b[0]-a[0])/r,TOP-.24]);
    }
  }
  const honey={position:[],index:[]};
  for(let i=0;i<cells.length;i+=3){
    const [a,b,c]=cells.slice(i,i+3),n=honey.position.length/3;
    honey.position.push(...a,...b,...c,b[0]+c[0]-a[0],b[1]+c[1]-a[1],a[2]);
    honey.index.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  put('honeycomb','honey','alloy',honey);
  put('laser_table','honey','graphite',block([-59,-135,TOP-9],[205,92,TOP-1],3,1));
  put('table_frame','honey','black',extrude(roundedRect(-60,-136,206,93,4),[roundedRect(-54,-130,200,87,2)],TOP-9,TOP-.3,.6));
  put('laser_head','laser','black',join(lathe([[0,7],[1.8,7],[8,24],[10,27],[10,34],[0,34]],32),
    cylinder(13,45,64,36,.65),cylinder(14,74,83,36,.8)));
  put('lens_tube','laser','chrome',join(cylinder(10,34,76,40,.3),
    range(3,i=>cylinder(11,31+i*2,32+i*2,36,.2)),cylinder(11,82,99,32,.5)));
  put('laser_mount','laser','graphite',join(block([-21,13,41],[21,28,93],2,.55),block([-18,7,57],[18,15,77],1,.5),
    block([-17,-4,48],[-12,13,62],1,.4)));
  put('focus','laser','brass',join(block([-17,-3,1],[-15,2,53],.4,.22),block([-17,-3,1],[-11,2,2.2],.35,.2),
    axle(cylinder(3,6,14,6),0,0,24),face(cylinder(2.5,0,3,14),-15,-4,55)));
  put('air_hose','laser','black',pipe([[14,0,24],[23,0,27],[30,3,40],[29,8,62],[23,17,83],[34,29,109],[70,39,130],[99,56,212]],2.1));
  put('laser_point','beam','cut',join(cylinder(.29,0,7,10),cylinder(.92,0,.48,14)));
}
