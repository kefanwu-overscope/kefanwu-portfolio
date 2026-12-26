// Each beat reads its two sentences from the technical record. See tools/education-20270103.
import { RIG, rest, spot } from './education-rig-20270103.js';
import { kitTools } from './education-ink-20270103.js';
import { toolkit } from './project-model-tour-toolkit-20261223.js';
import { U } from './education-frame-20270103.js';

const view=(az,el,x,y,z,w,h)=>{
  const a=az*Math.PI/180,b=el*Math.PI/180;
  return {dir:[Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b)],aim:spot([x,y,z]),span:[w*U,h*U],margin:1.04,lens:10};
};
const whole=view(-29,63,382,-5,0,875,560);
const bench=view(-5,72,88,-24,18,340,254);
const overview=view(0,83,81,1,4,341,200);
const now={...rest};
function beat(id,eyebrow,title,line,duration,hold,path,own,extra={}){
  const index=beats.length, source='caseStudySupplements.education.sections[4].items['+index+']';
  const channels={};
  for(const key of Object.keys(now)){
    const keys=(own[key]||[]).map(k=>k.slice());
    if(!keys.length||keys[0][0]>0)keys.unshift([0,now[key]]);
    if(keys.at(-1)[0]<duration)keys.push([duration,keys.at(-1)[1]]);
    now[key]=keys.at(-1)[1]; channels[key]=keys;
  }
  const start=beats.length?beats.at(-1).camera.path.at(-1):whole;
  const tracks=path.map(([t,v])=>({t,...v}));
  if(index)tracks.unshift({...start,t:.001});
  beats.push({id,eyebrow,title:{text:title,source:source+'.label'},line:{text:line,source:source+'.value'},duration,hold,
    travel:index?[0,.001]:[.12,1.6],caption:[.64,duration-.52],leader:null,pose:[],lines:[],channels,
    camera:{...path[0][1],early:!index,path:tracks},...extra});
}
const beats=[],r=(a,b,x=0,y=1)=>[[a,x],[b,y]],off=(a,b)=>r(a,b,1,0);
const many=(keys,v)=>Object.fromEntries(keys.split(' ').map(k=>[k,v]));
const fittings='fix1 fix2 fixA fixB fixC fixD fixE';
const packets='packet1 packet2 packetA packetB packetC packetD packetE';
const kit='guard front bridge rear controls jack shield';
beat('kit','Kit','An electric guitar kit','I designed and made this kit as part of a team. Students build a playable guitar.',6,3.5,
  [[1.6,whole],[4,view(-22,52,388,0,0,966,480)],[6,bench]],{strung:off(4,4.65),...many(kit+' neck body copper '+packets+' wires frontWire rearWire',off(5.5,5.501)),bags:r(5.5,5.501)});
beat('bags','Fasteners','A bag for each step','Numbers mark the two pickup assemblies. Letters A through E mark the mounting steps.',7,4.6,
  [[.82,overview],[5.85,overview],[7,view(-26,38,110,-3,113,283,241)]],{
    bags:off(6.12,6.14),guard:r(6.12,6.14),front:r(6.12,6.14),
    ...many(fittings,off(1,2)),...many('liftA liftB liftC liftD liftE lift1 lift2',r(5.94,6.08))});
beat('pickups','Pickups','Spring mounts','Mount the neck pickup to the clear pickguard, then the bridge pickup to the bridge.',10,7.6,
  [[1.05,view(-24,44,110,-11,115,279,234)],[2.95,view(-47,25,113,-12,115,271,227)],[4,view(-35,27,108,-8,112,268,227)],[4.84,view(-9,45,60,-8,115,341,227)],[5.46,view(-11,43,60,-8,115,341,227)],[7.9,view(-18,30,74,-7,114,303,202)],[10,view(-6,42,85,-8,71,350,284)]],{
    packet1:r(.04,1.92),lift1:off(1.86,3.12),fix1:r(2.04,3.72),
    bridge:r(4.6,4.62),rear:r(4.6,4.62),packet2:r(4.78,6.65),lift2:off(6.66,7.96),fix2:r(6.86,8.75),
    body:r(9.22,9.24),copper:r(9.22,9.24)});
beat('plates','Body','Two assemblies','Seat the pickguard and tuck in the leads. Start every bridge screw before tightening them.',9,5.8,
  [[2.8,view(-13,43,90,-18,47,341,299)],[5.25,view(16,42,73,-15,41,332,296)],[7.5,view(-12,56,65,-16,29,291,263)],[9,bench]],{
    packetA:r(1.48,2.52),packetB:r(5.6,6.61),
    frontWire:r(2.23,2.76),rearWire:r(5.98,6.52),liftA:off(.4,2.3),fixA:r(2.55,3.87),liftB:off(4.2,6),fixB:r(6.6,8.5)});
beat('controls','Wiring','No soldering','Fit the control panel, secure the jack with its nut and plug in the color-coded leads.',10,7.2,
  [[1.35,view(-8,46,90,-27,73,338,326)],[3.9,view(-5,65,81,-36,26,313,269)],[5.55,view(-21,26,65,-38,5,303,246)],[7.34,view(-9,9,78,-75,0,266,154)],[8.78,view(-4,12,76,-76,-1,253,155)],[10,view(-8,13,79,-58,-35,340,260)]],{
   packetC:r(1.58,2.79),packetD:r(4.85,5.94),
   controls:r(.21,.23),liftC:off(.62,1.69),fixC:r(2.8,3.8),jack:r(3.95,4.6),liftD:off(4.6,5.65),fixD:r(5.94,6.82),
   wires:r(6.6,7.3),plug:[[0,1],[7.45,1],[8.45,0]],shield:r(9.56,9.58)});
