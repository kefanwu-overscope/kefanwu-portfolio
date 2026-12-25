import * as T from '../../vendor/three/0.185.0/build/three.module.js';

// The repeating cell on the web and both returns. Keep the central bore,
// eight satellite bores and the staggered rows at the seams of the cells.
// Layout in drawing units, inferred from the base and claw close-ups.
export function pattern(length,width,keep=[],pitch=32){
  const holes=[...keep],n=Math.floor((length+1)/pitch);
  function hole(x,y,r){
    if(Math.abs(x)+r>length/2-.8||Math.abs(y)+r>width/2-.8)return;
    if(!holes.some(([a,b,c])=>(x-a)**2+(y-b)**2<(r+c+1)**2))holes.push([x,y,r]);
  }
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*pitch;
    hole(x,0,6.65);
    for(let k=0;k<8;k++)hole(x+11.3*Math.cos(k*Math.PI/4),11.3*Math.sin(k*Math.PI/4),1.94);
    for(const d of [-1,1]){
      for(const y of [-12,-4,4,12])hole(x+16*d,y,1.88);
      for(const a of [-12,-4,4,12])hole(x+a,16*d,1.88);
      for(const a of [-8,0,8,16])hole(x+a,23*d,1.94);
    }
  }
  return holes;
}

// Indexed skins, separate bore walls so even the small cut-outs have a
// shaded interior in the white studio. No alpha maps or camera-specific LOD.
export function perforated(emit,group,centre,u,v,w,h,t,holes){
  const point=(x,y,z)=>[0,1,2].map(i=>centre[i]+u[i]*x+v[i]*y+normal[i]*z);
  const normal=new T.Vector3().crossVectors(new T.Vector3(...u),new T.Vector3(...v)).toArray();
  const rect=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,y])=>new T.Vector2(x/2,y/2));
  const loops=holes.map(([x,y,r])=>{
    const n=r>3?20:10;
    return Array.from({length:n},(_,i)=>new T.Vector2(x+r*Math.cos(i*2*Math.PI/n),y-r*Math.sin(i*2*Math.PI/n)));
  });
  const faces=T.ShapeUtils.triangulateShape(rect,loops),points=[rect,...loops].flat(),N=points.length;
  const pos=[],index=[];
  for(const z of [-t/2,t/2])for(const {x,y} of points)pos.push(...point(x,y,z));
  for(const [a,b,c] of faces)index.push(c,b,a,a+N,b+N,c+N);
  function send(slot,p,i){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();
    emit(group,slot,g);
  }
  send('alloy',pos,index);
  const walls=[],sides=[];
  for(const line of [rect,...loops]){
    const start=walls.length/3;
    for(let k=0;k<line.length;k++){
      const {x,y}=line[k],a=start+2*k,b=start+2*((k+1)%line.length);
      walls.push(...point(x,y,-t/2),...point(x,y,t/2));
      sides.push(a,b,b+1,a,b+1,a+1);
    }
  }
  send('edge',walls,sides);
}
