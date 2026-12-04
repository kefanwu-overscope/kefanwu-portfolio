// card-motion-20261203 frame renderer: a parametrised copy of tools/white-studio/export.js. Same
// createStudioInspector options (transparentBackground:false, backgroundColor:0xffffff, quality:'high'), the
// same capture() (opaque white 2D canvas, drawImage, WebP .87 up to 1280 px wide, .94 above), the same
// reset({camera:true}) + setProgress(0) before the covers, and the same fixed source camera for every frame.
// Differences: one project per run, read from a plan (plans/<key>.json: its source manifest and the progress
// of every frame); the frames are handed to the driver (render.cjs, window.__save) instead of POSTed; only
// the requested sizes are rendered. No pixel filtering and no camera change.
import {createStudioInspector} from '/studio-inspector.js';
const canvas=document.querySelector('canvas'),status=document.querySelector('#status');
const q=new URLSearchParams(location.search);
const plan=await(await fetch(q.get('plan'))).json();
const key=plan.key,progress=plan.progress,frames=progress.length;
const sizes=(q.get('sizes')||'sd').split(','),covers=(q.get('covers')||'').split(',').filter(Boolean).map(Number);
const lossless=q.get('lossless')==='1';
// The published source when the plan names none (a pure re-timing of the published motion).
const inspector=createStudioInspector({canvas,transparentBackground:false,backgroundColor:0xffffff,quality:'high',
 onStatus:(st)=>{window.__lastStatus=st;},derivativeFrames:plan.derivativeFrames===true,...(plan.source?{manifestUrl:()=>plan.source}:{})});
const output=document.createElement('canvas'),ctx=output.getContext('2d',{alpha:false});
const b64=async(blob)=>{const buf=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));return btoa(s);};
async function capture(width,height){
 canvas.style.width=`${width/Math.min(devicePixelRatio||1,2)}px`;
 canvas.style.height=`${height/Math.min(devicePixelRatio||1,2)}px`;
 output.width=width;output.height=height;inspector.resize();
 await new Promise((resolve,reject)=>requestAnimationFrame(()=>{try{
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);ctx.drawImage(canvas,0,0,width,height);resolve();
 }catch(error){reject(error);}}));
 const blob=await new Promise(resolve=>lossless?output.toBlob(resolve,'image/png'):output.toBlob(resolve,'image/webp',width>1280?.94:.87));
 if(!blob)throw new Error('Encoding failed');return blob;
}
window.__run=async()=>{
 const t0=performance.now(),times=[];
 canvas.style.width='900px';canvas.style.height='600px';
 const loaded=await inspector.selectProject(key);if(!loaded)throw new Error('Model missing '+key+' '+JSON.stringify(window.__lastStatus,(k,v)=>v instanceof Error?String(v.stack||v):v).slice(0,800));
 await loaded.whenMotionReady;if(!inspector.getState().motionReady)throw new Error('Motion missing '+key);
 inspector.reset({camera:true});inspector.setProgress(0);
 const loadMs=performance.now()-t0;
 for(const width of covers){const blob=await capture(width,width*2/3);await window.__save(`cover-${width}.webp`,await b64(blob));}
 const from=Number(q.get('from')||0),to=Number(q.get('to')??(frames-1)),ext=lossless?'png':'webp';
 canvas.style.width='640px';canvas.style.height='427px';inspector.resize();
 for(let i=from;i<=to;i++){
  const s=performance.now();
  inspector.setProgress(progress[i]);
  const name=String(i).padStart(frames>100?3:2,'0');
  if(sizes.includes('sd'))await window.__save(`sd/${name}.${ext}`,await b64(await capture(640,427)));
  if(sizes.includes('hd'))await window.__save(`hd/${name}.${ext}`,await b64(await capture(1280,854)));
  times.push(performance.now()-s);
  if(i%10===0)status.textContent=`${key} ${i}/${to}`;
 }
 const state=inspector.getState();
 return {key,frames,from,to,plan:q.get('plan'),source:plan.source||'/assets/studio-motion/index.json',derivativeFrames:plan.derivativeFrames===true,loadMs,frameMs:times,totalMs:performance.now()-t0,camera:state.camera,
  renderer:(()=>{const g=document.createElement('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER);})()};
};
window.__ready=true;
