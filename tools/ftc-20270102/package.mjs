import {writer} from '../seat-mk7-20261224/package.mjs';
import {materialOf} from '../scanner-20261223/slots.mjs';
import {robot} from './parts.mjs';
import {finishes} from './finishes.mjs';
import {U,transformOf,rest,units} from '../../project-model-tour-ftc-rig-20270102.js';

export function parts(){
  const all=new Map();
  robot((group,slot,geom)=>{
    const name=group+'_'+slot;
    if(!finishes[slot])throw Error(name);
    if(!all.has(name))all.set(name,{name,slot,group,position:[],normal:[],index:[]});
    const a=all.get(name),start=a.position.length/3;
    if(!geom.attributes.normal)geom.computeVertexNormals();
    for(const k of ['position','normal'])for(const n of geom.attributes[k].array)a[k].push(n);
    if(geom.index)for(const i of geom.index.array)a.index.push(i+start);
    else for(let i=0;i<geom.attributes.position.count;i++)a.index.push(start+i);
  });
  for(const part of all.values())if(['alloy','slide'].includes(part.slot))sway(part);
  return [...all.values()];
}
// A flat face with one normal mirrors one spot of the room: one even grey, like paint. Drawn and folded aluminium is never that
// flat, and in the photographs a soft run from dark to light lies along every channel and slide. So the shading normals (not the
// shape) lean by a few degrees, slowly, over about 40 cm.
function sway({position:p,normal:n}){
  const lean=(at,length,from)=>.16*Math.sin(Math.PI*2*(at/length+from));
  for(let i=0;i<p.length;i+=3){
    const [x,y,z]=p.slice(i,i+3),t=[lean(x+.3*z,410,.1),lean(y-.2*x,370,.35),lean(z+.25*y,430,.6)],d=t[0]*n[i]+t[1]*n[i+1]+t[2]*n[i+2];
    const m=t.map((k,j)=>n[i+j]+k-d*n[i+j]),l=Math.hypot(...m);
    for(let j=0;j<3;j++)n[i+j]=m[j]/l;
  }
}
export function manifestOf(){
  const nodes=[],geometry=writer(),weight={};
  let triangles=0;
  for(const part of parts()){
    const {name,slot,group,position,normal,index}=part;
    if(!position.every(Number.isFinite)||!normal.every(Number.isFinite))throw Error(name);
    const placed=transformOf(group,rest),visible=!!units[group];
    const materialIndices=[Object.keys(finishes).indexOf(slot)];
    nodes.push({name,group,visible,framed:visible,materialIndices,
      geometry:{groups:[{start:0,count:index.length,materialIndex:0}],position:geometry.vectors(position.map(n=>n*U)),normal:geometry.vectors(normal,4095),index:geometry.index(index,position.length/3)},
      transform:{position:placed.position,quaternion:placed.quaternion,scale:placed.scale||[1,1,1]},tracks:{},initialTracks:{}});
    weight[name]=index.length/3;triangles+=weight[name];
  }
  const az=.87,el=.42,x=Math.sin(az),y=-Math.cos(az),z=Math.sin(el),c=Math.cos(el),target=[-.112,.327,.664];
  const camera={type:'orthographic',position:[x*c,y*c,z].map((a,i)=>a*12+target[i]),target,up:[-x*z,-y*z,c],orthoScale:4.1,sensorFit:'HORIZONTAL',aspect:1.5,fov:39.597755335771296,near:.1,far:100};
  const bounds={min:[-.73,-.73,0],max:[1.98,.73,1.71],size:[2.71,1.46,1.71],center:[.625,0,.855]};
  const manifest={schema:'studio-motion-v1',project:'ftc',coordinates:'blender-z-up',quaternionOrder:'xyzw',colorSpace:'linear',sampleCount:1,duration:8,buffers:{},nodes,camera,bounds:{initial:bounds,motion:bounds},
    materials:Object.entries(finishes).map(([name,[srgb,roughness,metalness=0]])=>({
      ...materialOf({name:'FTC '+name,srgb,roughness,metalness}),
      ...(['red','cone','tape'].includes(name)?{ior:1.22}:{}),
      // (tape and sheet seen along their face mirrored the white page and went pink)
      ...(['red','tape'].includes(name)?{finish:{specular:.35}}:{}),
      ...(name==='green'?{emissive:[.012,.64,.086],emissiveIntensity:.65}:{})
    })),
    source:{pipeline:'tools/ftc-20270102/build.mjs',unitsPerMm:U,from:'Sizes measured on the team\'s CAD turntable; colours, covers, tape and wiring from the build photographs and the autonomous run.'},
    limitations:['Reconstruction. Measured to a few millimetres where the turntable shows the part; the string path, wiring, hidden fasteners and gear tooth counts are schematic.']};
  return {manifest,buffers:{geometry:geometry.bytes(),motion:Buffer.alloc(4),initialMotion:Buffer.alloc(4)},report:{nodes:nodes.length,weight,triangles}};
}
