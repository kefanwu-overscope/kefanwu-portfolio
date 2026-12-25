import { RIG, RESTING, at, wrist, handX, handZ, poleX, poleH, stackX, U } from './project-model-tour-ftc-rig-20270102.js';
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
const all={...sight(-14,14,[115,0,420],1284,972),margin:1,lens:0,
  phone:{...sight(-43,22,[117,0,320],1016,990),margin:.995,lens:0}};
const whole=sight(43,21,[100,0,206],775,580);
const design=[
  shot('score','Scoring','From stack to pole','The team’s robot collects, transfers, lifts and places a cone.',8.5,{...all,path:[
      {t:0,...all,aim:at(115,0,314),span:[1284*U,786*U],hold:3.66},
      {t:5.79,...all,hold:1.12},
      {t:8.47,...all,aim:at(115,0,314),span:[1284*U,786*U]}]},
    {stack:[[0,0],[.25,1],[8.34,1],[8.5,0]],field:[[.8,0],[1.3,1],[7.4,1],[7.95,0]],phase:[[1.1,0],[8.33,1,'steady']]}),
  shot('reach','Reach','A stationary chassis','The black links unfold as the horizontal slides extend.',5.6,sight(6,16,[263,0,220],1020,530),
    {phase:[[0,0],[1.18,0],[5.12,.14,'steady']],noPole:[[0,1]],field:[[1,0],[1.4,1]],links:[[4.98,0],[5.57,1]]},link('kneeB_black',[19,126,6],'Folding link',26,-36,1.42,4.94,[8,-34])),
  shot('grip','Intake','Two geared fingers','One servo turns the gears in opposite directions to close the claw.',5.8,sight(-38,52,[stackX-33,0,91],225,201),
    {isolate:[[0,0],[.57,1],[5.4,1]],phase:[[1.4,.14],[4.4,.213,'steady']]},link('jaw1_white',[66,21,13],'Finger',-36,-27,2.16,5.21,[-24,-16])),
  shot('exchange','Transfer','The handoff','The arm turns the cone over. The lift takes it before the intake opens.',7.6,
    {...sight(20,19,[95,0,280],575,425),path:[
      {t:0,...sight(11,17,[252,0,208],1075,553)},
      {t:2.21,...sight(10,15,[247,0,217],1055,565)},
      {t:3.55,...sight(10,14,[202,0,256],914,533)},
      {t:5.25,...sight(26,19,[handX-31,0,handZ+11],365,308)},
      {t:7.6,...sight(38,24,[handX-27,0,handZ+12],389,319)}]},
    {isolate:[[0,1],[.55,1],[1.04,0]],phase:[[1,.213],[5.1,.442,'steady'],[7.28,.531,'steady']]},link('claw_black',[-82,-22,-50],'Servo',26,-26,5.14,6.88),.75),
  shot('cascade','Lift','A string-driven slide','The winch pulls the first stage. A return line over its pulley lifts the next.',6.6,
    {...sight(-20,14,[-134,0,393],810,1000),path:[
      {t:0,...sight(-42,23,[-105,0,142],340,230)},
      {t:1.5,...sight(-25,15,[-101,0,225],490,465)},
      {t:5.2,...sight(-17,12,[-172,0,451],698,1050)}]},
    {noPole:[[5.44,1],[6.34,0]],phase:[[1.45,.531],[5.8,.69,'steady']]},link('slide1_dark',[wrist[0]-28*Math.cos(Math.PI/6)-34,82,wrist[2]-14+68*Math.cos(Math.PI/6)],'Pulley',-39,-10,1.86,3.83),.45),
  shot('turn','Deposit','Over the pole','The lift rotates the cone upright and releases it over the pole.',6.5,
    {...sight(17,14,[poleX+119,0,poleH+80],476,418),path:[
      {t:0,...sight(11,17,[poleX+130,0,poleH+117],493,490)},
      {t:3.85,...sight(30,10,[poleX+76,0,poleH+112],432,413)},
      {t:6.4,...all}]},
    {links:[[.12,1],[1,0]],phase:[[1,.69],[3.8,.806,'steady'],[6.36,1,'steady']],field:[[5.85,1],[6.43,0]]},null,.5),
  shot('drive','Drivetrain','Mecanum drive','Each motor drives a mecanum wheel through a toothed belt.',5.6,
    {...sight(22,43,[0,0,50],535,475),path:[{t:0,...sight(12,64,[0,0,48],550,500)},{t:5.5,...sight(31,32,[0,0,48],550,450)}]},{drive:[[.15,0],[.86,1]],panels:[[.23,0],[.89,1]],spin:[[1.1,0],[4.86,-6.283185307179586]]},link('wheelFL_steel',[141,-184,48],'Wheel',57,14,1.14,4.93,[30,16])),
  shot('run','Autonomous','Six cones in about 25 seconds','Each mark is a release counted in one autonomous run.',25.9,
    {...all,aim:at(115,0,393),span:[1285*U,1035*U],phone:{...all.phone,aim:at(117,0,320),legendBand:'bottom'}},
    {drive:[[.12,1],[.86,0]],phase:[[0,0]],spin:[[0,0]],panels:[[.1,1],[.7,0]],sequence:[[.01,0],[.81,1],[25.73,1],[25.89,0]],
      field:[[.8,0],[1.2,1],[24.9,1],[25.65,0]],reel:[[.85,0],[25.495,24.645,'steady']]},null,.49)
];
const fabrication=[
  shot('base','Chassis','Channels and motors','The team mounted the gearmotors side by side between aluminum channels.',5.7,sight(32,50,[0,0,55],541,478),
    {build:[[.01,0],[1.25,7],[2,7],[4.94,5,'steady']]},link('motors_label',[14,2,63],'Motor',39,8,3.12,5.13,[18,0]),.62),
  shot('rails','Assembly','Linkage and lift','The intake slides run along the chassis. The lift slides sit at an angle.',5.6,
    {...sight(29,22,[92,0,213],745,580),path:[
      {t:0,...sight(27,42,[0,0,112],635,505)},
      {t:2.4,...sight(13,40,[56,0,189],717,569)},
      {t:4.67,...sight(6,51,[247,0,170],1090,598)}]},
    {build:[[0,5],[2.21,3.65,'steady'],[2.65,3.35],[3.79,3],[4.73,2.59,'steady']],phase:[[2.92,0],[4.23,.126]]},link('rail2_steel',[60,-123,111],'Slide',0,37,3.93,5.33,[0,24]),.82),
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
