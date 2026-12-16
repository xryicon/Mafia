import * as T from "three";
import {garageProps,limits,distance,footprint,obstacles,overlap,positions,type Piece,type PlacementControl,type RoomLayout,type Spot,type Rect} from "@/lib/room-layout";

export function placementPreview(scene:T.Scene,garage:boolean,objects:Record<Piece,T.Group>,control:PlacementControl,garden:(b:Rect)=>boolean){
 const material=new T.MeshBasicMaterial({transparent:true,opacity:.38,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
 const line=new T.LineBasicMaterial({transparent:true,opacity:.95,depthTest:false,toneMapped:false});
 const outline=new T.LineLoop(new T.BufferGeometry().setFromPoints([new T.Vector3(-1,0,-1),new T.Vector3(1,0,-1),new T.Vector3(1,0,1),new T.Vector3(-1,0,1)]),line);
 outline.renderOrder=101;
 const previews={bench:objects.bench.clone(),rack:objects.rack.clone()};
 for(const copy of Object.values(previews)){
  copy.visible=false;
  copy.traverse(m=>{if(m instanceof T.Mesh){m.material=material;m.castShadow=false;m.receiveShadow=false;m.renderOrder=100}});
  scene.add(copy);
 }
 scene.add(outline);outline.visible=false;
 const halfX=garage?3:8,halfZ=garage?4:12;
 let message="";
 function update(piece:Piece|undefined,plan:RoomLayout,eye:T.Vector3,yaw:number,pitch:number){
  const startingRack=piece==="rack"&&!previews.rack.visible;
  previews.bench.visible=piece==="bench";previews.rack.visible=piece==="rack";
  outline.visible=!!piece;
  if(!piece){control.target=null;message="";return}
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
  const reach=garage?7:16;
  const length=Math.min(reach,eye.y/Math.max(.01,Math.tan(-pitch)));
  const tx=Math.abs(dx)<1e-6?Infinity:((dx>0?halfX:-halfX)-eye.x)/dx;
  const tz=Math.abs(dz)<1e-6?Infinity:((dz>0?halfZ:-halfZ)-eye.z)/dz;
  const t=Math.min(length,tx,tz);
  const x=eye.x+dx*t,z=eye.z+dz*t;
  const wallX=halfX-Math.abs(x),wallZ=halfZ-Math.abs(z);
  const snap=Math.min(wallX,wallZ)<(garage ? .85 : 1.35);
  const r=snap?(wallX<wallZ?(x>0?3:1):(z>0?2:0)):Math.round(yaw/(Math.PI/2));
  const spot:Spot={x,z,r:((r+control.rotation)%4+4)%4};
  const b=footprint(piece,spot,garage);
  const clamp=(n:number,max:number)=>Math.max(-max,Math.min(max,Math.round(n*10)/10));
  const {x:mx,z:mz}=limits(piece,spot,garage);
  spot.x=b.x=clamp(x,mx);spot.z=b.z=clamp(z,mz);
  if(snap&&wallX<wallZ)spot.x=b.x=Math.sign(x)*mx;
  if(snap&&wallZ<=wallX)spot.z=b.z=Math.sign(z)*mz;
  const other=piece==="rack"?"bench":"rack";
  const items=positions(plan,garage);
  const blocked=[footprint(other,items[other],garage),...obstacles(plan,garage)];
  const loose=garage?garageProps(plan,[b,blocked[0]]).boxes:[];
  const entry=garage?{x:0,z:3.34,w:1.1,d:1.07}:{x:0,z:10,w:2.7,d:2.05};
  const frontX=Math.round(Math.sin(spot.r*Math.PI/2)),frontZ=Math.round(Math.cos(spot.r*Math.PI/2));
  const access={x:b.x+frontX*(b.w+.38),z:b.z+frontZ*(b.d+.38),w:.31,d:.31};
  const reason=pitch>.36?"Aim lower":overlap(b,entry)||(!garage&&overlap(b,{...entry,z:-10}))?"Keep the entrance clear":
   distance(b,eye.x,eye.z)<.34||loose.some(box=>distance(box,eye.x,eye.z)<.29)?"Step back":
   garden(b)||garden(access)||blocked.some(box=>overlap(box,b))?"Space occupied":
   Math.abs(access.x)+access.w>halfX||Math.abs(access.z)+access.d>halfZ||blocked.some(box=>overlap(box,access))?"Front blocked":"";
  const ghost=previews[piece];
  if(startingRack){
   objects.rack.traverse(node=>{
    if(node.name.startsWith("Slot_")){
     const slot=ghost.getObjectByName(node.name);
     if(slot)slot.visible=node.visible;
    }
   });
  }
  ghost.position.set(b.x,.012,b.z);ghost.rotation.y=spot.r*Math.PI/2;
  outline.position.set(b.x,.035,b.z);outline.scale.set(b.w,1,b.d);
  material.color.setHex(reason?0xff4147:0x47ffae);line.color.copy(material.color);
  control.target={piece,spot,reason};
  const next=reason||"Ready";
  if(message!==next){message=next;control.status(next)}
 }
 return {update,dispose(){
  for(const copy of Object.values(previews)){
   scene.remove(copy);copy.traverse(m=>{if(m instanceof T.InstancedMesh)m.dispose()});
  }
  scene.remove(outline);outline.geometry.dispose();material.dispose();line.dispose();control.target=null;
 }};
}
