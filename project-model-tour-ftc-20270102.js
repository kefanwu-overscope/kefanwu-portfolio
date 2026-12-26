import { RIG, RESTING, at, lean, handX, handZ, poleX, poleH, stackX, U } from './project-model-tour-ftc-rig-20270102.js';
import { toolkit } from './project-model-tour-toolkit-20261223.js';
import { timing } from './project-model-tour-ftc-live-20270102.js';

const word = text => ({text, source:'FTC build photographs and autonomous run'});
const sight=(az,el,point,width,height)=>{
  const a=az*Math.PI/180,b=el*Math.PI/180;
  return {dir:[Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b)], aim:at(...point),span:[width*U,height*U],margin:1.04,lens:10};
};
// These small local callouts ride a particular part. Offsets in screen px
// point outwards from its silhouette, independent of the text column.
const link=(name,point,text,dx,dy,start,end,phone)=>({name,point:at(...point),text,dx,dy,start,end,phone});
const now={...RESTING};
function shot(id,eyebrow,title,line,duration,camera,changes={},leader=null,hold=.56){
  const channels={};
  for(const key of RIG.channels){
    const points=[...(changes[key]||[])];
    if(!points.length||points[0][0]>0)points.unshift([0,now[key]]);
    if(points.at(-1)[0]<duration)points.push([duration,points.at(-1)[1]]);
    channels[key]=points;now[key]=points.at(-1)[1];
  }
  return {id,eyebrow,title:word(title),line:word(line),duration,travel:[0,1.05],caption:[.65,duration-.33],hold:duration*hold,
    camera,channels,leader:null,callout:leader,pose:[],lines:[]};
}
const all={...sight(-14,14,[345,0,490],1560,1090),margin:1,lens:0,
  phone:{...sight(-52,22,[345,0,430],1270,1150),margin:.995,lens:0}};
