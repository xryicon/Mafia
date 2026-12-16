import * as T from "three";
import {createClient} from "@/lib/supabase/client";
import {pendantRows,pendantColumns} from "./room-masonry";
import {createPalermo} from "./palermo";
type State={token:string;x:number|null;z:number|null;turned:boolean;powered:boolean;brightness:number};
type Lamp=Awaited<ReturnType<typeof createPalermo>>;

export function roomLamp(scene:T.Scene,eye:T.Camera,garage:boolean,id:string,aim:()=>void,tell:(s:string)=>void,refresh:()=>void){
 let state:State|undefined,lamp:Lamp|undefined,loading=false,busy=false,closed=false;
 let placing=false,target=false,valid=false,x=0,z=0,turned=false,last=performance.now();
 const direction=new T.Vector3(),anchor=3.45;
 const mount=new T.Group();scene.add(mount);mount.visible=false;
 const height=(garage?3.72:5.82)-anchor;
 for(const dx of [-.36,.36]){
  const stem=new T.Mesh(new T.CylinderGeometry(.009,.009,height,8),new T.MeshStandardMaterial({color:0xb38a51}));
  stem.position.set(dx,height/2,0);mount.add(stem);
 }
 const marker=new T.Mesh(new T.BoxGeometry(1.16,.012,.59),new T.MeshBasicMaterial({transparent:true,opacity:.58,depthWrite:false,depthTest:false}));
 marker.visible=false;marker.renderOrder=21;scene.add(marker);
 function sync(){
  marker.visible=false;target=false;mount.visible=!!lamp&&state?.x!=null;
  if(!state||state.x==null)return;
  mount.position.set(state.x/100,anchor,state.z!/100);mount.rotation.y=state.turned?Math.PI/2:0;
  lamp?.setPower(state.powered);lamp?.setBrightness(state.brightness/100);
 }
 async function load(){
  if(lamp||loading)return;
  loading=true;
  try{
   const asset=await createPalermo({base:"/palermo/",range:3});
   if(closed){asset.dispose();return;}
   lamp=asset;mount.add(asset.root);sync();
  }catch{if(!closed){placing=false;sync();tell("Could not load Palermo model");}}
  finally{loading=false;}
 }
 async function request(action="read"){
  if(busy||closed)return;
  busy=true;
  try{
   const {data,error}=await createClient().rpc("property_lamp",{p_building:id,p_action:action,p_token:state?.token??null,p_x:x,p_z:z,p_turned:turned});
   if(closed)return;
   if(error||data?.error||!data?.token){
    if(action==="read"){state=undefined;}else{tell(data?.error||"Lamp unavailable");placing=false;sync();queueMicrotask(()=>{if(!closed)void request();});}
    return;
   }
   state=data;placing=false;sync();
   if(data.x!=null)void load();
   if(action==="place"||action==="take")refresh();
   if(action==="take")tell("Lamp returned to inventory");
   if(action!=="read")lamp?.nudge();
  }catch{if(!closed){placing=false;sync();tell("Lamp connection lost");}}
  finally{busy=false;}
 }
 void request();
 function command(key:string){
  if(!placing&&!target&&key!=="palermo-lamp")return false;
  if(busy){tell("Saving lamp");return true;}
  if(placing){
   if(key==="Escape"){placing=false;sync();}
   if(key==="KeyR"){turned=!turned;valid=false;}
   if(key==="KeyE"&&valid)void request(state?.x==null?"place":"move");
   return true;
  }
  if(key==="palermo-lamp"||key==="KeyM"){
   if(!state){tell("Lamp unavailable. Rechecking room.");void request();return true;}
   if(key==="palermo-lamp"&&state.x!=null){tell("One lamp per room. Aim at it to move it.");return true;}
   placing=true;valid=false;turned=state.turned;aim();void load();return true;
  }
  if(key==="KeyG")void request("take");
  else if(key==="KeyE")void request("toggle");
  else if(key==="KeyL")void request("dim");
  else return false;
  return true;
 }
 function update(now:number,enabled:boolean){
  lamp?.update((now-last)/1000);last=now;
  eye.getWorldDirection(direction);
  target=enabled&&!placing&&mount.visible&&!!lamp?.canUse(eye.position,direction);
  if(placing&&!busy){
   const t=eye.position.y/Math.max(.15,-direction.y);
   x=Math.round((eye.position.x+direction.x*t)*100);z=Math.round((eye.position.z+direction.z*t)*100);
   const clear=!pendantColumns(garage).some(a=>pendantRows(garage).some(b=>Math.abs(Math.round(a*100)-x)<100&&Math.abs(Math.round(b*100)-z)<100));
   valid=!!lamp&&direction.y<-.3&&clear&&Math.abs(x)<=(garage?220:700)&&Math.abs(z)<=(garage?310:1040);
   marker.visible=direction.y<-.3;marker.position.set(x/100,.025,z/100);marker.rotation.y=turned?Math.PI/2:0;
   marker.material.color.set(valid?0x63e9a1:0xef6452);
   mount.visible=valid;mount.position.set(x/100,anchor,z/100);mount.rotation.y=marker.rotation.y;
   lamp?.setPower(true);
  }
  if(!(target||placing))return;
  return {lamp:true,target,placing,pickup:target,free:false,label:busy?"Saving lamp":placing?
   loading?"Loading lamp":valid?"Hang above marker":"Aim at clear floor":
   state?.powered?"Switch lamp off · "+state.brightness+"%":"Switch lamp on"};
 }
 return {command,update,
  volume:()=>mount.visible&&!placing&&lamp?.on?lamp.brightness/Math.max(1,eye.position.distanceTo(mount.position)):0,
  dispose(){closed=true;lamp?.dispose();scene.remove(marker,mount);marker.geometry.dispose();marker.material.dispose();
   mount.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});}
 };
}
