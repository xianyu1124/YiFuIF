// Build Windows icon sizes from the same path geometry as the header.
const {Resvg}=require('@resvg/resvg-js');
const fs=require('node:fs');
const svg=fs.readFileSync('ui/icon.svg','utf8');
const check=process.argv.includes('--check');
if(!check)fs.mkdirSync('previews',{recursive:true});
// Use native 32-bit Windows bitmaps for small icons and PNG for large ones.
// ICO stores BGRA from bottom to top, followed by a DWORD-aligned AND mask.
function bitmap(size,pixels){
 const stride=Math.ceil(size/32)*4,mask=40+size*size*4;
 const b=Buffer.alloc(mask+stride*size);
 b.writeUInt32LE(40,0);b.writeInt32LE(size,4);b.writeInt32LE(size*2,8);
 b.writeUInt16LE(1,12);b.writeUInt16LE(32,14);
 b.writeUInt32LE(size*size*4,20);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=((size-1-y)*size+x)*4,j=40+(y*size+x)*4;
  b[j]=pixels[i+2];b[j+1]=pixels[i+1];b[j+2]=pixels[i];b[j+3]=pixels[i+3];
  if(!pixels[i+3])b[mask+y*stride+(x>>3)]|=128>>(x%8)
 }
 return b
}
const sizes=[16,20,24,32,40,48,64,96,128,256];
const entries=Buffer.alloc(6+sizes.length*16);
entries.writeUInt16LE(1,2);
entries.writeUInt16LE(sizes.length,4);
let offset=entries.length;
const raster=sizes.map((size,i)=>{
 const renderer=new Resvg(svg,{fitTo:{mode:'width',value:size}});
 const image=renderer.render();
 const png=image.asPng();
 const payload=size<=64?bitmap(size,image.pixels):png;
 const at=6+16*i;
 entries[at]=entries[at+1]=size&255;
 entries.writeUInt16LE(1,at+4);
 entries.writeUInt16LE(32,at+6);
 entries.writeUInt32LE(payload.length,at+8);
 entries.writeUInt32LE(offset,at+12);
 offset+=payload.length;
 if(!check&&[16,32,128,256].includes(size))fs.writeFileSync('previews/logo-'+size+'.png',png);
 return payload;
});
const ico=Buffer.concat([entries,...raster]);
if(check){
 if(!fs.readFileSync('ui/Luma.ico').equals(ico))throw Error('Regenerate ui/Luma.ico from ui/icon.svg with node tools/icons.cjs');
}else fs.writeFileSync('ui/Luma.ico',ico);
