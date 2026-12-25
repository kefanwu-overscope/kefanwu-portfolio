import { during } from '../../page/motion.mjs';

// Travel in millimetres, normal to the seating faces. The two pickup assemblies
// keep their springs, screws and fittings. No string or wire bridges the gap.
const lifts = [
  ['shield',-86,.08,.35],
  ['guard front spring1 fix1 controls fixC jack fixD fixA fixE',123,.13,.42],
  ['bridge rear spring2 fix2 fixB',91,.18,.45],
  ['neck',60,.09,.38]
];
const flexible = ['strings','wires','plugs','sockets','tails'];
const parts = new Map(lifts.flatMap(([names,z,a,b])=>names.split(' ').map(name=>[name,[z,a,b]])));
export const partsAt = t => group => {
  const [z,a,b] = parts.get(group) || [0,0,1];
  return [0,0,z*during(Math.min(t,1-t),a,b)];
};
export default {
  frames:150, fps:60, mode:'assembly',
  what:'The pickguard and bridge lift away with their pickups. The neck and circuit cover separate from the printed body.',
  pose(t,{pick}){
    if(t<=0)return;
    const at=partsAt(t);
    for(const group of parts.keys())pick('group:'+group).move(at(group).map(mm=>mm*.0028));
    const still=1-during(Math.min(t,1-t),.005,.075);
    if(still<1)for(const group of flexible)pick('group:'+group).fade(still);
  }
};
