import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildTimeline, channelAt, tourConflicts} from '../../project-model-tour-20261221.js';
import {gearProfile} from '../ftc-20270102/grip.mjs';
import {pattern} from '../ftc-20270102/channel.mjs';
import {bodies,coplanar} from '../ftc-20270102/coplanar.mjs';
import {TOUR} from '../../project-model-tour-ftc-20270102.js';
import {U,RIG,cycle,held,joints,ropeSpec,releases,sequence,poleX,upper,reach,seat,knee,footX,footZ} from '../../project-model-tour-ftc-rig-20270102.js';
const read=f=>readFileSync(new URL('../../'+f,import.meta.url),'utf8');
const file=/ftc: '(assets\/studio-motion\/ftc-20270118\/manifest\.\w+.json)'/.exec(read('project-case-3d.js'))[1];
const manifest=JSON.parse(read(file)), state=RIG.prepare(manifest), timeline=buildTimeline(TOUR);
const poseAt=t=>RIG.pose(state,{channels:Object.fromEntries(RIG.channels.map(n=>[n,channelAt(timeline,t,n)]))});
test('FTC: the sequence clock counts the releases in the authorized recording',()=>{
  const src=JSON.parse(read('tools/ftc-20270102/video/provenance.json'));
  assert.deepEqual(releases,src.releases.map(r=>r.seconds));
  assert.equal(releases.length,6);
  for(const [i,t] of releases.entries()){
    assert.equal(sequence(t).index,i);
    assert.ok(sequence(t-.005).phase<.806 && sequence(t+.005).phase>.806);
  }
  assert.equal(sequence(24.645).index,6);
  assert.deepEqual(timeline.beats.map(b=>[b.id,b.duration]),[
    ['score',8.5],['reach',5.6],['grip',5.8],['exchange',7.6],['cascade',6.6],['turn',6.5],
    ['drive',5.6],['run',25.9],['base',5.7],['rails',5.6],['finish',5.6]
  ]);
  for(const b of timeline.beats)if(b.callout){
    assert.ok(!b.leader);
    assert.ok(manifest.nodes.some(n=>n.name===b.callout.name));
    assert.ok(Math.hypot(b.callout.dx,b.callout.dy)<60);
  }
  assert.deepEqual(tourConflicts(timeline),[]);
  assert.deepEqual(timeline.chapters.map(c=>c.label),['Design','Fabrication']);
});
test('FTC: both ends are the cover and seeks do not retain a previous pose',()=>{
  const snapshot=t=>{const pose=poseAt(t);return manifest.nodes.map(n=>RIG.transform(state,pose,n))};
  const samples=timeline.beats.map(b=>snapshot(b.holdTime));
  for(const b of [...timeline.beats].reverse())assert.deepEqual(snapshot(b.holdTime),samples[b.index]);
  for(const t of [0,timeline.duration])snapshot(t).forEach((tr,i)=>{
    const node=manifest.nodes[i];assert.equal(tr.visible,node.visible,node.name);
    if(tr.visible){assert.deepEqual(tr.position.map(x=>x===0?0:x),node.transform.position,node.name);assert.deepEqual(tr.quaternion.map(x=>x===0?0:x),node.transform.quaternion,node.name)}
  });
});
test('FTC: taut return line, rigid folding arms, matched handoff and upright deposit',()=>{
  for(let k=0;k<=600;k++){
    const t=k/600,m=cycle(t),j=joints(m),p=held(t,m);
    assert.ok(Math.abs(Math.hypot(j.midX-footX,j.kneeZ-footZ)-knee)<1e-7);
    assert.ok(Math.abs(ropeSpec(1,m).length+ropeSpec(2,m).length-732)<1e-7);
    assert.ok(Math.abs(j.axle[2]-joints(cycle(0)).axle[2]-upper[2]*2*reach*m.lift)<1e-7);
    if(t>=.4701 && t<=.5)assert.ok(Math.hypot(...j.end.map((v,i)=>v-j.deposit[i]+(i===2?seat:0)))<1e-7);
    if(t>=.806)assert.ok(Math.abs(p.p[0]-poleX)<1e-6&&Math.abs(p.a-Math.PI*2)<1e-6);
  }
});
test('FTC: the gear flanks mesh without crossing through a full tooth pitch',()=>{
  for(const pitch of [19]){
    const profiles=[-1,1].map(side=>gearProfile(pitch,side));
    for(let i=0;i<=128;i++){
      const a=Math.PI*2/32*i/128,c=Math.cos(a),s=Math.sin(a);
      const edges=profiles.map((points,k)=>{
        const side=2*k-1;
        const verts=points.map(([x,y])=>[c*x-side*s*y,side*pitch+c*y+side*s*x]);
        return verts.map((p,j)=>[p,verts[(j+1)%verts.length]]).filter(([p,q])=>Math.min(p[1]*side,q[1]*side)<1.1);
      });
      const cross=([x,y],[a,b],[p,q])=>(a-x)*(q-y)-(b-y)*(p-x);
      let gap=Infinity;
      for(const [u,v] of edges[0])for(const [p,q] of edges[1]){
        assert.ok(cross(u,v,p)*cross(u,v,q)>=0||cross(p,q,u)*cross(p,q,v)>=0);
        const dx=q[0]-p[0],dy=q[1]-p[1];
        const t=Math.max(0,Math.min(1,((u[0]-p[0])*dx+(u[1]-p[1])*dy)/(dx*dx+dy*dy)));
        gap=Math.min(gap,Math.hypot(p[0]+t*dx-u[0],p[1]+t*dy-u[1]));
      }
      assert.ok(gap>.01&&gap<.65,'flank gap '+gap);
    }
  }
});
test('FTC: webs and returns have a repeating bore pattern and real interior walls',()=>{
  for(const [length,width] of [[456,48],[244,48],[372,48],[48,48],[96,44],[42,42]]){
    const holes=pattern(length,width);
    assert.equal(holes.filter(h=>h[2]>6).length,Math.max(1,Math.floor((length+1)/24)-1));
    for(let i=0;i<holes.length;i++){
      const [x,y,r]=holes[i];
      assert.ok(Math.abs(x)+r<length/2&&Math.abs(y)+r<width/2);
      for(const [a,b,s] of holes.slice(i+1))assert.ok(Math.hypot(a-x,b-y)>r+s);
    }
  }
  for(const name of ['frame_edge','mast_edge','arm_edge','claw_edge','wheelFL_roller','guard_black','loom_tape','loom_wire','slide2_fork']){
    assert.ok(manifest.nodes.some(n=>n.name===name&&n.geometry.index.count>0),name);
  }
});
test('FTC: the camera stays on the front side; no step leaves from behind and swings over the top',()=>{
  const ends=TOUR.beats.map(({camera})=>[camera.path?.[0]||camera,camera.path?.at(-1)||camera].map(k=>k.dir));
  const turn=(a,b)=>Math.acos(a.reduce((s,n,i)=>s+n*b[i],0)/Math.hypot(...a)/Math.hypot(...b))*180/Math.PI;
  for(let i=1;i<ends.length;i++)assert.ok(turn(ends[i-1][1],ends[i][0])<80,TOUR.beats[i].id);
  for(const {id,camera} of TOUR.beats)for(const {dir} of camera.path||[camera])if(dir)assert.ok(dir[0]>-.8&&dir[1]<.75,id);
});
test('FTC: no two faces of different finish share a plane, which would flicker',()=>{
  assert.deepEqual(coplanar(bodies(),{phases:[0,.213,.531,.75]}).hits.map(h=>`${h.a.group}_${h.a.slot} ${h.b.group}_${h.b.slot}`),[]);
});
test('FTC: every part has a place at every moment, and the links are never asked for more than their length',()=>{
  for(let level=0;level<=4;level++)for(let k=0;k<=1000;k++){
    const j=joints(cycle(k/1000,level*31));
    assert.ok(2*(j.midX-footX)<2*knee-5,`stack of ${level}, phase ${k/1000}`);
  }
  for(let t=0;t<timeline.duration;t+=1/60){
    const pose=poseAt(t);
    for(const node of manifest.nodes){const {position,quaternion}=RIG.transform(state,pose,node);assert.ok([...position,...quaternion].every(Number.isFinite),`${node.name} at ${t}`)}
  }
});
