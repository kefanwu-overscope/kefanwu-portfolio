import { bags, signal, along, guard, U } from './education-frame-20270103.js';
import { clamp as clamp01, smooth, spot, place, pouch } from './education-rig-20270103.js';
function drawing(context) {
  const { THREE, before } = context, SVG = 'http://www.w3.org/2000/svg', point = new THREE.Vector3(), nodes = new Map(), used = new Set(), layer = document.createElementNS(SVG, 'g');
  layer.setAttribute('class', 'tour-live'); before.parentNode.insertBefore(layer, before);
  const node = (name, tag, className = '') => { let own = nodes.get(name); if (!own) { own = document.createElementNS(SVG, tag); if (className) own.setAttribute('class', className); own.dataset.live = name; layer.append(own); nodes.set(name, own); } used.add(name); return own; };
  const put = (own, values) => { for (const [name, value] of Object.entries(values)) { const text = typeof value === 'number' ? value.toFixed(1) : value; if (own.getAttribute(name) !== text) own.setAttribute(name, text); } return own; };
  const fade = (own, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (own.style.opacity !== text) own.style.opacity = text; return own; };
  const path = (name, d, opacity, style) => { const own = fade(put(node(name, 'path'), { d }), opacity); if (own.dataset.look !== style) { own.dataset.look = style; own.style.cssText = `${style};opacity:${own.style.opacity}`; } };
  const text = (name, value, x, y, anchor, className, opacity, size, fill = '') => { const own = node(name, 'text', `tour-plot-label ${className}`.trim()); if (own.textContent !== value) own.textContent = value; if (own.style.fontSize !== size) own.style.fontSize = size; if (own.style.fill !== fill) own.style.fill = fill; return fade(put(own, { x, y, 'text-anchor': anchor }), opacity); };
  const box = (name, x, y, w, h, fill, opacity, r = 1.5) => { const own = fade(put(node(name, 'rect'), { x, y, width: Math.max(0, w), height: Math.max(0, h), rx: r }), opacity); if (own.dataset.fill !== fill) { own.dataset.fill = fill; own.style.fill = fill; } };
  const on = (camera, at) => { const { width, height } = context.layout(); point.copy(context.toWorld(spot(at))).project(camera); return [(point.x + 1) / 2 * width, (1 - point.y) / 2 * height]; };
  const INK = '#111316', BLUE = '#0072bd', line = (stroke, w) => `stroke:${stroke};stroke-width:${w}px;fill:none;stroke-linecap:round`, xy = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

  function paint(state,camera,{channels:c}){
    used.clear();
    const beat=context.beatAt(state.t), t=(state.t-beat.start)/.94;
    const {width,height,zone}=context.layout(), mobile=!zone.caption;
    const cx=width/2+(zone.caption? (zone.caption+zone.gap)/2:0);
    const size=mobile?'14px':'18px', extent=Math.min(mobile?width-56:width-zone.caption-zone.gap-180,510);
    const label=(id,s,x,y,f,fill=INK,anchor='middle')=>text(id,s,x,y,anchor,'tour-plot-title',f,size,fill);
    if(!state.free&&!state.ended){
      // Edge of the transparent sheet on white, projected from its actual perimeter.
      if(c.guard>.5){
        const edge=guard.map(([x,y])=>on(camera,[x,y,25.225+94*c.liftA]));
        const d='M'+edge.map(xy).join('L')+'Z';
        const strength=Math.max(c.liftA,1-c.stock)*(.32+.54*(1-c.body));
        if(strength>0)path('acrylic',d,strength*.82,line('#78909d',mobile?1:1.35));
      }
      bags.forEach((s,i)=>{
        const home=pouch(i,c);
        if(!home)return;
        const [x,y,z]=home,[a,b]=on(camera,[x,y+11,z+9.1]);
        if(a<12||a>width-12||b<12||b>height-12)return;
        // (the letter comes and goes with its bag)
        const f=c['packet'+s],there=c.bags>.5?smooth(1.6*(c.lay-i))*(beat.id==='bags'?smooth((6.05-t)/.36):1):smooth(f/.05)*smooth((.235-f)/.09);
        if(there>0)label('bag'+s,s,a,b+(mobile?4:5),there);
      });
      // The target follows the actual assembly. Retain a clear view of the
      // working face by taking a short elbow into the nearest edge.
      const target={
        '1':['front',[150,-33,14]], '2':['rear',[32,-30,13]],
        A:['guard',[134,-105,25]], B:['bridge',[-26,34,30]],
        C:['controls',[43,-102,26]], D:['jack',[-11,-85,21]],
        P:['sockets',[76,-86,-4]], E:['shield',[89,-106,3]],
        N:['neck',[192,25,25]], S:['strings',[335,-22,34]],
        H:['front',[150,23,29]]
      };
      const steps={
        pickups:[[.5,4.25,'1   Neck pickup'],[5.25,9.1,'2   Bridge pickup']],
        plates:[[.6,4.1,'A   Pickguard'],[4.1,8.7,'B   Bridge']],
        controls:[[.4,3.9,'C   Control panel'],[4,6.9,'D   Output jack'],[7,9.35,'Push-on connectors']],
        neck:[[0,3.35,'E   Circuit protection'],[3.45,6.45,'Neck'],[6.5,8.85,'Strings']],
        adjust:[[1.35,4.8,'Height adjustment']]
      };
      for(const [a,b,s] of steps[beat.id]||[]){
        const opacity=smooth((t-a)*3)*smooth((b-t)*3);
        if(opacity>0){
          const id=s[0], [group,at]=target[id];
          const move=place(group==='strings'?'string_6':'',group,c);
          const [x,y]=on(camera,at.map((v,i)=>v+move.position[i]/U));
          const w=s.length*(mobile?7.7:9.8)+13;
          const min=(mobile?5:zone.captionX+zone.caption+6)+w/2;
          const top='BNH'.includes(id), side=id==='D'||id==='B'?-1:id==='1'||id==='N'?1:0;
          const offset=id==='H'?(mobile?38:62):mobile?26:36;
          const tx=Math.min(width-w/2-6,Math.max(min,x+side*offset));
          const ty=y+(top?-1:1)*(offset+10);
          const f=opacity*smooth((height-12-ty)/12)*smooth((ty-13)/12);
          if(bags.includes(id)&&pouch(bags.indexOf(id),c))continue;
          if(move.visible&&f>0&&x>8&&x<width-8&&Math.abs(x-tx)<95){
            const d='M'+xy([x,y])+'L'+xy([tx,ty+(top?12:-12)]);
            path('leaderEdge',d,f*.84,line('white',3.3));
            path('leader',d,f,line('#495562',1.2));
            fade(put(node('dot','circle'),{cx:x,cy:y,r:3.45,fill:BLUE,stroke:'white'}),f);
            box('stepBg',tx-w/2,ty-13,w,26,'white',f*.98,3);
            label('step',s,tx,ty+(mobile?4.5:6),f);
          }
        }
      }
      if(beat.id==='trials'){
        const x=cx-extent/2;
        // The two trials in order: who built it and how long it took, then what that showed.
        const row=Math.max(56,Math.min(84,height*.2)), under=mobile?31:37;
        for(const [i,s,time,duration,verdict] of [[0,'First kit: ages 8 and 9','~10 min',10,'Too easy, so we added steps'],[1,'Second kit: grades 8 and 9','~45 min',45,'The right level']]){
          const out=smooth((7-t)/.6),at=t-.6-i*2.2,f=smooth(at/.8)*out,y=height*.6+i*row,color=i===1?BLUE:'#526c85';
          label('trial'+i,s,x,y,f,INK,'start');label('duration'+i,time,x+extent,y,f,INK,'end');
          box('base'+i,x,y+9,extent,5,'#d9dde1',f);
          box('bar'+i,x,y+9,extent*duration/45*f,5,color,f);
          label('verdict'+i,verdict,x,y+under,smooth((at-1)/.7)*out,color,'start');
        }
      }
      if(beat.id==='signal'){
        const f=smooth((t-1.5)/.55)*smooth((8.2-t)/.6),a=smooth((t-1.5)/3.2);
        const points=signal.map(q=>on(camera,q)),count=Math.floor(6*a);
        path('signal','M'+points.slice(0,count+1).map(xy).join('L')+'L'+xy(points[count].map((v,i)=>v+((points[count+1]||points[count])[i]-v)*(6*a-count))),f,line('#f89f25',2.6));
        const trace=Array.from({length:160},(_,k)=>{
          const u=k/159,v=2*Math.PI*(u*3-t*.48);
          return xy([cx+extent*(u-.5),height*.8-(Math.sin(v)+.38*(1-c.tone)*Math.sin(6*v))*height*.045]);
        });
        path('wave','M'+trace.join('L'),f,line(BLUE,2));
        label('waveKey','Tone filter',cx,height*.93,f);
      }
      if(beat.id==='laser'){
        const sample=u=>xy(on(camera,[...along(guard,u),25.3]));
        const level=25.3-100*c.withdraw;
        const outline=guard.map(([x,y])=>xy(on(camera,[x,y,level])));
        const sheet=smooth((t-.08)/.42)*smooth((6.94-t)/.44);
        if(c.stock>.5){
          const corners=[[-45,-119],[190,-119],[190,78],[-45,78]];
          path('blank','M'+corners.map(p=>xy(on(camera,[...p,level]))).join('L')+'Z',.94*sheet,line('#c3d4dd',2));
          if(c.cut===1)path('open','M'+outline.join('L')+'Z',.92*sheet,line('#e7f0f2',1.4));
        }
        if(c.cut>0&&c.cut<1){
          for(let i=0;i<8;i++){
            const d='M'+Array.from({length:7},(_,k)=>sample(Math.max(0,c.cut-(i+k/6)*.016))).join('L');
            path('heat'+i,d,(8-i)*.033,line('#ff6b16',5));
            path('cut'+i,d,1-i*.112,line('#ffc266',1.7));
          }
          const [x,y]=on(camera,[...along(guard,c.cut),25.3]);
          for(let k=0;k<4;k++)fade(put(node('focus'+k,'circle'),{cx:x,cy:y,r:8-k*2,fill:k===3?'#fffdea':'#ffa91f'}),[.12,.26,.5,1][k]);
        }
      }
    }
    for(const [name,n] of nodes)n.style.display=used.has(name)?'':'none';
  }
  return {paint,dispose:()=>layer.remove()};
}
export const kitTools=tools=>({...tools,director(context){
  const base=tools.director(context),ink=drawing(context);
  return {...base,paint(state,camera,pose){base.paint(state,camera,pose);ink.paint(state,camera,pose)},dispose(){ink.dispose();base.dispose()}};
}});
