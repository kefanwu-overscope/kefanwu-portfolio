// Local axes in real millimeters: x to the intake, y to the left, z up from the floor. Rigid poses only.
// Sizes are measured on the team's own CAD turntable (its camera was solved from the side panels, the scale from the
// 24 mm hole pitch of the channel). The lift stands left of the centre, the intake and the ring share the plane y = C.
export const U = .0031;
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
export const ease = (x,a,b) => { const u=Math.max(0,Math.min(1,(x-a)/(b-a))); return u*u*(3-2*u); };
export const C = -30, extend = 430, arm = 214, hand = 113, up = 50, baseX = 270, baseZ = 147, mast = PI/6;
export const reach = 226, flip = 2.05;
// Two equal links a side: foot on the chassis, apex, foot on the bar that hangs from the slide.
export const knee = 455, footX = -143, footZ = 98, toe = 15;
export const handX = baseX + arm*cos(flip)-hand, handZ = baseZ + arm*sin(flip)-up;
// The ring takes the turned cone nearer to its wide end than the claw does.
export const seat = 62, wait = -.07;
export const wrist = [-21,C,429], upper = [-sin(mast),0,cos(mast)];
export const ring = [handX-wrist[0],0,handZ+seat-wrist[2]];
export const poleX = wrist[0]-ring[0]+2*reach*upper[0], poleH = 851;
export const stackX = baseX+extend+arm+hand;
export const releases=[4.919767,8.484922,12.050067,15.648533,19.213678,22.778822];
// The cone's own zero is the plane in which the claw holds it.
export const coneBase=100, coneTop=27, nest=31;
const level0 = baseZ+up-coneBase, raise = 138;
const correction = z=>arm-Math.sqrt(arm**2-z*z);
// How far the slide goes past its stroke to keep a rising cone over its stack. The two links reach 910 mm at most, so it levels
// off at 44 mm (902 mm between their feet). Up to 24 mm it is exact: all the claw needs while it closes round any cone.
const past = x=>x<24?x:24+20*Math.tanh((x-24)/20);
export const wheelX=[171,-147], wheelY=165, gearX=87, pitch=19, forkTop=260, winch=[-62,100,138];
export const at = (...p) => p.map(n=>n*U);
export const plus = (p,q) => p.map((v,i)=>v+q[i]);
const rotate = ([x,y,z],a) => [cos(a)*x-sin(a)*z,y,sin(a)*x+cos(a)*z];
const axes = (a,b=0) => [-sin(a/2)*sin(b/2),-sin(a/2)*cos(b/2),cos(a/2)*sin(b/2),cos(a/2)*cos(b/2)];
export const travel = u=>upper.map(n=>n*u*reach);
const step=(time,from,to)=>ease(time,from,to);
// One cycle, from an open approach through the exchange, placement and reset.
export function cycle(t,level=0) {
  const lift=step(t,.537,.69)*(1-step(t,.88,1));
  // The ring waits a little low, swings up around the turned cone, and later carries it over the pole.
  const turn=wait*(1-step(t,.43,.47)+step(t,.905,.96))+step(t,.69,.777)*(1-step(t,.836,.905));
  const rail=step(t,0,.126)*(1-step(t,.275,.432));
  const dip=Math.asin((level-level0)/arm), rise=Math.asin((level+raise-level0)/arm);
  const pull=step(t,.275,.44)*(1-step(t,.554,.678));
  // On a tall stack the arm rises before it arrives; on a low one it comes down over the cone.
  const early=level>level0, swing=dip*(early?step(t,.05,.115):step(t,.128,.165))*(1-step(t,.21,.275))+rise*(step(t,.21,.275)-step(t,.275,.44))+flip*pull;
  const extra=past(correction(arm*sin(Math.min(swing,rise))))*step(t,.06,.13)*(1-step(t,.275,.34));
  const roll=PI*step(t,.294,.427)*(1-step(t,.554,.678));
  const open=1-step(t,.17,.205)+.5*step(t,.47,.505)+.5*step(t,.6,.66);
  return {rail,swing,roll,open,lift,turn,extra};
}
export const rest={rail:0,swing:0,roll:0,open:1,lift:0,turn:wait};
export function joints(m) {
  const base=[baseX+(m.rail*extend+(m.extra||0)),C,baseZ];
  const joint=plus(base,rotate([arm,0,0],m.swing)), end=plus(joint,rotate([hand,0,up],m.roll));
  const axle=plus(wrist,travel(2*m.lift)), deposit=plus(axle,rotate(ring,PI*m.turn));
  const span=base[0]+toe-footX;
  return {base,joint,end,axle,deposit,midX:footX+span/2,kneeZ:footZ+Math.sqrt(knee**2-(span/2)**2),angle:Math.acos(span/2/knee)};
}
export function held(t,m,level=0,landed=0) {
  const j=joints(m);
  if(t<.205)return {p:[stackX,C,coneBase+level],a:0};
  if(t<=.478)return {p:j.end,a:m.roll};
  const p=plus(j.deposit,rotate([0,0,-seat],PI*m.turn));
  if(t<.806)return {p,a:PI*(1+m.turn)};
  // Out of the ring it drops onto the fork, which holds it round the pole. The descending lift draws the fork away
  // sideways, and the cone slides on down the pole.
  const fork=l=>forkTop+.4+2*reach*l*upper[2], top=wrist[2]-ring[2]+2*reach*upper[2]+seat-coneBase, bare=.913;
  const z=t<bare?Math.max(fork(m.lift),top-(top-fork(1))*((t-.806)/.056)**2)
    :fork(1-ease(bare,.88,1))+(6+landed-fork(1-ease(bare,.88,1)))*Math.min(1,((t-bare)/(.998-bare))**2);
  return {p:[poleX,C,z+coneBase],a:2*PI};
}
export function transformOf(group,m,j=joints(m)) {
  const pose=(p,a=0,b=0,scale)=>({position:at(...p),quaternion:axes(a,b),visible:true,...(scale?{scale}:{})});
  if(group==='kneeA')return pose([footX,0,footZ],j.angle);
  if(group==='kneeB')return pose([j.midX,0,j.kneeZ],-j.angle);
  if(group==='rail1')return pose([(m.rail*extend+(m.extra||0))/2,0,0]);
  if(group==='rail2')return pose([(m.rail*extend+(m.extra||0)),0,0]);
  if(group.startsWith('rope')){
    const {p,length}=ropeSpec(Number(group.at(-1)),m);
    return pose(p,mast,0,[1,1,length/400]);
  }
  if(group==='arm')return pose(j.base,m.swing);
  if(group==='claw')return pose(j.end,m.roll);
  if(group==='slide1')return pose(travel(m.lift));
  if(group==='slide2')return pose(travel(2*m.lift));
  if(group==='winch')return pose(winch,-m.lift*reach/17);
  if(group==='bucket')return pose(j.axle,m.turn*PI);
  for(const side of [-1,1]){
    if(group==='jaw'+side)return pose(plus(j.end,rotate([-gearX,side*pitch,0],m.roll)),m.roll,side*m.open*.43);
  }
  return pose([0,0,0]);
}
export const hide={position:[0,0,0],quaternion:[0,0,0,1],visible:false};
const fixed={position:[0,0,0],quaternion:[0,0,0,1],visible:true};
export const RESTING={phase:0,field:0,build:0,spin:0,reel:0,panels:0,sequence:0,stack:0,noPole:0,isolate:0,links:0,drive:0,strip:0};
export function sequence(t){
  const index=releases.filter(r=>t>=r+.194*3.56).length;
  if(index===0)return {index,phase:.531+.275*Math.max(0,Math.min(1,(t-3.53)/(releases[0]-3.53)))+Math.min(.194,Math.max(0,(t-releases[0])/3.56))};
  const start=releases[index-1]+.194*3.56;
  const duration=index<6?(releases[index]-start)/.806:1;
  return {index,phase:index===6?1:Math.max(0,Math.min(1,(t-start)/duration))};
}
// A point of the inclined lift: x across the stack of slides (front face 181), y across the robot, z along the slide.
export const lean=(x,y,z)=>[x*cos(mast)-z*sin(mast),y,x*sin(mast)+z*cos(mast)];
// Free legs of a cascaded reeving: outer return to the intermediate carriage,
// intermediate sheave to fixed anchor and to the last carriage.
export const ropeSpec=(i,m)=>{
  const d=m.lift*reach;
  const [s,e,y,x]=[[528,122+d,86,125],[502+d,150,88,146],[502+d,122+2*d,88,165]][i];
  return {p:lean(x,y,e),length:s-e};
};
// Assembly order, read as a continuous step count. The two early views
// match the bare chassis and the extended intake before the outer links.
export const units={frame:1,motors:2,belts:3,track:3.44,guard:3.94,
  rope0:4.35,rope1:4.35,rope2:4.35,mast:4.35,slide1:4.35,slide2:4.35,winch:4.35,
  rail1:4.65,rail2:4.65,arm:5,claw:5.41,'jaw1':5.41,'jaw-1':5.41,
  wheelFL:6,wheelFR:6,wheelRL:6,wheelRR:6,kneeA:6.34,kneeB:6.34,
  bucket:6.85,electronics:7.13,loom:7.44,panels:8};
