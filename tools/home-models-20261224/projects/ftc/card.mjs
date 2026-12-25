import {during} from '../../page/motion.mjs';
import {cycle,joints,transformOf,rest} from '../../../../project-model-tour-ftc-rig-20270102.js';

// Show the empty intake making its handoff stroke and returning to the parked pose.
// The camera is fixed; the chassis, motor bank and alignment fork never move.
export const hand=t=>{
  const u=during(t,0,.55)*(1-during(t,.58,1)),m=cycle(.44*u);
  return {...m,rail:0,extra:0,swing:2.08*u,roll:Math.PI*during(u,.35,.97),open:1-during(t,.01,.13)+during(t,.49,.59)};
};
export default {
  frames:150,fps:60,mode:'assembly',
  what:'The intake closes, turns over toward the lift and opens again.',
  pose(t,{pick}){
    if(t<=0||t>=1)return;
    const m=hand(t),j=joints(m);
    for(const g of ['arm','claw','jaw1','jaw-1']){
      const a=transformOf(g,rest),b=transformOf(g,m,j),part=pick('group:'+g);
      part.move(a.position.map(v=>-v));
      if(g.startsWith('jaw'))part.turn([0,0,1],(g==='jaw1'?1:-1)*(m.open-1)*.51);
      part.turn([0,-1,0],g==='arm'?m.swing:m.roll).move(b.position);
    }
  }
};
