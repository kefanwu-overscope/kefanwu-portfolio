import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {buildTimeline, channelAt, tourConflicts, stageStrings, TOUR_MODULES} from '../../project-model-tour-20261221.js';
import {TOUR} from '../../project-model-tour-education-20270103.js';
import {RIG, rest} from '../../education-rig-20270103.js';
import {PARTS} from '../../education-data-20270118.js';

const read = file => fs.readFileSync(new URL('../../'+file,import.meta.url),'utf8');
const file = read('project-case-3d.js').match(/education: '([^']+)'/)[1];
const manifest = JSON.parse(read(file)), state = RIG.prepare(manifest), timeline = buildTimeline(TOUR);
const pose = t => RIG.pose(state,{channels:Object.fromEntries(RIG.channels.map(k=>[k,channelAt(timeline,t,k)]))});
const at = t => manifest.nodes.map(n=>RIG.transform(state,pose(t),n));

test('A playable kit, two chapters, instructions in order, assembly and guided stringing distinct',()=>{
  assert.equal(TOUR_MODULES.education,'./project-model-tour-education-20270103.js');
  assert.deepEqual(timeline.chapters.map(c=>c.label),['Design','Fabrication']);
  assert.ok(timeline.duration>=60 && timeline.duration<=85);
  assert.deepEqual(tourConflicts(timeline),[]);
  const from=timeline.beats.find(b=>b.id==='pickups').start;
  const steps=['fix1','fix2','fixA','fixB','fixC','fixD','fixE','neck','strung'];
  let last=from;
  for(const key of steps){
    const when=timeline.channels[key].find(([t,value])=>t>from&&value===1)[0];
    assert.ok(when>last,key); last=when;
  }
  // Equal-time keys must stay equal after retiming (one array per channel).
  for (const pair of [['controls','jack'],['neck','wires'],['fix1','fixE']]) {
    const beat=timeline.beats.at(-1);
    assert.deepEqual(beat.channels[pair[0]],beat.channels[pair[1]]);
  }
  assert.ok(channelAt(timeline,timeline.beats.at(-1).start+2.6,'controls')===0);
  for(const key of Object.keys(rest))assert.equal(channelAt(timeline,0,key),rest[key]);
  for(let t=0;t<timeline.duration;t+=1/30){
    const opacity=Math.max(...['guard','front','body','bed','deck','bags'].map(k=>channelAt(timeline,t,k)));
    assert.ok(opacity>.42,'no empty transition at '+t);
  }
  for(let t=0;t<timeline.duration;t+=1/30){
    const c=pose(t).channels;
    for(const n of manifest.nodes){
      if(n.group==='strings')continue;
      const w=RIG.transform(state,{channels:c},n);
      if(w.visible)assert.equal(w.opacity,1,n.name+' ghost at '+t);
    }
  }
  const notes={window:{}};
  vm.runInNewContext(read('case-study-supplements.js'),notes);
  for(const {text,source} of stageStrings(TOUR)){
    assert.doesNotMatch(text,/\$|school|testers|amplifier/i);
    if(source){const whole=source.replace(/\[(\d+)\]/g,'.$1').split('.').reduce((o,k)=>o[k],notes.window); if(text.endsWith('We added assembly steps.'))assert(whole.startsWith(text.slice(0,-1)));else assert.equal(whole,text);}
  }
});

test('The same poses in reverse, including hardware appearance and the home frame',()=>{
  const times=timeline.beats.flatMap(b=>[b.start,b.holdTime,b.end-.01]);
  const forward=times.map(at);
  assert.deepEqual(times.reverse().map(at).reverse(),forward);
  for(const t of [0,timeline.duration]){
    const p=at(t);
    manifest.nodes.forEach((n,i)=>{
      assert.equal(p[i].visible,n.visible,n.name);
      if(n.visible)assert.ok(p[i].position.every(v=>Math.abs(v)<1e-7),n.name);
    });
  }
  assert.ok(manifest.materials[manifest.nodes.find(n=>n.name==='pickguard_clear').materialIndices[0]].finish.film);
  assert.equal(manifest.nodes.filter(n=>n.group==='strings').length,6);
  assert.ok(!manifest.nodes.some(n=>n.name.includes('neck_screw')));
});

test('The dissolves name the package\'s own parts, and the bags\' step never stands still',()=>{
  const groups={}; for(const n of manifest.nodes)(groups[n.group]||=[]).push(n.name);
  assert.deepEqual(PARTS,groups);
  for(const beat of timeline.beats)for(const own of beat.clear||[])assert.ok(own.parts.length&&own.dissolve,beat.id);
  const bags=timeline.beats.find(b=>b.id==='bags'),path=bags.camera.path;
  for(let i=1;i<path.length;i++)assert.notDeepEqual(path[i].dir,path[i-1].dir);
});
