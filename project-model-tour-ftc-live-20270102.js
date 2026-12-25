import { releases, ease } from './project-model-tour-ftc-rig-20270102.js';

// Six instants read from the clip, not extrapolated from a mean cycle time.
export function timing(toolkit){
  return {...toolkit,director(ctx){
    const base=toolkit.director(ctx), ns='http://www.w3.org/2000/svg';
    const layer=document.createElementNS(ns,'g');
    ctx.before.parentNode.insertBefore(layer,ctx.before);
    layer.setAttribute('class','tour-live');
    function item(kind,props){
      const node=document.createElementNS(ns,kind);
      for(const [key,value] of Object.entries(props))node.setAttribute(key,value);
      layer.append(node);return node;
    }
    const note=document.createElementNS(ns,'g');
    ctx.before.parentNode.insertBefore(note,ctx.before);
    note.setAttribute('class','ftc-callout');
    const mark=(type,attrs)=>{const el=item(type,attrs);note.appendChild(el);return el};
    const line=mark('path',{stroke:'#47525d','stroke-width':1.1,fill:'none'});
    const pin=mark('circle',{r:3,fill:'#242b34',stroke:'white','stroke-width':1});
    const name=mark('text',{class:'tour-part-label'});
    name.style.fontSize='14px';
    function annotate(beat,state,pose,camera){
      const spec=beat?.callout,t=state.t-(beat?.start||0);
      const show=spec&&!state.free&&!state.ended&&t>spec.start&&t<spec.end;
      if(!show){note.style.display='none';return}
      const {width,height}=ctx.layout(),v=ctx.toWorld(ctx.aimPoint(spec,pose)).project(camera);
      const x=(v.x+1)*width*.5,y=(1-v.y)*height*.5;
      const [dx,dy]=width<600&&spec.phone?spec.phone:[spec.dx,spec.dy];
      const px=x+dx,py=y+dy,anchor=Math.abs(dx)<18?'middle':dx>0?'start':'end';
      const offset=anchor==='middle'?0:Math.sign(dx)*5;
      const baseline=anchor==='middle'?(dy>0?16:-6):5;
      note.style.display='';
      note.style.opacity=ease(t,spec.start,spec.start+.22)*(1-ease(t,spec.end-.22,spec.end));
      note.dataset.part=spec.name;
      if(name.textContent!==spec.text)name.textContent=spec.text;
      set(pin,'cx',x);set(pin,'cy',y);
      set(line,'d','M'+x+' '+y+'L'+px+' '+py);
      set(name,'x',px+offset);set(name,'y',py+baseline);set(name,'text-anchor',anchor);
    }
    const track=item('path',{stroke:'#c3cad1','stroke-width':2}),done=item('path',{stroke:'#245cab','stroke-width':2.5});
    const dots=releases.map(()=>item('circle',{r:4,stroke:'#fff','stroke-width':1}));
    const labels=['0 s','25 s',''].map((caption,i)=>{
      const e=item('text',{'text-anchor':i===2?'middle':i?'end':'start',class:'tour-plot-label',fill:'#111316'});
      e.style.fontSize='14px';e.textContent=caption;return e;
    });
    const set=(n,k,v)=>n.setAttribute(k,String(v));
    let lastWidth, lastHeight, lastCaption, lastCount;
    return {...base,paint(state,camera,pose){
      base.paint(state,camera,pose);
      const beat=ctx.beatAt(state.t);
      annotate(beat,state,pose,camera);
      if(state.free||state.ended||beat?.id!=='run'){if(layer.style.display!=='none')layer.style.display='none';return}
      const {width,height,zone}=ctx.layout(),t=pose.channels.reel;
      const w=Math.min(460,zone.caption?width*.36:width-64);
      const left=zone.caption?width*.65-w/2:(width-w)/2, y=height-21;
      if(layer.style.display)layer.style.display='';
      const opacity=String(ease(t,0,.55)*(1-ease(t,24,24.645)));
      if(layer.style.opacity!==opacity)layer.style.opacity=opacity;
      if(width!==lastWidth||height!==lastHeight||zone.caption!==lastCaption){
        lastWidth=width;lastHeight=height;lastCaption=zone.caption;
        set(track,'d','M'+left+' '+y+'h'+w);
        dots.forEach((dot,i)=>{set(dot,'cx',left+w*releases[i]/25);set(dot,'cy',y)});
        labels.forEach((label,i)=>{set(label,'x',left+[0,w,w/2][i]);set(label,'y',y-12)});
      }
      set(done,'d','M'+left+' '+y+'h'+w*t/25);
      let n=0;
      while(n<releases.length&&t>=releases[n])n++;
      if(n!==lastCount){
        lastCount=n;
        dots.forEach((dot,i)=>set(dot,'fill',i<n?'#245cab':'#a3abb3'));
        labels[2].textContent=n+(n===1?' cone':' cones');
      }
    },dispose(){note.remove();layer.remove();base.dispose()}};
  }};
}
