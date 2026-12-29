// Each beat reads its two sentences from the technical record. See tools/education-20270103.
import { RIG, rest, spot } from './education-rig-20270103.js';
import { kitTools } from './education-ink-20270103.js';
import { toolkit } from './project-model-tour-toolkit-20261223.js';
import { U, bags } from './education-frame-20270103.js';
import { PARTS } from './education-data-20270118.js';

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
// Nothing comes or goes within one picture. A part's channel only says whether it is there; when it changes, the part itself is dissolved: it comes
// up after the change and has gone before it. `on` and `out` are the channel's keys, `come` and `go` the groups' windows.
const on=t=>r(t,t+.001),out=t=>off(t-.001,t);
const come=(groups,a,b)=>({groups:groups.split(' '),in:[a,b]}),go=(groups,a,b)=>({groups:groups.split(' '),out:[a,b]});
// A bag of fasteners stands beside its step until its contents are on their way (education-rig: the packet's first quarter).
const never=[90,91],bagOf={1:0,2:1,A:2,B:3,C:4,D:5,E:6};
const bag=(id,a,b)=>[come(`bag${bagOf[id]} fix${id}${+id?' spring'+id:''}`,a,a+.17*(b-a)),go('bag'+bagOf[id],a+.19*(b-a),a+.35*(b-a))];
const fittings='fix1 fix2 fixA fixB fixC fixD fixE',springs='spring1 spring2';
const packets='packet1 packet2 packetA packetB packetC packetD packetE';
const pouches='bag0 bag1 bag2 bag3 bag4 bag5 bag6';
const kit='guard front bridge rear controls jack shield',laid='wires plugs sockets tails';
beat('kit','Kit','An electric guitar kit','I designed and made this kit as part of a team. Students build a playable guitar.',6,3.5,
  [[1.6,whole],[4,view(-22,52,388,0,0,966,480)],[6,bench]],{strung:off(3.8,4.65),...many(kit+' neck body copper '+packets+' wires frontWire rearWire',out(5.4)),bags:on(5.4),lay:r(5.41,6,0,1)},
  {clear:[go(kit+' neck body copper '+laid,4.95,5.39),...bags.flatMap((id,i)=>{const set=`fix${id}${+id?' spring'+id:''}`;return [come('bag'+i,...(i?never:[5.42,5.8])),{...go(set,4.95,5.39),in:i?never:[5.42,5.8]}]})]});
// The bags are laid down one after another while the camera goes slowly round them.
beat('bags','Fasteners','A bag for each step','Numbers mark the two pickup assemblies. Letters A through E mark the mounting steps.',7,4.6,
  [[.82,overview],[5.75,view(13,68,81,-1,4,341,214)],[7,view(-26,38,110,-3,113,283,241)]],{
    lay:[[0,1],[.1,1],[4.1,7,'steady']],bags:out(6.12),guard:on(6.12),front:on(6.12),
    ...many(fittings,off(1,2)),...many('liftA liftB liftC liftD liftE lift1 lift2',r(5.94,6.08))},
  {clear:[...bags.slice(1).map((id,i)=>come(`bag${i+1} fix${id}${+id?' spring'+id:''}`,.1+i*4/6,.1+i*4/6+.4)),go(pouches+' '+fittings+' '+springs,5.68,6.11),come('guard front',6.13,6.55)]});
beat('pickups','Pickups','Spring mounts','Mount the neck pickup to the clear pickguard, then the bridge pickup to the bridge.',10,7.6,
  [[1.05,view(-24,44,110,-11,115,279,234)],[2.95,view(-47,25,113,-12,115,271,227)],[4,view(-35,27,108,-8,112,268,227)],[4.84,view(-9,45,60,-8,115,341,227)],[5.46,view(-11,43,60,-8,115,341,227)],[7.9,view(-18,30,74,-7,114,303,202)],[10,view(-6,42,85,-8,71,350,284)]],{
    packet1:r(.04,1.92),lift1:off(1.86,3.12),fix1:r(2.04,3.72),
    bridge:on(4.4),rear:on(4.4),packet2:r(4.78,6.65),lift2:off(6.66,7.96),fix2:r(6.86,8.75),
    body:on(9.2),copper:on(9.2)},
  {clear:[...bag('1',.04,1.92),come('bridge rear',4.41,4.85),...bag('2',4.78,6.65),come('body copper',9.21,9.7)]});