const low={aim:at(345,0,395),span:[1560*U,890*U]};
const near={aim:at(190,0,268),span:[930*U,620*U]};
const whole=sight(43,21,[190,0,262],930,700);
const design=[
  shot('score','Scoring','From stack to pole','The team’s robot collects, transfers, lifts and places a cone.',8.5,{...all,path:[
      {t:0,...all,...near,hold:.35},
      {t:1.75,...all,...low,hold:2.2},
      {t:5.79,...all,hold:1.12},
      {t:8.47,...all,...low}]},
    {stack:[[0,0],[.25,1],[8.34,1],[8.5,0]],field:[[.8,0],[1.3,1],[7.4,1],[7.95,0]],phase:[[1.1,0],[8.33,1,'steady']]}),
  shot('reach','Reach','A stationary chassis','The black links unfold as the horizontal slides extend.',5.6,sight(6,16,[405,0,262],1330,640),
    {phase:[[0,0],[1.18,0],[5.12,.14,'steady']],noPole:[[0,1]],field:[[1,0],[1.4,1]],links:[[4.98,0],[5.57,1]]},link('kneeB_black',[130,-126,14],'Folding link',26,-36,1.42,4.94,[8,-34])),
  shot('grip','Intake','Two geared fingers','One servo turns the gears in opposite directions to close the claw.',5.8,sight(-38,48,[stackX-48,0,95],290,250),
    {isolate:[[0,0],[.57,1],[5.4,1]],phase:[[1.4,.14],[4.4,.213,'steady']]},link('jaw1_white',[107,16,10],'Finger',-36,-27,2.16,5.21,[-24,-16])),
  shot('exchange','Transfer','The handoff','The arm turns the cone over into the ring on the lift. Then the claw opens.',7.6,
    {...sight(20,19,[150,0,300],800,600),path:[
      {t:0,...sight(11,17,[400,0,262],1340,650)},
      {t:2.21,...sight(10,15,[392,0,272],1320,660)},
      {t:3.55,...sight(10,15,[300,0,322],1130,680)},
      {t:5.25,...sight(26,19,[handX+5,0,handZ+38],470,400)},
      {t:7.6,...sight(38,24,[handX+5,0,handZ+45],490,410)}]},
    {isolate:[[0,1],[.55,1],[1.04,0]],phase:[[1,.213],[5.1,.442,'steady'],[7.28,.531,'steady']]},link('claw_servo',[-87,-11,-86],'Servo',26,-26,5.14,6.88),.75),
  shot('cascade','Lift','A string-driven slide','The winch pulls the first stage. A return line over its pulley lifts the next.',6.6,
    {...sight(200,14,[-150,60,470],820,1080),path:[
      {t:0,...sight(198,24,[-70,80,240],600,450),hold:.9},
      {t:2.6,...sight(206,20,[-90,60,300],640,620)},
      {t:5.2,...sight(200,13,[-150,40,500],800,1130),phone:sight(228,14,[20,40,495],1010,1130)}]},
    {noPole:[[5.44,1],[6.34,0]],panels:[[.05,0],[.75,1],[2.6,1],[3.4,0]],phase:[[1.45,.531],[5.8,.69,'steady']]},link('slide1_dark',lean(155,92,502),'Pulley',-39,-10,1.86,3.83),.45),
  shot('turn','Deposit','Over the pole','The ring turns the cone upright over the pole. The cone slides out as the lift comes down.',6.5,
    {...sight(17,14,[poleX+80,0,poleH+30],600,540),path:[
      {t:0,...sight(11,17,[poleX+130,0,poleH-10],660,640)},
      {t:3.85,...sight(30,10,[poleX+70,0,poleH+35],560,520)},
      {t:6.4,...all}]},
    {links:[[.12,1],[1,0]],phase:[[1,.69],[3.8,.806,'steady'],[6.36,1,'steady']],field:[[5.85,1],[6.43,0]]},null,.5),
  shot('drive','Drivetrain','Mecanum drive','Each motor drives a mecanum wheel through a toothed belt.',5.6,
    {...sight(22,43,[20,0,50],640,560),path:[{t:0,...sight(12,64,[20,0,48],640,580)},{t:5.5,...sight(31,32,[20,0,48],650,520)}]},{drive:[[.15,0],[.86,1]],panels:[[.23,0],[.89,1]],spin:[[1.1,0],[4.86,-6.283185307179586]]},link('wheelFR_steel',[171,-190,48],'Wheel',57,14,1.14,4.93,[30,16])),
  shot('run','Autonomous','Six cones in about 25 seconds','Each mark is a release counted in one autonomous run.',25.9,
    {...all,aim:at(345,0,470),span:[1560*U,1150*U],phone:{...all.phone,legendBand:'bottom'}},
    {drive:[[.12,1],[.86,0]],phase:[[0,0]],spin:[[0,0]],panels:[[.1,1],[.7,0]],sequence:[[.01,0],[.81,1],[25.73,1],[25.89,0]],
      field:[[.8,0],[1.2,1],[24.9,1],[25.65,0]],reel:[[.85,0],[25.495,24.645,'steady']]},null,.49)
];
const fabrication=[
  shot('base','Chassis','Channels and motors','The team mounted the gearmotors side by side between aluminum channels.',5.7,sight(32,50,[15,0,55],660,570),
    {build:[[.01,0],[1.25,7],[2,7],[4.94,5,'steady']]},link('motors_label',[8,20,66],'Motor',39,8,3.12,5.13,[18,0]),.62),
  shot('rails','Assembly','Linkage and lift','The intake slides run along the chassis. The lift slides sit at an angle.',5.6,
    {...sight(29,22,[170,0,240],930,700),path:[
      {t:0,...sight(27,42,[15,0,112],720,600)},
      {t:2.4,...sight(13,40,[80,0,230],880,700)},
      {t:4.67,...sight(6,51,[395,0,190],1340,760)}]},
    {build:[[0,5],[2.21,3.65,'steady'],[2.65,3.35],[3.79,3],[4.73,2.59,'steady']],phase:[[2.92,0],[4.23,.126]]},link('rail2_steel',[60,-151,148],'Slide',0,37,3.93,5.33,[0,24]),.82),
  {...shot('finish','Integration','Ready to score','The claws, lift and drivetrain work together through each cycle.',5.6,
    whole,{phase:[[0,.126],[1.04,0]],build:[[.15,2.59],[3.98,0,'steady']],reel:[[0,0]]}),returnHome:[4.24,5.52]}
];
export const TOUR={
  key:'ftc',id:'ftc-20270102',subject:'robot',title:'FTC robot',sourceMotion:false,rig:RIG,toolkit:timing(toolkit),parts:{},
  footprint:{x0:.13,x1:.87,y0:.09,y1:.91},
  chapters:[{id:'design',label:'Design',from:0},{id:'fabrication',label:'Fabrication',from:design.length}],
  beats:[...design,...fabrication]
};
export default TOUR;
