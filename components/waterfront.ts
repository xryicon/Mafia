import {centers,positions,garageProps,footprint,offsets,type RoomLayout} from "@/lib/room-layout";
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
 const models=[name,"dock-props","fixtures","harbor","masonry","doors","wharf-wall",garage?"motor-stores":"bonded-store"];
 const [shell,library,fixtures,port,lights,doors,wall,storage]=await Promise.all(models.map(async id=>{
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
 const cabinet=new T.Group();
 if(garage){
  const oak=shell.scene.getObjectByName("oak") as T.Mesh;
  const geometry=oak.geometry,vertices=geometry.getAttribute("position");
  const index=geometry.index,top:number[]=[],sill:number[]=[];
  oak.updateWorldMatrix(true,false);
  const point=new T.Vector3();
  for(let i=0;i<(index?.count??vertices.count);i+=3){
   const a=index?index.getX(i):i;
   point.fromBufferAttribute(vertices,a).applyMatrix4(oak.matrixWorld);
   (point.y>1.088?top:sill).push(a,index?index.getX(i+1):i+1,index?index.getX(i+2):i+2);
  }
  const cover=oak.clone();
  cover.geometry=geometry.clone();cover.geometry.setIndex(top);
  geometry.setIndex(sill);cabinet.add(cover);
  for(const name of ["red","red001","steel001","rubber"]){
   const part=shell.scene.getObjectByName(name);
   if(part)cabinet.attach(part);
  }
  shell.scene.add(cabinet);
 }
 masonry(shell.scene,lights.scene,garage,wall.scene);

 const groups={bench:new T.Group(),rack:new T.Group(),props:new T.Group(),fixed:new T.Group()};
 const objects={bench:new T.Group(),rack:new T.Group()};
 const {side,bench,rack,push,slide,turned}=offsets(plan,garage);
 const base=centers(plan,garage);
 const origin=new T.Vector3(turned ? .99 : 0,0,turned?-1.08:0);
 const angle=turned?Math.PI/2:0;
 for(const key of ["bench","rack"] as const){
  const center=base[key],local=groups[key],rotation=center.r*Math.PI/2;
  local.position.copy(origin).sub(new T.Vector3(center.x,0,center.z)).applyAxisAngle(new T.Vector3(0,1,0),-rotation);
  local.rotation.y=angle-rotation;
  objects[key].add(local);
  shell.scene.add(objects[key]);
 }
 const props=new T.Group();props.add(groups.props);
 for(const group of [groups.fixed,groups.props]){group.rotation.y=angle;group.position.copy(origin)}
 shell.scene.add(groups.fixed,props);
 furnish(groups,fixtures.scene,store,bench,rack,side,push,slide,turned);
 function place(id:string,x:number,y:number,z:number,yaw:number,scale=1){
  const prop=library.scene.getObjectByName(id)!.clone();
  prop.position.set(side*x,y,z);prop.rotation.y=side*yaw;prop.scale.setScalar(scale);
  const onBench=garage?x>2&&z> -1.8:x>0&&z>0;
  if(onBench)prop.position.x+=side*push;
  else if(x<0)prop.position.x-=side*slide;
  if(onBench){
   const center=garage?-.38:2.9;
   prop.position.z=center+side*(z-center)+bench;
  }else if(garage?z< -1.8:x<0)prop.position.z+=rack;
  if(turned&&(id==="Zephyr"||id==="Roadmaster")){
   prop.position.set(-z-1.08,y,-x-.99);
   prop.rotation.y=-yaw-Math.PI/2;
  }
  const group=onBench?groups.bench:garage?(id==="Zephyr"||id==="Roadmaster"?groups.props:groups.rack):groups.fixed;
  group.add(prop);
 }
 if(garage){
  place("Zephyr",-2.44,1.15,.22,1.19,1.12);
  place("Roadmaster",-2.32,0,-1.37,1.22,1.04);
  place("Grease",2.48,1.06,-.81,-1.12);
  place("Oil",2.45,1.06,-1.07,-.91);
 }else{
  place("Zephyr",5.44,1.06,1.97,-.91,1.19);
  place("Porter",-4.19,0,2.52,1.14,1.23);
  place("Coffee",-4.59,0,3.54,.37,1.28);
  place("Coffee",-4.21,0,3.93,-1.17,1.06);
  for(let i=0;i<5;i++)place("Coffee",4.1+.73*(i%3),0,-5.95+Math.floor(i/3)*.74,i*1.41,1.05+i*.042);
 }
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
  if(garage){
   const result=garageProps(value,[footprint("bench",items.bench,true),footprint("rack",items.rack,true)]);
   props.scale.x=result.sign*(turned?1:-side);
   cabinet.scale.x=-result.sign;
   for(const group of [props,cabinet]){
    group.rotation.y=result.rear?-Math.PI/2:0;
    group.position.set(result.rear?-.7:0,0,result.rear?-1:0);
    group.visible=result.boxes.length>0;
   }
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
   case "bulb":m.emissiveIntensity=1.35;m.color.set(0x291809);break;
   case "Shutter":case "Strap":case "Frame":case "OakDoor":
    m.envMapIntensity=.095;m.roughness=Math.max(m.roughness,.67);m.bumpMap=m.map;m.bumpScale=.002;break;
   case "brick":m.map=map("waterfront/mortar",true,4);m.color.set(0x73655a);m.roughness=1;break;
   case "Clay":case "Kiln":m.bumpMap=m.map;m.bumpScale=.002;m.envMapIntensity=.06;break;
   case "Aged":case "Shade":m.envMapIntensity=.62;break;
   case "Opal":m.color.set(0x261205);m.emissiveIntensity=1.55;o.castShadow=false;break;
   case "Reflector":m.color.set(0x241709);m.emissiveIntensity=.14;o.castShadow=false;break;
   case "oak":case "timber":finish(m,"oak");m.color.set(m.name==="oak"?0xcfa986:0x967356);m.roughness=.95;m.normalScale.setScalar(.7);break;
   case "steel":case "black":case "green":case "red":
    finish(m,"steel");m.color.multiplyScalar(2.4);m.roughness=.79;break;
   default:m.envMapIntensity=.155;
  }
 });
 scene.add(building);
 const pmrem=new T.PMREMGenerator(renderer),studio=new RoomEnvironment();
 const reflections=pmrem.fromScene(studio,.04);
 scene.environment=reflections.texture;studio.dispose();pmrem.dispose();
 const floor=finish(new T.MeshStandardMaterial({roughness:.72,color:0x66564c}),"concrete",garage?2:5);
 floor.lightMap=map("waterfront/"+(garage?"garage":"warehouse"),true);
 floor.lightMapIntensity=.8;
 const slab=new T.Mesh(new T.PlaneGeometry(garage?6:16,garage?8:24),floor);
 slab.rotation.x=-Math.PI/2;slab.receiveShadow=true;scene.add(slab);

 for(const side of garage?[-1]:[-1,1]){
  const moon=new T.SpotLight(0x82bdff,garage?68:415,garage?9:22,.85,.67);
  moon.position.set(side*(garage?2.75:7.6),garage?2.6:5,garage?-.25:-2);
  moon.target.position.set(0,0,garage?1:3);scene.add(moon,moon.target);
 }
 const fill=new T.PointLight(0xffbf79,garage?3:12,garage?3.5:5);
 fill.position.set(garage?1.48:-3.8,garage?2.15:3,garage?-1.4:2.7);scene.add(fill);
 scene.add(new T.HemisphereLight(0xc0d9ff,0x865334,.53));

 const desk=new T.PointLight(0xffad48,2.4,3);scene.add(desk);
 function moveLamp(value:RoomLayout){
  const b=positions(value,garage).bench;
  desk.position.set(.765,1.45,-.05).applyAxisAngle(new T.Vector3(0,1,0),b.r*Math.PI/2);
  desk.position.x+=b.x;desk.position.z+=b.z;
 }
 moveLamp(plan);
 const tide=harbor(scene,port,garage);
 return {floor,tide,moveLamp,ready:()=>loaded,dispose(){reflections.dispose();maps.forEach(t=>t.dispose());}};
}