beat('plates','Body','Two assemblies','Seat the pickguard and tuck in the leads. Start every bridge screw before tightening them.',9,5.8,
  [[2.8,view(-13,43,90,-18,47,341,299)],[5.25,view(16,42,73,-15,41,332,296)],[7.5,view(-12,56,65,-16,29,291,263)],[9,bench]],{
    packetA:r(1.3,2.52),packetB:r(5.4,6.61),
    frontWire:on(2.3),rearWire:on(6),liftA:off(.4,2.3),fixA:r(2.55,3.87),liftB:off(4.2,6),fixB:r(6.6,8.5)},
  {clear:[...bag('A',1.3,2.52),...bag('B',5.4,6.61),{parts:/^front_(lead|plug)/,in:[2.31,2.7]},{parts:/^rear_(lead|plug)/,in:[6.01,6.4]}]});
beat('controls','Wiring','No soldering','Fit the control panel, secure the jack with its nut and plug in the color-coded leads.',10,7.2,
  [[1.35,view(-8,46,90,-27,73,338,326)],[3.9,view(-5,65,81,-36,26,313,269)],[5.55,view(-21,26,65,-38,5,303,246)],[7.34,view(-9,9,78,-75,0,266,154)],[8.78,view(-4,12,76,-76,-1,253,155)],[10,view(-8,13,79,-58,-35,340,260)]],{
   packetC:r(1.5,2.79),packetD:r(4.65,5.94),
   controls:on(.12),liftC:off(.62,1.69),fixC:r(2.8,3.8),jack:on(3.95),liftD:off(4.6,5.65),fixD:r(5.94,6.82),
   wires:on(6.6),plug:[[0,1],[7.45,1],[8.45,0]],shield:on(9.3)},
  {clear:[come('controls',.13,.56),...bag('C',1.5,2.79),come('jack',3.96,4.4),...bag('D',4.65,5.94),come('sockets tails',6.61,7.05),{parts:/^jack_(lead|plug)/,in:[6.61,7.05]},come('shield',9.31,9.75)]});
beat('neck','Setup','From body to strings','Secure the printed cover. In the second kit, students fit the neck themselves.',9,5.2,
  [[1.5,view(4,28,85,-33,12,319,253)],[3,view(-5,58,84,-25,31,324,275)],[4.1,view(-3,35,139,-14,58,377,307)],[6.3,view(1,34,144,-13,22,347,264)],[8.2,whole],[9,whole]],{
    packetE:r(1.1,2.43),
    liftE:off(.2,1.65),fixE:r(2.45,3.33),liftN:[[0,1],[4.3,1],[5.95,0]],neck:on(3.75),strung:r(6.55,8.7)},
  {clear:[...bag('E',1.1,2.43),come('neck',3.76,4.2)]});
beat('signal','Signal','From string to jack','The switch selects the pickups. An RC low-pass filter softens high frequencies as the tone knob turns.',9,5.9,
  [[1.7,view(-5,66,99,-43,26,341,344)],[8,view(0,74,95,-43,26,343,342)],[9,bench]],{
    swing:Array.from({length:33},(_,i)=>[1.65+i*.16,Math.sin(i*Math.PI/2)*Math.exp(-i*.055),'steady']),tone:r(4.2,7.3)});
beat('trials','Trials','Too easy, then the right level','The first kit was too easy for ages 8 and 9. We added assembly steps.',8,5.5,
  [[1.4,view(-10,64,366,-207,0,1010,758)],[6.9,view(-3,59,366,-207,0,1010,758)],[8,bench]],{
    strung:off(.05,1.35),bed:on(7.45),...many(kit+' neck '+fittings+' '+packets+' wires frontWire rearWire copper body',out(7.45))},
  {clear:[go(kit+' neck copper body '+laid+' '+fittings+' '+springs,7,7.44),come('bed',7.46,7.9)]});
