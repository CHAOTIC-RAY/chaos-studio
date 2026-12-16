// Cards and comparison use the same project scope and quote link.
function renderPackages(){
 const list=$('#package-list'),panel=$('#comparison'),toggle=$('.compare-toggle');
 const narrow=matchMedia('(max-width: 999px)');
 const topics={other:"Additional items",logo:'Logo design',paper:'Letterhead',jersey:'Jersey design',print:'Print design',posts:'Social posts',reels:'Reels',strategy:'Content strategy'};
 const pair=[0,Math.min(1,packages.length-1)];
 function quote(p,compact=false){
  const url=whatsapp+'?text='+encodeURIComponent('Hi Chaos Studio, I’d like to discuss the '+p.name+'.');
  return '<a class="ask" aria-label="Enquire on WhatsApp about '+p.name+'" target="_blank" rel="noopener" href="'+url+'">'+(compact?'Enquire':'Enquire on WhatsApp')+arrow+'</a>';
 }
 const check='<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 10 4.3 4.3L17 5"/></svg>';
 // Five distinct print motifs, cut from a common halftone screen.
 function motif(id){
  const repeat=(count,shape)=>Array.from({length:count},(_,i)=>'<g transform="rotate('+360*i/count+')">'+shape+'</g>').join('');
  const shapes={
   starter:repeat(12,'<path d="M-10 0 -14 -95 14 -95 10 0Z"/>'),
   'business-booster':[-52,0,52].map(y=>'<path transform="translate(0 '+y+')" d="M-72 33V-7L0 -44 72 -7V33L0 -3Z"/>').join(''),
   'complete-branding':repeat(3,'<use href="#mark-outline" transform="scale(.28) translate(-122.5 -292)"/>')+'<circle r="9"/>',
   'event-marketing':'<path d="M-23 -99H59L6 -16H73L-54 106 -19 20H-78Z"/>',
   'monthly-social':repeat(8,'<ellipse cy="-50" rx="21" ry="46" fill="none" stroke="currentColor" stroke-width="12"/>')
  };
  return '<svg aria-hidden="true" class="print" viewBox="-105 -105 210 210" fill="currentColor"><g>'+(shapes[id]||shapes.starter)+'</g></svg>';
 }
 list.innerHTML=packages.map((p,i)=>'<article class="plan" data-plan="'+p.id+'" aria-labelledby="plan-'+p.id+'">'+
  '<div class="plan-head">'+motif(p.id)+'<h3 id="plan-'+p.id+'">'+p.title+'</h3>'+
  '<div class="rate"><span>'+p.currency+'</span> '+p.price+'</div></div>'+
  '<div class="scope">'+(p.recommended?'<div class="recommended label"><i class="mark"></i>Studio pick</div>':'')+
  '<ul>'+Object.values(p.features).map(([,detail])=>'<li>'+check+'<span>'+detail+'</span></li>').join('')+'</ul>'+quote(p)+'</div></article>').join('');
 const entering=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   const card=entry.target;
   entering.unobserve(card);
   if(paused)continue;
   const delay=Math.max(0,Math.round((entry.boundingClientRect.left-list.getBoundingClientRect().left)/entry.boundingClientRect.width))*80;
   card.animate([{opacity:.14,translate:'0 38px'},{opacity:1,translate:'0 0'}],{duration:580,delay,easing:'cubic-bezier(.18,.8,.22,1)',fill:'backwards'});
   card.querySelector('.print').animate([{scale:'.6',rotate:'-26deg'},{scale:'1',rotate:'0deg'}],{duration:880,delay,fill:'backwards',easing:'cubic-bezier(.19,.84,.16,1)'});
  }
 },{rootMargin:'0px 0px -4%'});
 [...list.children].forEach(card=>entering.observe(card));
 function selector(p,i){
  if(!narrow.matches)return p.title;
  return '<label class="choice"><span>'+p.title+'</span><select aria-label="Package '+(i+1)+'">'+packages.map((option,k)=>
   '<option value="'+k+'"'+(p===option?' selected':'')+'>'+option.title+'</option>').join('')+'</select></label>';
 }
 function compare(){
  if(panel.hidden)return;
  const plans=narrow.matches?pair.map(i=>packages[i]):packages;
  const headers=plans.map((p,i)=>'<th scope="col">'+selector(p,i)+'<strong>'+price(p)+'</strong></th>').join('');
  const body=Object.entries(topics).map(([key,label])=>{
   if(!plans.some(p=>p.features[key]))return '';
   return '<tr><th scope="row">'+label+'</th>'+plans.map(p=>'<td>'+(p.features[key]?.[0]||'<span class="missing" aria-label="Not listed">—</span>')+'</td>').join('')+'</tr>';
  }).join('');
  panel.innerHTML='<table aria-label="Compare packages"><thead><tr><th scope="col">Starting price</th>'+headers+'</tr></thead><tbody>'+body+'</tbody><tfoot><tr><th scope="row">WhatsApp</th>'+plans.map(p=>'<td>'+quote(p,true)+'</td>').join('')+'</tr></tfoot></table>';
  panel.querySelectorAll('select').forEach((select,i)=>select.onchange=()=>{
   const next=Number(select.value);
   if(next===pair[1-i])pair[1-i]=pair[i];
   pair[i]=next;compare();panel.querySelectorAll('select')[i].focus({preventScroll:true});
  });
 }
 toggle.onclick=()=>{
  list.hidden=!list.hidden;panel.hidden=!list.hidden;
  toggle.setAttribute('aria-expanded',String(list.hidden));
  toggle.querySelector('span').textContent=list.hidden?'Show packages':'Compare packages';
  compare();
  if(!paused)(panel.hidden?list:panel).animate([{opacity:.2,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:280,easing:'ease-out'});
  scrollMotion();
 };
 narrow.onchange=compare;
 compare();
}
