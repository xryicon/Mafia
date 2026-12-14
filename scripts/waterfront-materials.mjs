import sharp from "sharp";
import {unlink} from "node:fs/promises";
const root="public/art/waterfront/";
for(const room of ["garage","warehouse"]){
 const src=root+room+".png";
 await sharp(src).blur(2.4).webp({quality:93}).toFile(root+room+".webp");
 await unlink(src);
}
for(const [name,strength] of Object.entries({oak:.5,steel:.4,brick:1.55,concrete:.57})){
 const image=sharp("public/art/scavenging/materials/room-"+name+".webp");
 const {data,info:{width:w,height:h}}=await image.grayscale().blur(1.3).raw().toBuffer({resolveWithObject:true});
 const normals=Buffer.alloc(w*h*3),rough=Buffer.alloc(w*h);
 const value=(x,y)=>data[((y+h)%h)*w+(x+w)%w];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=x+y*w;
  const u=(value(x-1,y)-value(x+1,y))*strength/62;
  const v=(value(x,y+1)-value(x,y-1))*strength/62;
  const k=127/Math.hypot(u,v,1);
  normals.set([128+u*k,128+v*k,128+k],3*i);
  rough[i]=Math.min(255,60+data[i]*1.18);
 }
 for(const [suffix,buf,channels] of [["normal",normals,3],["rough",rough,1]])
  await sharp(buf,{raw:{width:w,height:h,channels}}).webp({quality:87}).toFile(root+name+"-"+suffix+".webp");
}
