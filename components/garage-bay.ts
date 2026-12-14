import * as T from "three";
import type {Store} from "@/lib/inventory";

type Box=(x:number,y:number,z:number,w:number,h:number,d:number,m:number|T.Material,angle?:number)=>void;

export function garageBay(scene:T.Scene,box:Box,s:Store,materials:{
 iron:T.Material;wood:T.Material
}){
 const {iron,wood}=materials;
 const copper=0xb48249;
 for(let row=0;row<3;row++){
  const y=.16+row*.86;
  for(let col=0;col<4;col++){
   const x=-1.8+1.2*col;
   box(x,y,-2.94,.26,.074,.024,0x79502b);
   box(x,y,-2.925,.13,.033,.009,0xb79058);
   if(row*4+col>=Math.ceil(12*s.used/Math.max(1,s.capacity))){
    // Workshop supplies in unoccupied bays, distinct from inventory crates.
    const n=row*4+col;
    if([1,6,8,11].includes(n))continue;
    if([0,5,10].includes(n)){
     box(x,y+.22,-3.22,.72,.3,.44,0x35463d);
     box(x,y+.37,-3.22,.74,.04,.46,iron);
     for(const side of [-1,1])box(x+side*.22,y+.31,-2.99,.052,.11,.025,copper);
     continue;
    }
    continue;
   }
   box(x,y+.4,-3.39,1,.65,.75,wood);
   for(const dx of [-.35,.35])box(x+dx,y+.4,-3.39,.06,.69,.79,iron);
   box(x,y+.4,-3,.29,.15,.025,0xd8bc8e);
  }
 }
 const sign=document.createElement("canvas");sign.width=1024;sign.height=128;
 const ctx=sign.getContext("2d")!;
 ctx.fillStyle="#101b1e";ctx.fillRect(0,0,1024,128);ctx.strokeStyle="#b48249";ctx.lineWidth=6;ctx.strokeRect(4,4,1016,120);
 ctx.fillStyle="#edd4a7";ctx.font="bold 60px Georgia";ctx.textAlign="center";
 ctx.fillText(s.code+"   •   STORAGE   "+s.used+" / "+s.capacity,512,85,970);
 const map=new T.CanvasTexture(sign);map.colorSpace=T.SRGBColorSpace;
 const board=new T.Mesh(new T.PlaneGeometry(4,.5),new T.MeshBasicMaterial({map,toneMapped:false}));
 board.position.set(0,3.015,-2.92);scene.add(board);
}