beat('neck','Setup','From body to strings','Secure the printed cover. In the second kit, students fit the neck themselves.',9,5.2,
  [[1.5,view(4,28,85,-33,12,319,253)],[3,view(-5,58,84,-25,31,324,275)],[4.1,view(-3,35,139,-14,58,377,307)],[6.3,view(1,34,144,-13,22,347,264)],[8.2,whole],[9,whole]],{
    packetE:r(1.16,2.43),
    liftE:off(.2,1.65),fixE:r(2.45,3.33),liftN:[[0,1],[4.3,1],[5.95,0]],neck:r(3.9,3.92),strung:r(6.55,8.7)});
beat('signal','Signal','From string to jack','The switch selects the pickups. An RC low-pass filter softens high frequencies as the tone knob turns.',9,5.9,
  [[1.7,view(-5,66,99,-43,26,341,344)],[8,view(0,74,95,-43,26,343,342)],[9,bench]],{
    swing:Array.from({length:33},(_,i)=>[1.65+i*.16,Math.sin(i*Math.PI/2)*Math.exp(-i*.055),'steady']),tone:r(4.2,7.3)});
beat('trials','Trials','Too easy, then the right level','The first kit was too easy for ages 8 and 9. We added assembly steps, and the second was the right level for grades 8 and 9.',8,5.5,
  [[1.4,view(-10,64,366,-207,0,1010,758)],[7,view(-10,64,366,-207,0,1010,758)],[8,bench]],{
    strung:off(.05,.58),bed:r(7.86,7.861),...many(kit+' neck '+fittings+' '+packets+' wires frontWire rearWire copper body',off(7.86,7.861))});
beat('print','Printing','A printed body','We 3D printed the PLA body and gray circuit cover. Copper lines the pickup pockets.',7,5.6,
  [[1.15,view(-19,33,92,-3,27,342,278)],[3.45,view(-9,47,89,-2,35,355,302)],[4.55,view(-9,64,87,-20,19,352,286)],[6.6,view(0,74,84,-15,8,312,251)],[7,bench]],{
    nozzle:[[0,0],[.47,1],[3.53,1],[4.05,0]],print:[[0,.015],[3.69,1,'steady']],shield:[[3.72,0],[3.75,1],[6.95,1],[6.97,0]],
    copper:[[4,0],[4.02,1],[6.95,1],[6.97,0]],foil:[[0,1],[4.12,1],[6.55,0,'steady']],
    body:[[0,0],[.05,1],[6.95,1],[6.97,0]],bed:off(6.95,6.97),deck:r(6.95,6.97)});
beat('laser','Cutting','A clear pickguard','We laser cut the acrylic pickguard. It carries the neck pickup, controls and output jack.',7,4,
  [[1,view(4,40,79,-17,55,347,323)],[5,view(-11,48,82,-12,45,346,301)],[6.94,view(-16,31,80,-12,42,359,336)]],{
  deck:off(6.91,6.93),stock:[[.07,0],[.09,1],[6.91,1],[6.93,0]],guard:r(.07,.09),
  laser:[[.3,0],[.87,1],[5.1,1],[5.58,0]],cut:[[.95,0],[5,1,'steady']],liftA:r(5.55,6.94),withdraw:r(5.94,6.93)});
beat('adjust','Adjustment','Ready to play','After students struggled with setup, we adjusted the neck, bridge and pickups before packing.',7,4.35,
  [[1.6,view(-22,37,93,-12,55,364,310)],[3.55,view(-6,23,122,-10,22,308,207)],[4.8,bench],[6.7,whole]],{
  body:r(.05,.7),copper:r(.05,.7),front:r(.75,1.45),lift1:[[0,.065],[3.15,.065],[4.3,0]],...many('bridge rear controls jack shield neck wires frontWire rearWire',r(3.11,3.13)),...many(fittings+' '+packets,r(3.45,3.451)),
  liftA:off(1.6,2.8),strung:r(4.36,5.48),tone:off(1.7,3.2),cut:off(.1,.7),withdraw:off(.1,.7)},{returnHome:[5,6.9]});
// Apply one uniform edit to the timeline, including all camera and channel keys.
for(const b of beats){
  const scale=t=>+(t*.94).toFixed(5);
  b.duration=scale(b.duration); b.hold=scale(b.hold);
  for(const key of ['travel','caption','returnHome'])if(b[key])b[key]=b[key].map(scale);
  for(const p of b.camera.path)p.t=scale(p.t);
  for(const keys of Object.values(b.channels))for(const key of keys)key[0]=scale(key[0]);
}
export const TOUR={key:'education',id:'education-20270103',subject:'guitar kit',title:'Guitar education kit',rig:RIG,sourceMotion:false,toolkit:kitTools(toolkit),parts:{},
  footprint:{x0:.152,x1:.848,y0:.182,y1:.818},
  chapters:[{id:'design',label:'Design',from:0},{id:'fabrication',label:'Fabrication',from:8}],beats};
export default TOUR;
