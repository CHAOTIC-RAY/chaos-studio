const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
// Use the studio's actual production artwork as alpha masks.
module.exports=async function buildAtlas(motifs,side,logo){
 const paths=[logo,
  ...Array.from('abcde',id=>path.join(motifs,'marks/chaos-mark-'+id+'.svg')),
  ...[1,2,3,4,5].map(id=>path.join(motifs,'shapes/chaos-shape-'+id+'.svg')),
  ...['bolt','target','logo','rocket'].map(id=>path.join(motifs,'dot-icons/dot-'+id+'.svg'))];
 const masks=await Promise.all(paths.map(async file=>{
  const mask=await sharp(fs.readFileSync(file),{density:144})
    .resize(side-2,side-2,{fit:'contain',background:'#0000'})
    .extend({top:1,bottom:1,left:1,right:1,background:'#0000'}).ensureAlpha().extractChannel('alpha').raw().toBuffer();
  if(mask.length!==side*side||!mask.some(a=>a>30))throw Error('Invalid motif '+file);
  return mask;
 }));
 return Buffer.concat(masks);
};
