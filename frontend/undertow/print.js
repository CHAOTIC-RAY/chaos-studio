// Same marks, shape families and brightness bands as cs/hero-generative.js.
// The small Bayer pixels keep the surf legible between the larger logo stamps.
function makePrinter(atlas,cell=12){
 const width=640,height=360,side=cell*2;
 const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 const bands=[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14],
  [11,12,13,14,8,10],[6,7,8,9,10,2,4],[1,2,3,4,5],[0,1,0,3,5]];
 const colors=[[16,7,23],[83,51,104],[161,101,188],[239,167,255]];
 const table=new Uint32Array(4096);
 for(let b=0;b<16;b++)for(let v=0;v<256;v++){
  const l=Math.min(3,3*1.23*v/255);
  const tone=Math.min(3,Math.floor(l+(b+.5)/16));
  const [r,g,blue]=colors[tone];
  table[b*256+v]=(255<<24)|(blue<<16)|(g<<8)|r;
 }
 // Cache nontransparent texels to avoid drawing hundreds of SVGs per frame.
 const stamps=bands.map(band=>band.map(id=>{
  const mask=atlas.subarray(id*side*side,(id+1)*side*side);
  const offsets=[],weights=[];
  mask.forEach((a,i)=>{
   if(a>5){offsets.push(((i/side)|0)*width*2+i%side);weights.push(a/255)}
  });
  return {offsets,weights};
 }));
 const pixels=new Uint32Array(width*height*4);
 return function print(input,stride=4){
  for(let y=0;y<height;y++){
   let pos=y*width*4;
   for(let x=0;x<width;x++,pos+=2){
    const v=input[(y*width+x)*stride];
    const ink=table[256*B[(y&3)*4+(x&3)]+v];
    pixels[pos]=pixels[pos+1]=pixels[pos+1280]=pixels[pos+1281]=ink;
   }
  }
  for(let y=0,gy=0;y+cell<=height;y+=cell,gy++){
   for(let x=0,gx=0;x+cell<=width;x+=cell,gx++){
    let sum=0;
    for(let j=0;j<cell;j++)for(let i=0;i<cell;i++)sum+=input[((y+j)*width+x+i)*stride];
    const l=Math.min(255,sum*1.44/(cell*cell));
    const threshold=(B[(gy&3)*4+(gx&3)]+.5)/16;
    const opacity=Math.min(1,(l/255-threshold+.10)*5,(l-10)/76);
    if(opacity<=0)continue;
    const group=stamps[l>=205?4:l>=168?3:l>=128?2:l>=88?1:0];
    const hash=Math.imul(gx*173+gy*397+97,0x9e3779b1)>>>8;
    const {offsets,weights}=group[hash%group.length];
    const dark=l>156&&hash%3!==1;
    const tint=l>200&&(gx+gy)%11===0?[255,66,72]:dark?[30,10,42]:[254,224,255];
    const alpha=opacity*(dark?.78:.68);
    const start=y*width*4+x*2;
    for(let k=0;k<offsets.length;k++){
     const at=start+offsets[k],base=pixels[at],a=weights[k]*alpha,b=1-a;
     const r=(base&255)*b+tint[0]*a,g=((base>>8)&255)*b+tint[1]*a,blue=((base>>16)&255)*b+tint[2]*a;
     pixels[at]=(255<<24)|(blue<<16)|(g<<8)|r;
    }
   }
  }
  return pixels;
 };
}
if(typeof module!=='undefined')module.exports=makePrinter;
