// All motion follows a single playback state. A paused page remains fully navigable.
const hero=$('.cinema'),film=$('#film'),weave=$('#weave'),outro=$('#contact');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduced.matches||!!navigator.connection?.saveData;
let heroIn=true,footerIn=false,raf=0,elapsed=0,prev=0,dirty=true;
const B4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const clamp=v=>Math.max(0,Math.min(1,v));
const sample=document.createElement('canvas'),ctx=sample.getContext('2d',{willReadFrequently:true});
const source=new Image();source.src=film.poster;
let failed=false;
// Adapted from Chaos Studio's original luminance and 4x4 ordered dither.
// Process a small image and composite it over the full-resolution, muted film.
function pixels(canvas){
 const w=Math.round(Math.min(640,canvas.clientWidth/(innerWidth<=760?.85:2.7))),h=Math.round(w*9/16);
 if(!w||failed)return;
 const src=film.readyState>=2?film:source;
 if(src===source&&!source.naturalWidth)return;
 if(sample.width!==w){sample.width=w;sample.height=h}
 if(canvas.width!==w){canvas.width=w;canvas.height=h}
 ctx.drawImage(src,0,0,w,h);
 let bitmap;
 try{bitmap=ctx.getImageData(0,0,w,h)}catch{failed=true;outro.classList.add('video-fallback');return}
 const p=bitmap.data;
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
  const l=(p[k]*.299+p[k+1]*.587+p[k+2]*.114)/255;
  const threshold=(B4[(y&3)*4+(x&3)]+.5)/16;
  const v=clamp(l*1.58-.045);
  const lum=Math.floor(v*2+threshold)/2;
  p[k]=14+lum*195;p[k+1]=11+lum*115;p[k+2]=17+lum*220;p[k+3]=255;
 }
 canvas.getContext('2d').putImageData(bitmap,0,0);
}
const rows=[...document.querySelectorAll('#service-list details')];
const chapters=[...document.querySelectorAll('.process ol')];
function updateScrollScenes(){
 for(const row of rows){
  const edge=row.getBoundingClientRect().top;
  if(edge<-innerHeight||edge>innerHeight+80)continue;
  row.style.setProperty('--draw',paused?1:clamp((innerHeight-edge)/(innerHeight*.35)));
 }
 for(const section of chapters){
  const r=section.getBoundingClientRect();
  if(r.bottom<-80||r.top>innerHeight+80)continue;
  const visible=paused?1:clamp((innerHeight-r.top)/Math.min(innerHeight*.57,r.height*.86+45));
  const depth=paused?0:clamp((innerHeight-r.top)/(innerHeight+r.height))-.5;
  section.style.setProperty('--enter',String(1-visible));
  section.style.setProperty('--parallax',String(depth));
 }
}

function update(now){
 raf=0;
 if(document.hidden)return;
 const dt=Math.min(75,now-prev);
 if(dt>=(heroIn?15:1000/28)||dirty){
  if(!paused)elapsed+=dt;
  prev=now;
  if(footerIn)pixels(weave);
  if(heroIn)renderLogo(elapsed*.001);

  dirty=false;
 }
 if(!paused&&(heroIn||footerIn))raf=requestAnimationFrame(update);
}
function refresh(){
 scrollMotion();
 document.documentElement.classList.toggle('still',paused);

 if(!paused&&!document.hidden&&heroIn){
  if(tide.paused)tide.play().catch(()=>{});
 }else tide.pause();
 const play=!paused&&!document.hidden&&footerIn;
 if(play){film.play().catch(()=>{})}else film.pause();
 dirty=true;
 if(!raf)raf=requestAnimationFrame(update);
}
const observer=new IntersectionObserver(entries=>{
 for(const e of entries){
  if(e.target===hero)heroIn=e.isIntersecting;
  else if(e.target===outro)footerIn=e.isIntersecting;

 }
 refresh();
});
[hero,outro].forEach(el=>observer.observe(el));
document.addEventListener('visibilitychange',refresh);
window.addEventListener('resize',refresh);
source.onload=()=>{if(!failed)refresh()};
film.addEventListener('loadeddata',refresh);
function setMotion(off){
 paused=off;if(paused)for(const anim of document.getAnimations())if(anim.constructor===Animation)anim.finish();const b=$('.pause');
 b.setAttribute('aria-label',b.title=paused?'Play motion':'Pause motion');
 b.innerHTML=paused?'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 4L20 12 7 20Z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5v14m8-14v14" stroke="currentColor" stroke-width="3"/></svg>';
 refresh();
}
$('.pause').onclick=()=>setMotion(!paused);
reduced.onchange=()=>setMotion(reduced.matches);

const reveals=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(!entry.isIntersecting)continue;
  const target=entry.target;
  target.classList.add('played');
  reveals.unobserve(target);
  if(paused)continue;
  const items=target.querySelectorAll('h2, .process li, details');
  items.forEach((el,i)=>el.animate([{opacity:.05,transform:'translateY(42px)'},{opacity:1,transform:'none'}],{duration:670,delay:i*64,fill:'backwards',easing:'cubic-bezier(.18,.82,.2,1)'}));

 }
},{rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.block,footer').forEach(el=>reveals.observe(el));
document.addEventListener('toggle',({target:el})=>{
 if(!el.matches('details'))return;
 if(el.open&&!paused)el.lastElementChild.animate([{opacity:0,translate:'0 -12px'},{opacity:1,translate:'0 0'}],{duration:350,easing:'ease-out'});
},true);
function scrollMotion(){
 markVisibility();
 const root=document.documentElement;
 root.style.setProperty('--read',scrollY/Math.max(1,root.scrollHeight-innerHeight));
 const distance=Math.max(0,outro.getBoundingClientRect().bottom-innerHeight);
 outro.style.setProperty('--offset',(paused?0:-Math.min(distance,innerHeight)*.12)+'px');
 updateScrollScenes();
}
addEventListener('scroll',scrollMotion,{passive:true});
