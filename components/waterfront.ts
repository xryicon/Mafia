import {positions,type RoomLayout} from "@/lib/room-layout";
import {pipework} from "./room-pipes";
import {masonry} from "./room-masonry";
import {harbor} from "./room-harbor";
import {furnish} from "./workshop-fixtures";
import type {Store} from "@/lib/inventory";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export async function loadInterior(store:Store,progress:(value:number)=>void,plan:RoomLayout){
 const garage=store.building_type==="garage";
 const name=garage?"garage":"warehouse";
 const loader=new GLTFLoader();
 let loaded=0;
 const models=[name,"workbench","harbor","masonry","doors","wharf-wall",garage?"motor-stores":"bonded-store",name+"-floor",name+"-pendant","copper-run",...(store.station_space?["bench-vice"]:[])];
 const [shell,fixtures,port,lights,doors,wall,storage,slab,pendant,pipes,vice]=await Promise.all(models.map(async id=>{
  const result=await loader.loadAsync("/art/waterfront/"+id+".glb");
  progress(++loaded/models.length*.75);
  return result;
 }));
 for(const side of garage?[1]:[-1,1]){
  const door=doors.scene.getObjectByName(garage?"RollerDoor":"FreightDoors")!.clone();
  door.rotation.y=side>0?Math.PI:0;
  door.position.z=side*(garage?4:12);
  shell.scene.add(door);
 }
 // The cabinet and sill share one oak mesh in the garage GLB.
 if(garage){
  const oak=shell.scene.getObjectByName("oak") as T.Mesh;
  const geometry=oak.geometry,vertices=geometry.getAttribute("position");
  const index=geometry.index,sill:number[]=[];
  oak.updateWorldMatrix(true,false);
  const point=new T.Vector3();
  for(let i=0;i<(index?.count??vertices.count);i+=3){
   const a=index?index.getX(i):i;
   point.fromBufferAttribute(vertices,a).applyMatrix4(oak.matrixWorld);
   if(point.y<=1.088)sill.push(a,index?index.getX(i+1):i+1,index?index.getX(i+2):i+2);
  }
  geometry.setIndex(sill);
  for(const name of ["red","red001","steel001","rubber"])shell.scene.getObjectByName(name)?.removeFromParent();
 }else{
  // The green mesh in the warehouse shell contains the decorative oil drums.
  shell.scene.getObjectByName("green")?.removeFromParent();
 }
 shell.scene.add(slab.scene);
 masonry(shell.scene,lights.scene,garage,wall.scene,pendant.scene);
 pipework(shell.scene,pipes.scene,garage);

 const objects={bench:new T.Group(),rack:new T.Group()};
 shell.scene.add(objects.bench,objects.rack);
 furnish(objects.bench,fixtures.scene,vice?.scene);
 // Both storage models are authored in metres, centred with +Z facing the aisle.
 objects.rack.add(storage.scene);
 const slots=Array.from({length:garage?12:24},(_,i)=>storage.scene.getObjectByName("Slot_"+String(i+1).padStart(2,"0"))!);
 function setStock(used:number,capacity:number){
  const count=capacity>0?Math.ceil(used*slots.length/capacity):0;
  slots.forEach((slot,i)=>{slot.visible=i<count;});
 }
 setStock(store.used,store.capacity);
 function arrange(value:RoomLayout){
  const items=positions(value,garage);
  for(const key of ["bench","rack"] as const){
   const {x,z,r}=items[key];
   objects[key].position.set(x,0,z);objects[key].rotation.y=r*Math.PI/2;
  }
 }
 arrange(plan);
 return {building:shell.scene,port:port.scene,arrange,objects,setStock};
}

