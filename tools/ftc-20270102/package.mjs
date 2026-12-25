import {writer} from '../seat-mk7-20261224/package.mjs';
import {materialOf} from '../scanner-20261223/slots.mjs';
import {robot} from './parts.mjs';
import {U,transformOf,rest,units} from '../../project-model-tour-ftc-rig-20270102.js';

const finishes={
  black:['#191c20',.45],rubber:['#111316',.78],steel:['#777d85',.31,.77],alloy:['#acaeb0',.42,.65],
  edge:['#42464b',.48,.56],dark:['#42474f',.47,.22],brass:['#ad7430',.38,.53],
  red:['#91030a',.41,.18],white:['#cfc6b5',.57],fork:['#a6a198',.56],label:['#a1a1a0',.55],
  wire:['#211f20',.56],roller:['#e3a40a',.54],yellow:['#dc8500',.5,.04],cone:['#ab050b',.43,.08],
  green:['#14a048',.3],servo:['#626979',.43],tape:['#ae0905',.32]
};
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
  return [...all.values()];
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
  const az=.87,el=.42,x=Math.sin(az),y=-Math.cos(az),z=Math.sin(el),c=Math.cos(el),target=[.32,0,.83];
  const camera={type:'orthographic',position:[x*c,y*c,z].map((a,i)=>a*12+target[i]),target,up:[-x*z,-y*z,c],orthoScale:4.85,sensorFit:'HORIZONTAL',aspect:1.5,fov:39.597755335771296,near:.1,far:100};
  const bounds={min:[-.8,-.78,0],max:[1.85,.78,1.92],size:[2.65,1.56,1.92],center:[.525,0,.96]};
  const manifest={schema:'studio-motion-v1',project:'ftc',coordinates:'blender-z-up',quaternionOrder:'xyzw',colorSpace:'linear',sampleCount:1,duration:8,buffers:{},nodes,camera,bounds:{initial:bounds,motion:bounds},
    materials:Object.entries(finishes).map(([name,[srgb,roughness,metalness=0]])=>({
      ...materialOf({name:'FTC '+name,srgb,roughness,metalness}),
      ...(['red','cone','tape'].includes(name)?{ior:1.22}:{}),
      ...(name==='green'?{emissive:[.012,.64,.086],emissiveIntensity:.65}:{})
    })),
    source:{pipeline:'tools/ftc-20270102/build.mjs',unitsPerMm:U,from:'Assembly photographs, turntable and autonomous run.'},
    limitations:['Illustrative dimensions and rig. The cascade and unseen anchors are schematic.']};
  return {manifest,buffers:{geometry:geometry.bytes(),motion:Buffer.alloc(4),initialMotion:Buffer.alloc(4)},report:{nodes:nodes.length,weight,triangles}};
}
