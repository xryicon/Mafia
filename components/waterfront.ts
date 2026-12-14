import {harbor} from "./room-harbor";
import {furnish} from "./workshop-fixtures";
import type {Store} from "@/lib/inventory";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export async function loadInterior(store:Store){
 const garage=store.building_type==="garage";
 const name=garage?"garage":"warehouse";
 const loader=new GLTFLoader();
 const [shell,library,fixtures,port]=await Promise.all([name,"dock-props","fixtures","harbor"].map(id=>loader.loadAsync("/art/waterfront/"+id+".glb")));
 const occupied=furnish(shell.scene,fixtures.scene,store);
 function place(id:string,x:number,y:number,z:number,yaw:number,scale=1){
  const prop=library.scene.getObjectByName(id)!.clone();
  prop.position.set(x,y,z);prop.rotation.y=yaw;prop.scale.setScalar(scale);
  shell.scene.add(prop);
 }
 if(garage){
  place("Zephyr",-2.44,1.15,.22,1.19,1.12);
  place("Roadmaster",-2.32,0,-1.37,1.22,1.04);
  for(const [slot,count] of [[2,3],[3,2],[4,2],[7,4],[9,1]]){
   if(slot<occupied)continue;
   for(let j=0;j<count;j++){
    place((slot+j)%3===0?"Grease":"Oil",-1.8+1.2*(slot%4)+(j-(count-1)/2)*.266,.214+.86*Math.floor(slot/4),-3.18-.08*Math.sin(slot+j),.39*Math.sin(7*slot+j),1.08);
   }
  }
  place("Grease",2.48,1.06,-.81,-1.12);
  place("Oil",2.45,1.06,-1.07,-.91);
 }else{
  place("Zephyr",5.44,1.06,1.97,-.91,1.19);
  place("Porter",-4.19,0,2.52,1.14,1.23);
  place("Coffee",-4.59,0,3.54,.37,1.28);
  place("Coffee",-4.21,0,3.93,-1.17,1.06);
  for(let i=0;i<5;i++)place("Coffee",4.1+.73*(i%3),0,-5.95+Math.floor(i/3)*.74,i*1.41,1.05+i*.042);
 }
 return {building:shell.scene,port:port.scene};
}

export function lightInterior(scene:T.Scene,renderer:T.WebGLRenderer,{building,port}:{building:T.Group;port:T.Group},garage:boolean,refresh:()=>void){
 const loader=new T.TextureLoader();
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
   case "brick":finish(m,"brick");m.color.set(0xc4a894);m.roughness=1;m.roughnessMap=null;m.normalScale.setScalar(.52);break;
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
 const sky=map("scavenging/materials/blackwater-harbor-panorama",true);
 for(const side of garage?[-1]:[-1,1]){
  const moon=new T.SpotLight(0x82bdff,garage?68:415,garage?9:22,.85,.67);
  moon.position.set(side*(garage?2.75:7.6),garage?2.6:5,garage?-.25:-2);
  moon.target.position.set(0,0,garage?1:3);scene.add(moon,moon.target);
 }
 const fill=new T.PointLight(0xffbf79,garage?3:12,garage?3.5:5);
 fill.position.set(garage?1.48:-3.8,garage?2.15:3,garage?-1.4:2.7);scene.add(fill);
 scene.add(new T.HemisphereLight(0xc0d9ff,0x865334,.53));
 const desk=new T.PointLight(0xffad48,2.4,3);desk.position.set(garage?2.23:5.26,1.45,garage?.385:3.665);scene.add(desk);
 const tide=harbor(scene,port,garage,sky);
 return {floor,tide,dispose(){reflections.dispose();maps.forEach(t=>t.dispose());}};
}