export const RIG={
  placed:true,deferParts:true, warmHidden:true,precompile:true,fades:true,channels:Object.keys(RESTING),
  prepare(manifest){return {groups:{},names:new Map(manifest.nodes.map(n=>[n.name,n.group]))}},
  pose(state,{channels:c}){
    const {index,phase}=c.sequence?sequence(c.reel):{index:0,phase:c.phase};
    const level=c.stack?4*nest*c.stack:c.sequence&&index>0?Math.max(0,5-index)*nest:0;
    const m=cycle(phase,level);
    // A phase of one is identical to zero. The only transition into the
    // recording is closing the lift on the preloaded cone before it appears.
    if(c.sequence&&index===0){
      // The first cone is already in the lift at the start of the recording.
      m.swing=0;m.roll=0;m.open=1;m.extra=0;m.turn=wait+(m.turn-wait)*c.sequence;
    }
    const j=joints(m);
    return {channels:c,m,j,index,phase,level,key:Object.values(c).join('|'),poses:{}};
  },
  transform(state,pose,part){
    const g=state.names.get(part.name)||part.group,c=pose.channels,{m,j}=pose;
    if(pose.poses[g])return pose.poses[g];
    let out;
    if(g.startsWith('cone')||g==='pole'){
      if(c.field<=0)return hide;
      const n=Number(g.at(-1));
      if(g==='pole')out={...fixed};
      else if(c.stack&&n>0){
        if(n>=5)return hide;
        out={position:at(stackX,C,coneBase+(4-n)*nest),quaternion:axes(0),visible:true};
      }
      else if(!c.sequence&&n>0)return hide;
      else if(n<pose.index)out={position:at(poleX,C,coneBase+6+n*nest),quaternion:axes(0),visible:true};
      else if(n>pose.index)out={position:at(stackX,C,coneBase+(5-n)*nest),quaternion:axes(0),visible:true};
      else {
        const {p,a}=held(pose.phase,m,pose.level,n*nest);
        out={position:at(...p),quaternion:axes(a),visible:true};
      }
      out.opacity=c.field*(g==='pole'?1-c.noPole:1);
      if(!out.opacity)return hide;
    }else{
      out=transformOf(g,m,j);
      if(g.startsWith('wheel')&&c.spin){
        const x=wheelX[g[5]==='F'?0:1];
        out.position=at(...plus([x,0,48],rotate([-x,0,-48],c.spin)));out.quaternion=axes(c.spin);
      }
      const fade=Math.max(
        g==='panels'?c.panels:0,
        g.startsWith('knee')?c.links:0,
        /^(claw|jaw)/.test(g)?0:c.isolate,
        /^(wheel|belts|motors|frame)/.test(g)?0:c.drive,
        g==='frame'?0:c.strip
      );
      if(fade>=1)return hide;
      if(fade)out.opacity=1-fade;
      if(c.build>0){
        const step=units[g],amount=8-c.build;
        const u=ease(amount,step-(step<3.1?.78:.41),step);
        if(!u)return hide;
        // Lower the rigid U-shaped cover with its brackets and screws.
        if(g==='panels'){out.opacity=ease(u,0,.3);out.position[2]+=U*105*(1-u);}
        else out.opacity=ease(u,0,.45);
        // The screws travel with each component. The claw approaches
        // along the intake axis. The guard drops onto the channel.
        if(g.startsWith('wheel'))out.position[1]+=U*(g.endsWith('L')?1:-1)*80*(1-u);
        if(g==='guard')out.position[2]+=U*41*(1-u);
        if(step===5.41)out.position[0]+=U*65*(1-u);
        if(step===6.85)out.position[1]-=U*32*(1-u);
        if(g==='motors')out.position[2]+=U*50*(1-u);
      }
    }
    return pose.poses[g]=out;
  },
  carry(state,pose,group,p,name){
    const obj=RIG.transform(state,pose,{group,name});
    const [x,y,z,w]=obj.quaternion,[a,b,c]=p;
    const i=2*(y*c-z*b),j=2*(z*a-x*c),k=2*(x*b-y*a);
    return plus(obj.position,[a+w*i+y*k-z*j,b+w*j+z*i-x*k,c+w*k+x*j-y*i]);
  }
};
