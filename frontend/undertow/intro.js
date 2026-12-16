const head=document.querySelector('header'), matrix=$('.matrix');
let began=null;
function markVisibility(){
 const box=hero.getBoundingClientRect(), cutoff=head.offsetHeight;
 head.classList.toggle('scrolled',scrollY>36);
 // Only reset under the opaque header, never while letters are visible.
 if(box.bottom<=cutoff||box.top>=innerHeight)began=null;
 const sc=clamp(-box.top/box.height);
 hero.style.setProperty('--offsetY',(paused?0:sc*box.height*.16)+'px');
 hero.style.setProperty('--titleY',(paused?0:-sc*box.height*.094)+'px');
 return Math.min(innerHeight,box.bottom)-Math.max(cutoff,box.top);
}
function animateIntro(){
 if(paused)return;
 hero.querySelectorAll('.pretitle,.huge,.crest p').forEach((el,i)=>{
  el.getAnimations().forEach(a=>a.cancel());
  el.animate([
   {opacity:0,transform:'translateY(39px)',clipPath:'inset(0 0 92% 0)'},
   {opacity:1,transform:'none',clipPath:'inset(-18% -5%)'}
  ],{duration:910,delay:90*i,easing:'cubic-bezier(.17,.8,.14,1)',fill:'backwards'});
 });
}
function renderLogo(t){
 const shown=markVisibility();
 if(began===null){
  // Hold the dots until the lower word is approaching the viewport.
  const trigger=min(innerHeight*.66,matrix.getBoundingClientRect().top-hero.getBoundingClientRect().top-head.offsetHeight-65);
  if(shown>max(0,trigger)){began=t;animateIntro()}
 }
 if(paused&&began!==null)began=t-4;
 const age=paused?4:began===null?0:t-began;
 assemble(age,t);
 if(!tide.requestVideoFrameCallback)drawWave();
}
for(const image of hero.querySelectorAll('img'))image.addEventListener('load',refresh);
document.fonts.ready.then(refresh);

setMotion(paused);
