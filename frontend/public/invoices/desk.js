'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={history:'M3 5v5h5 M3 10a9 9 0 1 1 1 7 M12 7v5l3 2',settings:'M4 7h8m4 0h4M4 17h3m4 0h9 M12 7a2 2 0 1 0 4 0a2 2 0 0 0-4 0 M7 17a2 2 0 1 0 4 0a2 2 0 0 0-4 0',plus:'M5 12h14M12 5v14',close:'M6 6l12 12M18 6L6 18',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',arrow:'M5 12h14m-6-6 6 6-6 6',bolt:'M14 2 4 14h7l-1 8 10-13h-7Z',expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',copy:'M8 8h12v13H8zM4 15H3V3h12v1',trash:'M4 6h16m-14 0 1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7'};
const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
$$('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const key='chaos.invoice.v1',dialog=$('#dialog'),panel=$('#panel');
const order=[4,5,6,3,1,0,2];
const units=['Item','Hour','Project'],presets=['Custom jersey design','Print-ready artwork','Photo / video shoot','Brand identity','Social media design','Revision'];
const blank=()=>({desc:'',qty:'1',unit:'Item',rate:''});
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Indian/Maldives'}).format(new Date());
const studioDefaults={name:'CHAOS Studio',place:'Malé, Maldives',phone:'+960 9401011',bank:'',owner:'',account:'',note:'Thank you for choosing CHAOS Studio. We appreciate your business!'};
let state={studio:{...studioDefaults},docs:[],id:null,style:3},readOnly=false;
try{const raw=localStorage.getItem(key);if(raw)state=JSON.parse(raw)}catch{readOnly=true}
let images,active=state.docs.find(x=>x.id===state.id),timer,toastTimer,ready=false;
function toast(msg){
 const t=$('#toast');(dialog.open?dialog:document.body).append(t);t.textContent=msg;t.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3700)
}
function make(source){
 let seq=1,num;do{num='INV-'+today().replaceAll('-','').slice(2)+'-'+String(seq++).padStart(2,'0')}while(state.docs.some(v=>v.number===num));
 return {client:'',contact:'',due:'Upon receipt',currency:'MVR',items:[blank()],discount:'',tax:'',note:state.studio.note,theme:state.style,...(source?structuredClone(source):{}),id:crypto.randomUUID(),number:num,date:today(),custom:''}
}
if(!active)active=make();
function persist(record=true){
 if(record){state.docs=state.docs.filter(v=>v.id!==active.id);state.docs.unshift(active);state.id=active.id}
 try{if(readOnly)throw Error();localStorage.setItem(key,JSON.stringify(state));$('#save').textContent=record?'Saved locally':'On this device'}
 catch{$('#save').textContent='Not saved';if(!readOnly)toast('Storage unavailable. Download your PDF before leaving.')}
}
function amount(){const b=calculate(active);return Number.isFinite(b.total)?active.currency+' '+money(b.total):'Check rates'}
function update(){
 const b=calculate(active);
 $('#total').textContent=amount();$('#total').classList.toggle('negative',b.total<0);
 $('#summary').innerHTML=[['Subtotal',b.subtotal],...(b.discount?[['Discount',-b.discount]]:[]),...(b.tax?[['Tax',b.tax]]:[]),['Total due',b.total]].map(([k,v])=>'<div class="totalrow"><span>'+k+'</span><span>'+active.currency+' '+(Number.isFinite(v)?money(v):'—')+'</span></div>').join('');
 $$('.lineamt').forEach((e,i)=>e.textContent=Number.isFinite(b.lines[i])?money(b.lines[i]):'—');
 $('#duebox').hidden=active.due!=='Custom date';$('#unit').textContent=active.currency;$('#custom').min=active.date;
 clearTimeout(timer);timer=setTimeout(renderPaper,180)
}
function renderPaper(){
 if(!ready)return;
 const pages=drawInvoice(active,state.studio,active.theme,1,images);
 $('#paper').replaceChildren(...pages);
 $('#count').textContent='A4  /  '+pages.length+(pages.length===1?' page':' pages');
 $$('.styles button').forEach((e,i)=>e.setAttribute('aria-pressed',Number(e.dataset.id)===active.theme))
}
function listItems(){
 $('#items').innerHTML=active.items.map((v,i)=>`<div class="item" data-idx="${i}"><label>Service ${i+1}<textarea rows="2" data-prop="desc" maxlength="600" placeholder="Describe the work">${esc(v.desc)}</textarea></label>
 <div class="row"><label>Unit<select data-prop="unit">${units.map(u=>'<option '+(u===v.unit?'selected':'')+'>'+u+'</option>').join('')}</select></label>
 <label>Qty<input maxlength="9" inputmode="decimal" data-prop="qty" value="${esc(v.qty)}"></label>
 <label>Rate<input maxlength="12" inputmode="decimal" data-prop="rate" value="${esc(v.rate)}" placeholder="0.00"></label></div>
 <div class="linefoot"><div class="flex"><button data-do="copy" aria-label="Duplicate line ${i+1}">${icon('copy')}Copy</button><button data-do="remove" class="remove" aria-label="Remove line ${i+1}">${icon('trash')}Remove</button></div><b class="lineamt"></b></div></div>`).join('');
 update()
}
function fill(){
 $$('[data-f]').forEach(e=>e.value=active[e.dataset.f]);
 $('#clients').innerHTML=[...new Set(state.docs.map(v=>v.client).filter(Boolean))].map(t=>'<option value="'+esc(t)+'"></option>').join('');
 $('#payment').textContent=state.studio.account?state.studio.bank+' · •••• '+state.studio.account.slice(-4):'Add bank details or import them from your invoice PDF.';
 listItems();renderPaper()
}
$('.styles').innerHTML=order.map(i=>'<button data-do="style" data-id="'+i+'">'+themes[i]+'</button>').join('');
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.dataset.f){
  active[el.dataset.f]=el.value;
  if(el.id==='client'){
   const hit=state.docs.find(x=>x.id!==active.id&&x.client===el.value);
   if(hit&&!active.contact)$('#contact').value=active.contact=hit.contact
  }
 }else if(el.dataset.prop)active.items[el.closest('.item').dataset.idx][el.dataset.prop]=el.value;
 else return;
 persist();update()
});
function modal(title,html,cls=''){
 dialog.className=cls;$('#modalTitle').textContent=title;panel.innerHTML=html;dialog.showModal();dialog.scrollTop=0
}
function close(){dialog.close();$('#toast').hidden=true}
function setView(key){document.body.dataset.view=key;window.scrollTo(0,0);if(key==='preview')renderPaper()}
function openDoc(doc){
 active=doc;close();setView('edit');fill();persist()
}
function historyList(){
 modal('Invoices','<p>Saved on this browser only. Clearing site data removes your drafts. Export a backup to move to another device.</p>'+
 '<div class="flex"><button class="border" data-do="backup">Export backup</button><button class="border" data-do="restore">Restore</button></div><input id="restorefile" type="file" accept="application/json,.json" hidden>'+
 (state.docs.length?state.docs.map((v,i)=>`<div class="record"><button data-do="open" data-id="${i}">${esc(v.client||'Untitled')}<small>${esc(v.number)} · ${v.currency} ${money(calculate(v).total)}</small></button>
 <button class="plain" data-do="duplicate" data-id="${i}" aria-label="Duplicate invoice">${icon('copy')}</button>
 <button class="plain danger" data-do="delete" data-id="${i}" aria-label="Delete invoice">${icon('trash')}</button></div>`).join(''):'<p>Your first invoice will appear here when you edit it.</p>'));
 $('#restorefile').onchange=async e=>{
  try{
   const f=e.target.files[0];if(!f)return;if(f.size>5000000)throw Error();
   const v=JSON.parse(await f.text());
   if(!v.studio||Object.keys(studioDefaults).some(k=>typeof v.studio[k]!=='string')||![0,1,2,3,4,5,6].includes(v.style)||!Array.isArray(v.docs))throw Error();
   for(const a of v.docs){
    if(!a||Object.keys(make()).some(k=>k!=='items'&&k!=='theme'&&typeof a[k]!=='string')||![0,1,2,3,4,5,6].includes(a.theme)||!['USD','MVR','GBP','EUR','AED','INR'].includes(a.currency)||!Array.isArray(a.items)||a.items.length<1||a.items.length>60||a.items.some(i=>!units.includes(i.unit)||Object.keys(blank()).some(k=>typeof i[k]!=='string'||i[k].length>600)))throw Error()
   }
   if(!confirm('Replace local invoices and settings with this backup?'))return;
   localStorage.setItem(key,JSON.stringify(v));location.reload()
  }catch{toast('Could not restore this backup. Check the file or storage space.')}
 }
}
function settings(){
 const labels={name:'Studio name',place:'Location',phone:'Contact',bank:'Bank',owner:'Account name',account:'Account number',note:'Default note for new invoices'};
 modal('Studio settings','<p>Studio and bank details apply to all invoices in this browser. No uploads.</p><button class="border" data-do="import">Import payment details from PDF</button><input type="file" id="pdf" hidden accept=".pdf,application/pdf"><p class="hint">Choose your CHAOS Studio spreadsheet PDF to fill in the bank fields, then check them before saving.</p>'+
 Object.entries(labels).map(([k,title])=>'<label>'+title+'<input maxlength="'+(k==='note'?400:72)+'" id="s-'+k+'" value="'+esc(state.studio[k])+'"></label>').join('')+'<button data-do="apply" class="primary">Save settings</button>');
 $('#pdf').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
   const bank=await readBank(file);
   for(const k of ['owner','bank','account'])$('#s-'+k).value=bank[k];
   toast('Details found. Review the three fields and save.')
  }catch{toast('Use the original spreadsheet PDF, or enter bank details below.')}
 }
}
// Read only the payment block in the original spreadsheet PDF format, locally.
async function readBank(file){
 if(file.size>5000000)throw Error();
 const bytes=new Uint8Array(await file.arrayBuffer()),raw=new TextDecoder('latin1').decode(bytes);
 if(!raw.startsWith('%PDF'))throw Error();
 for(const m of raw.matchAll(/\bstream\r?\n/g)){
  let start=m.index+m[0].length,end=raw.indexOf('endstream',start);
  const length=raw.slice(Math.max(0,m.index-240),m.index).match(/\/Length\s+(\d+)[^/]*?(?:\/Filter[^>]*)?>>\s*$/);
  if(length&&start+Number(length[1])<=end&&end-(start+Number(length[1]))<=2)end=start+Number(length[1]);
  else if(bytes[end-1]===10){end--;if(bytes[end-1]===13)end--}
  if(bytes[start]!==120||end<start||end-start>150000)continue;
  try{
   const stream=new Blob([bytes.slice(start,end)]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
   let str='';for(;;){let {value,done}=await stream.read();if(done)break;str+=new TextDecoder().decode(value);if(str.length>250000){await stream.cancel();break}}
   if(!str.includes(' Tj'))continue;
   const parts=str.split('ET').map(chunk=>Array.from(chunk.matchAll(/<([0-9a-f]{4})>\s*Tj/gi),v=>String.fromCharCode(parseInt(v[1],16)+29)).join('').trim());
   const find=label=>parts[parts.indexOf(label)+1];
   if(parts.includes('Payment Information')&&parts.includes('Account Name:')&&parts.includes('Bank:')&&parts.includes('Account Number:')&&/^\d{6,24}$/.test(find('Account Number:')))return {owner:find('Account Name:'),bank:find('Bank:'),account:find('Account Number:')}
  }catch{}
 }
 throw Error()
}
function gallery(){
 if(!ready)return toast('Loading artwork…');
 const sample={...make(),client:'Example Client',contact:'Malé, Maldives',number:'INV-261221-01',date:'2026-12-21',due:'Within 24 hours',discount:'500',items:[{desc:'Custom jersey design\nFour print-ready variations',unit:'Item',qty:'4',rate:'200'},{desc:'Photo and video shoot\nStudio session',unit:'Hour',qty:'2.5',rate:'1000'},{desc:'Social media artwork',unit:'Item',qty:'3',rate:'250'}],note:studioDefaults.note};
 const descriptions=['A plum masthead and dotted studio artwork on white.','Warm paper with a purple header detail and cherry-red totals.','A lilac headline on a dark page for digital delivery.','Warm paper, a purple halftone wave and a plum total.','Lilac orbital artwork with payment details beside the balance.','A vertical title, a wide total and room for bank details.','The amount due comes first in a racing-inspired header.'];
 modal('Invoice designs','<p>Sample invoice · Choose a style to apply it to your own details.</p><div class="cards">'+order.map(i=>'<article><div></div><h3>'+themes[i]+'</h3><p>'+descriptions[i]+'</p><button class="primary" data-do="style" data-id="'+i+'">Use '+themes[i]+'</button></article>').join('')+'</div>','gallery');
 $$('.cards article div').forEach((el,i)=>{
  i=order[i];let page=drawInvoice(sample,{...studioDefaults,bank:'Bank of Maldives',owner:'Example account',account:'•••• •••• ••••'},i,1,images)[0];el.append(page);
  page.onclick=()=>{modal(themes[i]+' · Sample','<button class="link" data-do="designs">All designs</button>','zoom');panel.append(page);page.onclick=null}
 })
}
function saveFile(blob,name){
 const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),60000)
}
function validate(){
 let check=(val,negative=false)=>new RegExp(negative?'^-?\\d{1,8}(?:\\.\\d{1,2})?$':'^\\d{1,8}(?:\\.\\d{1,2})?$').test(val);
 if(active.contact.split(/\n/).length>6)return 'Use up to six lines of client details.';
 if(!active.number.trim()||!active.date||!active.client.trim()||!$('#date').validity.valid)return 'Enter an invoice number, issue date and client.';
 if(state.docs.some(v=>v.id!==active.id&&v.number.trim().toUpperCase()===active.number.trim().toUpperCase()))return 'That invoice number is in use. Choose another.';
 if(active.due==='Custom date'&&(!active.custom||active.custom<active.date))return 'Choose a due date on or after the issue date.';
 for(const [i,it] of active.items.entries()){
  if(!it.desc.trim()||!check(it.qty)||Number(it.qty)<=0||!check(it.rate,true))return 'Check description, quantity and rate on line '+(i+1)+'. Use up to two decimals.'
 }
 if(!check(active.discount||'0')||!check(active.tax||'0')||Number(active.tax)>100||calculate(active).total<0||!Number.isSafeInteger(calculate(active).total))return 'Check discounts, tax and total.';
 return ''
}
function addLine(item){
 if(active.items.length>=60)return toast('Maximum 60 lines per invoice.');
 active.items.push(item);persist();listItems();$$('.item textarea').at(-1).focus()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b)return;
 const cmd=b.dataset.do,i=Number(b.dataset.id),row=Number(b.closest('.item')?.dataset.idx);
 switch(cmd){
 case 'edit':case 'preview':setView(cmd);break;
 case 'close':close();break;
 case 'settings':settings();break;
 case 'import':$('#pdf').click();break;
 case 'apply':
  for(const k of Object.keys(studioDefaults))state.studio[k]=$('#s-'+k).value.trim();
  persist(false);close();fill();break;
 case 'library':historyList();break;
 case 'backup':saveFile(new Blob([JSON.stringify(state)],{type:'application/json'}),'Chaos-invoices-'+today()+'.json');break;
 case 'restore':$('#restorefile').click();break;
 case 'open':openDoc(state.docs[i]);break;
 case 'new':openDoc(make());break;
 case 'duplicate':openDoc(make(state.docs[i]));break;
 case 'delete':
  if(confirm('Delete this invoice from this device?')){
   const deleted=state.docs.splice(i,1)[0];
   if(active.id===deleted.id){active=state.docs[0]||make();state.id=active.id;fill()}
   persist(false);historyList()
  }break;
 case 'presets':
  modal('Quick add',presets.map((s,j)=>'<button class="border" data-do="preset" data-id="'+j+'">'+s+'</button>').join(''));break;
 case 'preset':{
  close();let desc=presets[i],prev=state.docs.filter(s=>s.currency===active.currency).flatMap(s=>s.items).find(v=>v.desc===desc&&v.rate);
  let v={desc,unit:prev?.unit||(i===2?'Hour':'Item'),qty:'1',rate:prev?.rate||''};
  if(!active.items[0].desc&&!active.items[0].rate){active.items[0]=v;persist();listItems();$('.item [data-prop=rate]').focus()}else addLine(v);break
 }
 case 'add':addLine(blank());break;
 case 'copy':addLine({...active.items[row]});break;
 case 'remove':
  if((active.items[row].desc||active.items[row].rate)&&!confirm('Remove this line?'))return;
  if(active.items.length===1)active.items=[blank()];else active.items.splice(row,1);persist();listItems();break;
 case 'style':active.theme=state.style=i;persist();renderPaper();if(dialog.open){close();setView('preview')}break;
 case 'designs':gallery();break;
 case 'zoom':if(ready){modal('Invoice preview','','zoom');panel.append(...drawInvoice(active,state.studio,active.theme,1.6,images))}break;
 case 'download':{
  if(!ready)return toast('Loading artwork…');
  const error=validate();if(error){setView('edit');toast(error);return}
  if(!state.studio.account&&!confirm('Export without bank details? Add them in Studio settings if needed.'))return;
  persist();try{
   const scale=active.items.reduce((n,s)=>n+s.desc.length,0)>5000?1.35:2;
   const pages=drawInvoice(active,state.studio,active.theme,scale,images);
   saveFile(pdfBlob(pages),active.number.replace(/[^A-Za-z0-9_-]/g,'_')+'.pdf');
   toast('PDF ready · '+pages.length+(pages.length===1?' page':' pages'))
  }catch{toast('Could not export. Try a shorter invoice.')}break
 }
 }
});
$('#paper').onclick=()=>document.querySelector('[data-do=zoom]').click();
fill();
assets.then(result=>{images=result;ready=true;renderPaper();if(location.hash==='#designs')gallery()}).catch(()=>toast('Artwork could not load. Refresh to retry.'));