export function lightInterior(scene:T.Scene,renderer:T.WebGLRenderer,{building,port}:{building:T.Group;port:T.Group},garage:boolean,plan:RoomLayout,refresh:()=>void,progress:(value:number)=>void){
 const manager=new T.LoadingManager();
 let loaded=false;
 manager.onProgress=(_,done,total)=>progress(.75+.23*done/total);
 manager.onLoad=()=>{loaded=true;refresh();};
 const loader=new T.TextureLoader(manager);
 const maps=new Map<string,T.Texture>();
 function map(path:string,color:boolean,tile=1){
  const key=path+tile;
  if(!maps.has(key)){
   const t=loader.load("/art/"+path+".webp",refresh);
   if(color)t.colorSpace=T.SRGBColorSpace;
   t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(tile,tile);maps.set(key,t);
  }
  return maps.get(key)!;
 }
 function finish(mat:T.MeshStandardMaterial,name:string,tile=1){
  mat.map=map("scavenging/materials/room-"+name,true,tile);
  mat.normalMap=map("waterfront/"+name+"-normal",false,tile);
  mat.roughnessMap=map("waterfront/"+name+"-rough",false,tile);
  mat.envMapIntensity=.085;
  return mat;
 }
 building.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  const m=o.material as T.MeshStandardMaterial;
  o.receiveShadow=true;o.castShadow=m.name!=="bulb";
  if(m.name==="Foundry"||m.name==="Crimson"){m.envMapIntensity=.38;return;}
  if(m.name==="Bronze"||m.name==="Nickel"||m.name==="Enamel"){m.envMapIntensity=.74;return;}
  switch(m.name){
   case "Glow":m.emissiveIntensity=3.2;m.color.set(0x9a8b72);o.castShadow=false;break;
   case "Weathered copper":case "Brass":case "Tarnish":case "Oxide":m.envMapIntensity=.62;break;
   case "bulb":m.emissiveIntensity=1.35;m.color.set(0x291809);break;
   case "Shutter":case "Strap":case "Frame":case "OakDoor":
    m.envMapIntensity=.095;m.roughness=Math.max(m.roughness,.67);m.bumpMap=m.map;m.bumpScale=.002;break;
   case "Concrete":m.envMapIntensity=.075;break;
   case "brick":m.map=map("waterfront/mortar",true,4);m.color.set(0x73655a);m.roughness=1;break;
   case "Clay":case "Kiln":m.bumpMap=m.map;m.bumpScale=.002;m.envMapIntensity=.06;break;
   case "Aged":case "Shade":m.envMapIntensity=.62;break;
   case "Opal":m.color.set(0x261205);m.emissiveIntensity=1.55;o.castShadow=false;break;
   case "Reflector":m.color.set(0x241709);m.emissiveIntensity=.14;o.castShadow=false;break;
   case "oak":case "timber":finish(m,"oak");m.color.set(m.name==="oak"?0xcfa986:0x967356);m.roughness=.95;m.normalScale.setScalar(.7);break;
   case "black":case "steel":
    finish(m,"steel");
    m.color.set(m.name==="black"?0x88796b:0x9b9891);
    m.metalness=.25;m.roughness=.66;m.envMapIntensity=.46;
    m.emissive.set(0x282320);m.emissiveIntensity=.65;
    break;
   case "green":case "red":
    finish(m,"steel");m.color.multiplyScalar(2.4);m.roughness=.79;break;
   default:m.envMapIntensity=.155;
  }
 });
 scene.add(building);
 const pmrem=new T.PMREMGenerator(renderer),studio=new RoomEnvironment();
 const reflections=pmrem.fromScene(studio,.04);
 scene.environment=reflections.texture;studio.dispose();pmrem.dispose();
 const floor=(building.getObjectByName("Concrete") as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material;
 if(floor.map){
  floor.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  floor.map.wrapS=floor.map.wrapT=T.RepeatWrapping;
 }

 for(const side of garage?[-1]:[-1,1]){
  const moon=new T.SpotLight(0x99c6ff,garage?40:215,garage?9:22,.85,.67);
  moon.position.set(side*(garage?2.75:7.6),garage?2.6:5,garage?-.25:-2);
  moon.target.position.set(0,0,garage?1:3);scene.add(moon,moon.target);
 }
 const fill=new T.PointLight(0xffbf79,garage?3:12,garage?3.5:5);
 fill.position.set(garage?1.48:-3.8,garage?2.15:3,garage?-1.4:2.7);scene.add(fill);
 scene.add(new T.HemisphereLight(0xc0d9ff,0xb08b72,.66));

 const desk=new T.PointLight(0xffce98,.65,3);scene.add(desk);
 function moveLamp(value:RoomLayout){
  const b=positions(value,garage).bench;
  desk.position.set(.48,1.62,-.05).applyAxisAngle(new T.Vector3(0,1,0),b.r*Math.PI/2);
  desk.position.x+=b.x;desk.position.z+=b.z;
 }
 moveLamp(plan);
 const tide=harbor(scene,port,garage);
 return {floor,tide,moveLamp,ready:()=>loaded,dispose(){reflections.dispose();maps.forEach(t=>t.dispose());}};
}