beat('print','Printing','A printed body','We 3D printed the PLA body and gray circuit cover. Copper lines the pickup pockets.',7,5.6,
  [[1.15,view(-19,33,92,-3,27,342,278)],[3.45,view(-9,47,89,-2,35,355,302)],[4.55,view(-9,64,87,-20,19,352,286)],[6.6,view(0,74,84,-15,8,312,251)],[7,bench]],{
    nozzle:[[0,0],[.47,1],[3.53,1],[4.05,0]],print:[[0,.015],[3.69,1,'steady']],shield:[...on(3.72),...out(6.86)],
    copper:[...on(4),...out(6.86)],foil:[[0,1],[4.12,1],[6.55,0,'steady']],
    body:[...on(.05),...out(6.86)],bed:out(6.86),deck:on(6.86)},
  {clear:[come('nozzle rail',.02,.36),go('nozzle rail',3.6,3.98),come('body',.06,.3),come('fill',.4,.7),go('fill',1.5,1.84),come('shield',3.73,4.1),
    ...Array.from({length:10},(_,i)=>({parts:[`foil_${i}`],in:[4.12+2.43*i/11,4.3+2.43*i/11]})),go('body copper shield bed',6.45,6.85),come('honey',6.87,7.3)]});
beat('laser','Cutting','A clear pickguard','We laser cut the acrylic pickguard. It carries the neck pickup, controls and output jack.',7,4,
  [[1,view(4,40,79,-17,55,347,323)],[5,view(-11,48,82,-12,45,346,301)],[6.94,view(-16,31,80,-12,42,359,336)]],{
  deck:out(6.95),stock:[...on(.07),...out(6.95)],guard:on(.07),
  laser:[[.3,0],[.87,1],[5.1,1],[5.58,0]],cut:[[.95,0],[5,1,'steady']],liftA:r(5.55,6.94),withdraw:r(5.94,6.93)},
  {clear:[come('honey',-.13,.3),come('guard stock',.08,.5),come('laser',.31,.7),go('laser',5.15,5.52),go('honey stock',6.5,6.94)]});
beat('adjust','Adjustment','Ready to play','After students struggled with setup, we adjusted the neck, bridge and pickups before packing.',7,4.35,
  [[1.6,view(-22,37,93,-12,55,364,310)],[3.55,view(-6,23,122,-10,22,308,207)],[4.8,bench],[6.7,whole]],{
  body:on(.05),copper:on(.05),front:on(.75),lift1:[[0,.065],[3.15,.065],[4.3,0]],...many('bridge rear controls jack shield neck wires frontWire rearWire '+fittings+' '+packets,on(3.05)),
  liftA:off(1.6,2.8),strung:r(4.36,5.6),tone:off(1.7,3.2),cut:off(.1,.7),withdraw:off(.1,.7)},
  {returnHome:[5,6.9],clear:[come('body copper',.06,.5),come('front',.76,1.2),come('bridge rear controls jack shield neck '+laid+' '+fittings+' '+springs,3.06,3.55)]});
// The windows name groups or parts: the package's own list gives the parts of each.
const clearing=({groups,parts,...own})=>({parts:Object.entries(PARTS).flatMap(([group,names])=>groups?.includes(group)?names:Array.isArray(parts)?names.filter(n=>parts.includes(n)):parts?names.filter(n=>parts.test(n)):[]),...own,...(own.out?{}:{out:[-.2,-.1]}),dissolve:true});
for(const b of beats)if(b.clear)b.clear=b.clear.map(clearing);
// Apply one uniform edit to the timeline, including all camera and channel keys.
for(const b of beats){
  const scale=t=>+(t*.94).toFixed(5);
  b.duration=scale(b.duration); b.hold=scale(b.hold);
  for(const key of ['travel','caption','returnHome'])if(b[key])b[key]=b[key].map(scale);
  for(const own of b.clear||[])for(const key of ['out','in'])if(own[key])own[key]=own[key].map(scale);
  for(const p of b.camera.path)p.t=scale(p.t);
  for(const keys of Object.values(b.channels))for(const key of keys)key[0]=scale(key[0]);
}
export const TOUR={key:'education',id:'education-20270103',subject:'guitar kit',title:'Guitar education kit',rig:RIG,sourceMotion:false,toolkit:kitTools(toolkit),parts:{},
  footprint:{x0:.152,x1:.848,y0:.182,y1:.818},
  chapters:[{id:'design',label:'Design',from:0},{id:'fabrication',label:'Fabrication',from:8}],beats};
export default TOUR;
