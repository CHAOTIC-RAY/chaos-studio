const $=s=>document.querySelector(s);
const arrow='<svg aria-hidden="true"><use href="#arrow"/></svg>';
const media=name=>'/studio/media/'+name;
const number=n=>String(n).padStart(2,'0');
const price=p=>p.currency+' '+p.price;
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Indian/Maldives',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function tick(){$('time').textContent=clock.format(new Date())}
tick();setInterval(tick,1000);
const menu=$('#menu'),nav=$('#nav');
function setMenu(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open))}
menu.onclick=()=>{const opening=!nav.classList.contains('open');setMenu(opening);if(opening)nav.querySelector('a').focus({preventScroll:true})};
document.addEventListener('click',event=>{if(!menu.contains(event.target))setMenu(false)});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menu.focus()}
});
const links=[...nav.querySelectorAll('a')];
const first=links[0];
function highlight(){
 let current=first,best=-Infinity;
 for(const a of links){
  const pos=$(a.hash).getBoundingClientRect().top;
  if(pos<=innerHeight*.35&&pos>=best){current=a;best=pos}
 }
 if($('#contact').getBoundingClientRect().top<innerHeight*.55)current=null;
 for(const a of links){
  if(a===current)a.setAttribute('aria-current','location');
  else a.removeAttribute('aria-current');
 }
}
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('resize',highlight);
highlight();
function num(i){
 return '<span class="num" aria-hidden="true"><img src="'+media('0.svg')+'" alt=""><img src="'+media((i+1)+'.svg')+'" alt=""></span>';
}
function renderServices(){
 $('#service-list').innerHTML=services.map(([name,copy],i)=>
 '<details><summary>'+num(i%6)+name+'</summary><p>'+copy+'</p></details>'
).join('');
}
renderServices();
