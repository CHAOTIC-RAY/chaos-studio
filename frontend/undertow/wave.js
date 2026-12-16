// All effects share the same clock as the footer.
const TAU=Math.PI*2, {sin,cos,min,max}=Math;
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
const rand=n=>{const k=Math.sin(n*4.153+2.7)*44387.11;return k-Math.floor(k)};
function paintSurface(element,cap=1720){
 const w=element.clientWidth,h=element.clientHeight;
 if(!w||!h)return null;
 const ratio=min(max(1.15,devicePixelRatio||1),2.3,cap/w);
 const width=Math.round(w*ratio),height=Math.round(h*ratio);
 if(element.width!==width||element.height!==height){element.width=width;element.height=height}
 const c=element.getContext('2d');
 c.setTransform(width/w,0,0,height/h,0,0);
 c.clearRect(0,0,w,h);
 return {c,w,h};
}
function assemble(age,t){
 const screen=paintSurface($('#grains'));if(!screen)return;
 const {w,h,c}=screen,parent=$('.matrix img').getBoundingClientRect(),bounds=$('#grains').getBoundingClientRect();
 const k=parent.width/1150;
 c.fillStyle='#efb4ff';c.beginPath();
 for(let i=0;i<lettering.length;i++){
  const [u,v]=lettering[i],f=ease((age-rand(i+234)*.36-u*.00016)/1.05);
  const x=(parent.left-bounds.left+u*k)*f+(rand(i)*w)*(1-f);
  const y=(parent.top-bounds.top+v*k)*f+rand(i+880)*h*(1-f)-sin(f*Math.PI)*k*80*cos(i*4);
  const r=k*(4.05+.32*sin(t*2+u*.009+v*.003))*(.48+.52*f);
  c.moveTo(x+r,y);c.arc(x,y,r,0,TAU);
 }
 c.fill();
}
// Dither the luminance video at its native resolution, once per decoded frame.
// CSS applies the same crop to the still poster and the canvas on narrow screens.
const tide=$('#tide'),printLayer=$('#screen');
const ink=printLayer.getContext('2d');
const frameBuffer=document.createElement('canvas');
frameBuffer.width=640;frameBuffer.height=360;
const decoder=frameBuffer.getContext('2d',{willReadFrequently:true});
const printWave=makePrinter(Uint8Array.from(atob(masks64),c=>c.charCodeAt(0)));
printLayer.width=1280;printLayer.height=720;
let lastFrame=-1,printed=null;
function drawWave(){
 if(paused||!heroIn||document.hidden||tide.readyState<2||lastFrame===tide.currentTime)return;
 lastFrame=tide.currentTime;
 decoder.drawImage(tide,0,0,640,360);
 const pixels=printWave(decoder.getImageData(0,0,640,360).data);
 if(!printed)printed=new ImageData(new Uint8ClampedArray(pixels.buffer),1280,720);
 ink.putImageData(printed,0,0);
 if(!printLayer.dataset.ready){
  printLayer.dataset.ready='true';
  $('.surf .plate').style.visibility='hidden';
 }
}
if(tide.requestVideoFrameCallback){
 const frame=()=>{drawWave();tide.requestVideoFrameCallback(frame)};
 tide.requestVideoFrameCallback(frame);
}
