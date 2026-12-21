'use strict';
const themes=['Plum','Paper','Afterdark','Signature'];
const money=c=>(c/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function calculate(d){
 const lines=d.items.map(v=>Math.round(Math.round(Number(v.rate)*100)*Math.round(Number(v.qty)*100)/100));
 const subtotal=lines.reduce((a,b)=>a+b,0),discount=Math.round(Number(d.discount)*100),tax=Math.round((subtotal-discount)*Math.round(Number(d.tax)*100)/10000);
 return {lines,subtotal,discount,tax,total:subtotal-discount+tax}
}
function loadImage(src){
 const img=new Image();img.src='../studio/media/'+src+'.svg';return img.decode().then(()=>img)
}
const assets=Promise.all([loadImage('logo'),loadImage('studio'),...['800 32px Syne','400 28px Anton','400 24px Mono','400 20px DM','500 24px DM'].map(s=>document.fonts.load(s))]);
function formatDate(d){
 const v=new Date(d+'T12:00:00');
 return isNaN(v)?'—':v.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})
}
function dueDate(d){
 if(d.due==='Custom date')return formatDate(d.custom);
 if(!d.due.endsWith('days')||!d.date)return d.due;
 const dt=new Date(d.date+'T12:00:00');dt.setDate(dt.getDate()+parseInt(d.due));
 return dt.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})
}
function drawInvoice(d,studio,theme,scale,images){
 const W=840,H=1188,ink='#161518',lav='#d690e8',plum='#28122c',red='#d22140',purple='#c16be0',light='#f8f7f5';
 const night=theme===2,warm=theme===1,bg=night?'#121215':warm?'#f6f1e8':'#ffffff',fg=night?light:ink,muted=night?'#bfb8c7':'#605c65',rule=night?'#424145':'#d5d1d6',accent=night?lav:warm?'#ad1938':'#79318e';
 const pages=[],bill=calculate(d);let c,y;
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function face(size,font){c.font=(font==='Syne'?'800 ':font==='bold'?'bold ':font==='mid'?'500 ':'400 ')+size+'px '+(['bold','mid'].includes(font)?'DM':font)+',Arial,sans-serif'}
 function text(value,x,y,size=18,color=fg,font='DM',align='left',max=736){
  let str=String(value??'');face(size,font);
  if(c.measureText(str).width>max)face(size*max/c.measureText(str).width,font);
  c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(str,x,y)
 }
 function label(s,x,y,col=muted,align='left'){text(s.toUpperCase(),x,y,14,col,'Mono',align)}
 function wrap(value,width,size=18){
  face(size,'DM');let parts=[];
  for(let p of String(value).split('\n')){
   let line='';
   for(let word of p.trim().split(/\s+/)){
    let next=line?line+' '+word:word;
    if(c.measureText(next).width>width&&line){parts.push(line);line=''}
    for(const ch of (line?' ':'')+word){if(c.measureText(line+ch).width>width){parts.push(line);line=''}line+=ch}
   }parts.push(line)
  }
  return parts
 }
 function mark(x,y,w,color,index=0){
  let img=images[index],h=w*(index?140/1150:334/245);
  let temp=document.createElement('canvas');temp.width=Math.ceil(w*scale);temp.height=Math.ceil(h*scale);
  let ctx=temp.getContext('2d');ctx.drawImage(img,0,0,temp.width,temp.height);ctx.globalCompositeOperation='source-in';ctx.fillStyle=color;ctx.fillRect(0,0,temp.width,temp.height);
  c.drawImage(temp,x,y,w,h)
 }
 function brand(x,y,sz,col,sub){
  face(sz,'Syne');let w=c.measureText('CHAOS').width;
  text('CHAOS',x,y,sz,col,'Syne');mark(x+1,y+7,w-2,sub,1)
 }
 function dots(x,y,w,h,col){
  c.fillStyle=col;
  for(let j=0;j<h;j+=9)for(let i=0;i<w;i+=9){
   let v=(Math.sin(i*.023+j*.031+Math.cos(j*.024)*2)+1)*.5;
   c.beginPath();c.arc(x+i,y+j,.42+3.7*v*(.38+.62*i/w),0,Math.PI*2);c.fill()
  }
 }
 function signature(){
  const paper='#faf7f0',black='#1b171f',soft='#635c66',line='#d7d1cc',lilac='#e0a7f4',berry='#cf163a';
  const cap=(s,x,y,align='left',color=soft)=>text(s.toUpperCase(),x,y,14,color,'Mono',align);
  function wordmark(x,y,k){
   c.save();c.translate(x,y);c.scale(k,k);
   mark(0,0,46,purple);brand(60,33,30,black,black);c.restore()
  }
  function ribbon(){
   // Each row follows a sweeping curve across the trimmed top-right corner.
   c.fillStyle=purple;
   for(let row=0;row<=30;row++){
    const v=row/30;
    c.beginPath();
    for(let col=0;col<=72;col++){
     const t=col/72;
     const x=415+492*t+32*v*Math.sin(t*4.6);
     const y=-173+438*t+85*Math.sin(t*7.8-1.55)+(v-.5)*(142+56*Math.cos(7.4*t-.6));
     const edge=Math.pow(Math.sin(Math.PI*v),.7);
     const shimmer=.5+.5*Math.cos(t*10.6+3.9*v-.85);
     const r=.28+(.42+.58*edge)*(.78+2.12*shimmer);
     c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)
    }
    c.fill()
   }
  }
  function start(table=true){
   const a=document.createElement('canvas');a.width=Math.round(W*scale);a.height=Math.round(H*scale);
   a.setAttribute('role','img');a.setAttribute('aria-label','Signature invoice page '+(pages.length+1));pages.push(a);
   c=a.getContext('2d',{alpha:false});c.scale(a.width/W,a.height/H);
   rect(0,0,W,H,paper);
   if(pages.length===1){
    ribbon();wordmark(52,42,.92);
    text('invoice',47,207,83,black,'Syne','left',466);
    face(83,'Syne');rect(54+Math.min(466,c.measureText('invoice').width),192,15,15,purple);
    text(d.number,54,249,18,black,'Mono','left',475);
    rect(52,279,736,2,black);
    cap('Billed to',52,314);
    let client=wrap(d.client||'Client name',378,26);
    client.forEach((s,i)=>text(s,52,349+i*30,26,black,'bold','left',374));
    y=350+client.length*30;
    if(d.contact.trim())for(let s of wrap(d.contact.trim().replace(/\n+/g,'\n'),375,17)){text(s,52,y-2,17,soft);y+=22}
    cap('Issued',472,318);text(formatDate(d.date),788,319,18,black,'mid','right',213);
    rect(472,335,316,1,line);
    cap('Due',472,369);text(dueDate(d),788,369,20,black,'bold','right',217);
    rect(472,378,29,4,berry);
    y=Math.max(420,y+15)
   }else{
    wordmark(52,39,.72);text(d.number,788,72,18,black,'Mono','right',450);y=118
   }
   if(table){
    rect(52,y,736,45,black);cap('Service',104,y+28,'left',paper);cap('Qty',481,y+28,'right',paper);
    cap('Rate',606,y+28,'right',paper);cap('Amount / '+d.currency,772,y+28,'right',paper);
    cap('No.',65,y+28,'left',lilac);y+=45
   }
  }
  const limit=1092;
  start();
  const amounts=[['Subtotal',bill.subtotal],...(bill.discount?[['Discount',-bill.discount]]:[]),...(bill.tax?[['Tax ('+d.tax+'%)',bill.tax]]:[])];
  const bank=[['Bank',studio.bank],['Account name',studio.owner],['Account no.',studio.account]].filter(v=>v[1]);
  const notes=d.note.trim()?wrap(d.note.trim(),bank.length?278:733,17):[];
  const h=bank.length?31+bank.length*27:0;
  const summary=30+28*amounts.length+94+30+Math.max(h,notes.length?31+22*Math.min(18,notes.length):0);
  d.items.forEach((it,i)=>{
   const lines=wrap(it.desc||'Service description',302,18);
   let first=true;
   while(lines.length){
    const itemHeight=29+23*lines.length;
    const last=i===d.items.length-1;
    if((itemHeight<=limit-163&&y+itemHeight>limit)||
       (last&&itemHeight+summary<=limit-163&&y+itemHeight+summary>limit)||
       y+29+Math.min(lines.length,2)*23>limit)start();
    const chunk=lines.splice(0,Math.max(1,Math.floor((limit-y-29)/23)));
    if(first){
     text(String(i+1).padStart(2,'0'),65,y+32,14,soft,'Mono');
     text(it.qty+(it.unit==='Hour'?' h':''),481,y+33,18,black,'DM','right',67);
     text(money(Math.round(Number(it.rate)*100)),606,y+33,17,black,'DM','right',113);
     text(money(bill.lines[i]),772,y+33,18,black,'bold','right',155)
    }
    chunk.forEach((s,j)=>text(s,104,y+33+23*j,first&&!j?18:16.5,first&&!j?black:soft,first&&!j?'bold':'DM','left',306));
    y+=chunk.length*23+29;rect(52,y,736,1,line);first=false
   }
  });
  if(y+summary>limit)start(false);
  y+=14;
  for(const [s,val] of amounts){text(s,472,y+18,17,soft);text(money(val),772,y+18,17,black,'mid','right',190);y+=28}
  y+=16;
  rect(52,y,736,94,plum);
  text('Total due',75,y+57,26,paper,'mid');
  const value=money(bill.total);
  face(49,'Syne');const width=Math.min(436,c.measureText(value).width);
  text(d.currency,763-width-15,y+60,22,lilac,'Mono','right',58);
  text(value,763,y+61,49,paper,'Syne','right',436);
  y+=124;
  if(bank.length){
   cap('Payment details',52,y+12,'left',black);
   bank.forEach(([k,v],i)=>{text(k,52,y+43+27*i,16,soft);text(v,184,y+43+27*i,17,black,i===2?'Mono':'mid','left',285)})
  }
  if(notes.length){
   let x=bank.length?510:52;cap('Note',x,y+12,'left',black);y+=43;
   for(let s of notes){
    if(y>limit){start(false);cap('Note continued',52,y);x=52;y+=32}
    text(s,x,y,17,soft);y+=22
   }
  }
  pages.forEach((p,i)=>{
   c=p.getContext('2d');rect(52,1112,736,1.5,black);
   rect(52,1141,10,10,berry);
   text((studio.name||'CHAOS STUDIO').toUpperCase(),74,1152,15,black,'Mono','left',184);
   text(studio.place,280,1152,16,soft,'DM','left',190);
   text(studio.phone,490,1152,16,black,'mid','left',205);
   text((i+1)+' / '+pages.length,788,1152,14,soft,'Mono','right',77)
  });return pages
 }
 if(theme===3)return signature();
 function create(){
  let page=document.createElement('canvas');page.width=Math.round(W*scale);page.height=Math.round(H*scale);
  page.setAttribute('aria-label',themes[theme]+' invoice page '+(pages.length+1));page.setAttribute('role','img');
  c=page.getContext('2d',{alpha:false});c.scale(page.width/W,page.height/H);pages.push(page);rect(0,0,W,H,bg);
  if(pages.length>1){
   brand(52,64,30,fg,accent);text(d.number,788,65,22,fg,'Mono','right',440);y=124
  }else{
   if(theme===0){
    rect(0,0,W,243,plum);dots(496,1,348,241,'#793595');mark(617,-38,211,lav);
    brand(52,61,35,light,lav);text('INVOICE',50,210,99,light,'Anton');
    text(d.number,344,207,17,lav,'Mono','left',146)
   }else if(warm){
    rect(52,40,736,5,ink);mark(53,65,43,purple);brand(112,96,31,ink,ink);label('Billing document',788,88,muted,'right');
    text('invoice',48,219,84,ink,'Syne');rect(525,201,16,16,purple);text(d.number,788,216,19,ink,'Mono','right',224)
   }else{
    rect(0,0,W,208,lav);mark(54,38,91,ink);text('INVOICE',788,165,156,ink,'Anton','right');
    rect(0,208,W,53,'#28232c');label('Chaos Studio',52,240,light);text(d.number,788,242,19,lav,'Mono','right',425)
   }
   let top=night?305:284;
   label('Billed to',52,top,accent);label('Issued by',449,top,accent);
   const client=wrap(d.client||'Client name',355,26);
   client.forEach((s,i)=>text(s,52,top+37+i*30,26,fg,'bold','left',353));
   let details=d.contact?wrap(d.contact.trim().replace(/\n+/g,'\n'),350,17):[];
   details.forEach((s,i)=>text(s,52,top+36+client.length*30+22*i,17,muted));
   text((studio.name||'CHAOS STUDIO').replace(/chaos/ig,'CHAOS'),449,top+37,24,fg,'bold','left',339);
   text(studio.place,449,top+65,17,muted,'DM','left',335);text(studio.phone,449,top+88,17,muted,'DM','left',335);
   y=top+Math.max(112,client.length*30+details.length*22+60);
   rect(52,y,736,1,rule);label('Issued',52,y+33);text(formatDate(d.date),143,y+34,18,fg,'mid');
   label('Due',449,y+33);text(dueDate(d),788,y+34,18,fg,'mid','right',240);y+=64
  }
  rect(52,y,736,44,warm?ink:night?'#29272d':'#f1e4f6');
  const col=warm?light:night?lav:plum;
  label('Description',66,y+28,col);label('Qty',465,y+28,col,'right');label('Rate',597,y+28,col,'right');label('Amount / '+d.currency,774,y+28,col,'right');y+=44
 }
 function reserve(h){if(y+h>1094)create()}
 create();
 d.items.forEach((item,i)=>{
  const rows=wrap(item.desc||'Service description',300);
  let first=true;
  while(rows.length){
   reserve(56);
   const chunk=rows.splice(0,Math.max(1,Math.floor((1094-y-34)/24)));
   chunk.forEach((s,j)=>text(s,66,y+34+j*24,18,j||!first?muted:fg,j||!first?'DM':'mid'));
   if(first){
    text(item.qty+(item.unit==='Hour'?' h':''),465,y+34,18,fg,'DM','right',86);
    text(money(Math.round(Number(item.rate)*100)),597,y+34,17,fg,'DM','right',119);
    text(money(bill.lines[i]),774,y+34,18,fg,'bold','right',159)
   }
   first=false;y+=chunk.length*24+24;rect(52,y,736,1,rule)
  }
 });
 const extras=bill.tax||bill.discount?[['Subtotal',bill.subtotal],...(bill.discount?[['Discount',-bill.discount]]:[]),...(bill.tax?[['Tax ('+d.tax+'%)',bill.tax]]:[])]:[];
 const note=d.note?wrap(d.note,710,16):[];
 const payment=[['Bank',studio.bank],['Account name',studio.owner],['Account number',studio.account]].filter(r=>r[1]);
 const box=payment.length?63+29*payment.length:0;
 reserve(116+extras.length*30+box+Math.min(note.length,4)*22);
 y+=17;
 for(let [title,val] of extras){text(title,421,y+17,17,muted);text(money(val),774,y+17,17,fg,'Mono','right',220);y+=30}
 if(!warm)rect(52,y,736,78,night?lav:plum);
 else rect(52,y+76,736,3,red);
 const tc=warm||night?ink:light;
 text('Total due',warm?52:72,y+49,24,tc,'mid');text(d.currency+' '+money(bill.total),warm?788:767,y+51,37,warm?accent:tc,'Syne','right',530);y+=110;
 if(payment.length){
  label('Payment information',52,y+15,accent);y+=43;
  for(const [key,val] of payment){text(key,52,y,17,muted);text(val,237,y,18,fg,key==='Account number'?'Mono':'mid','left',548);y+=29}
  y+=13
 }
 for(const s of note){reserve(28);text(s,52,y+16,16,muted);y+=22}
 pages.forEach((page,i)=>{
  c=page.getContext('2d');rect(52,1114,736,1,rule);
  if(night)brand(53,1148,22,light,lav);else {mark(52,1130,22,warm?red:plum);label('Chaos Studio',89,1152,fg)}
  if(warm)dots(287,1134,250,25,red);
  text((i+1)+' / '+pages.length,788,1153,15,muted,'Mono','right')
 });
 return pages
}
// Keep all document data on the device. Each A4 page uses the same renderer as the preview.
function pdfBlob(pages){
 const enc=new TextEncoder(),parts=[],offsets=[0];let bytes=0;
 function add(value){const b=typeof value==='string'?enc.encode(value):value;parts.push(b);bytes+=b.length}
 function obj(value){offsets.push(bytes);add((offsets.length-1)+' 0 obj\n'+value+'\nendobj\n')}
 add('%PDF-1.4\n');obj('<< /Type /Catalog /Pages 2 0 R >>');
 obj('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 pages.forEach((page,i)=>{
  const n=3+3*i,cmd='q 595.28 0 0 841.89 0 0 cm /Sheet Do Q';
  obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Sheet '+(n+2)+' 0 R >> >> /Contents '+(n+1)+' 0 R >>');
  obj('<< /Length '+cmd.length+' >>\nstream\n'+cmd+'\nendstream');
  const raw=atob(page.toDataURL('image/jpeg',.96).split(',')[1]);
  offsets.push(bytes);add((n+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+page.width+' /Height '+page.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+raw.length+' >>\nstream\n');
  add(Uint8Array.from(raw,ch=>ch.charCodeAt(0)));add('\nendstream\nendobj\n')
 });
 const start=bytes;
 add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');
 return new Blob(parts,{type:'application/pdf'})
}
