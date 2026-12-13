import * as T from "three";
import type {Store} from "@/lib/inventory";

type Box=(x:number,y:number,z:number,w:number,h:number,d:number,m:number|T.Material,angle?:number)=>void;

export function garageBay(scene:T.Scene,box:Box,s:Store,materials:{
 iron:T.Material;wood:T.Material;brick:T.Material;floor:T.Material;glow:T.Material
}){
 const {iron,wood,brick,floor,glow}=materials;
 const copper=0xb48249;
 // A single-car sized lock-up. Keep the centre aisle clear for transfers.
 box(0,-.1,0,6,.2,8,floor);
 box(0,3.8,0,6,.2,8,iron);
 box(0,1.9,-4,6,3.8,.18,brick);
 for(const side of [-1,1]){
  if(side===1)box(3,1.9,0,.18,3.8,8,brick);
  box(2.55*side,1.9,4,.9,3.8,.2,brick);
  box(2.12*side,1.62,3.82,.14,3.24,.21,iron);
  box(side*1.65,.006,0,.055,.01,7.8,copper);
 }
 for(let z=-3;z<=3;z+=2){
  box(0,3.55,z,6,.26,.18,wood);
  for(const side of [-1,1])box(side*2.83,1.8,z,.14,3.6,.18,iron);
 }
 for(let i=0;i<20;i++)box(0,.08+i*.16,3.94,4.2,.155,.1,iron);
 box(0,.14,3.85,4.2,.13,.1,copper);
 box(0,1.15,3.78,.65,.085,.12,copper);
 box(0,3.49,4,4.2,.6,.18,brick);
 // Leave the opening clear so the street moves in perspective behind the mullions.
 box(-3,.92,0,.18,1.84,8,brick);
 box(-3,3.36,0,.18,.88,8,brick);
 for(const z of [-2.94,2.94])box(-3,2.38,z,.18,1.08,2.12,brick);
 box(-2.87,1.79,0,.43,.09,3.97,wood);
 const glass=new T.MeshPhysicalMaterial({color:0x9ebad0,transparent:true,opacity:.09,roughness:.2,depthWrite:false});
 box(-2.93,2.38,0,.012,1.08,3.76,glass);
 const moon=new T.DirectionalLight(0xaccfff,1.05);
 moon.position.set(-7,8,4);scene.add(moon);
 for(let i=-2;i<=2;i++)box(-2.81,2.38,i*.935,.09,1.17,.055,iron);
 for(const y of [1.84,2.38,2.92])box(-2.81,y,0,.12,.06,3.84,iron);
 // Two compact shelving units, with crate density proportional to actual occupancy.
 for(const x of [-2.4,-1.2,0,1.2,2.4])box(x,1.43,-2.97,.085,2.86,.11,iron);
 for(let row=0;row<3;row++){
  const y=.16+row*.86;
  box(0,y,-3.39,4.9,.12,.91,wood);
  box(0,y,-2.92,4.9,.075,.06,copper);
  for(let col=0;col<4;col++){
   const x=-1.8+1.2*col;
   box(x,y,-2.87,.28,.09,.04,0xd7bf91);
   if(row*4+col>=Math.ceil(12*s.used/Math.max(1,s.capacity)))continue;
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
 board.position.set(0,2.98,-2.96);scene.add(board);
 scene.add(new T.HemisphereLight(0xcfdff7,0x765741,1.05));
 for(const z of [-1.6,1.6]){
  box(0,3.32,z,1.36,.1,.3,iron);box(0,3.24,z,1.24,.06,.23,glow);
  const lamp=new T.PointLight(0xffc282,16,7);
  lamp.position.set(0,3.09,z);lamp.castShadow=z<0;lamp.shadow.mapSize.setScalar(256);lamp.shadow.normalBias=.025;scene.add(lamp);
 }
}
