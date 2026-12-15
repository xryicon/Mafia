import {offsets,type RoomLayout} from "@/lib/room-layout";
import {pendantRows,pendantColumns} from "./room-masonry";
import {roomMotion} from "@/lib/room-motion";
import {EffectComposer} from "three/examples/jsm/postprocessing/EffectComposer.js";
import {RenderPass} from "three/examples/jsm/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {OutputPass} from "three/examples/jsm/postprocessing/OutputPass.js";
import {fittings} from "./room-fittings";
import {dampFloor,wetWindows} from "./room-weather";
import {roomAudio} from "./room-audio";
import {lightInterior} from "./waterfront";
export {loadInterior} from "./waterfront";
import * as T from "three";
import type {Store} from "@/lib/inventory";

export function startRoom(canvas:HTMLCanvasElement,s:Store,keys:Set<string>,near:(name:string)=>void,pose:{x:number;z:number;yaw:number;pitch:number},building:Awaited<ReturnType<typeof import('./waterfront').loadInterior>>,progress:(value:number)=>void,live:{current:RoomLayout}){
 let plan=live.current;
 let {side:wall,bench,rack,push,slide,turned}=offsets(plan,s.building_type==="garage");
 const garage=s.building_type==="garage";
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 const gl=renderer.getContext(),info=gl.getExtension("WEBGL_debug_renderer_info");
 const software=!!info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
 const mobile=matchMedia("(pointer:coarse)").matches;
 renderer.setPixelRatio(software ? 1 : Math.min(mobile?1.4:2,window.devicePixelRatio));
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=.93;
 renderer.shadowMap.enabled=!software;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(61,1,.05,155);
 scene.background=new T.Color(0x283949);
 scene.fog=new T.FogExp2(0x202c38,.027);
 eye.position.set(pose.x,1.67,pose.z);
 let painted=false;


 const interior=lightInterior(scene,renderer,building,garage,plan,()=>{painted=false;},progress);
 const {floor}=interior;
 const halo=lampHalo();
 const dust=new T.BufferGeometry();
 const motes=new Float32Array(1800);
 for(let i=0;i<motes.length;i+=3){
  motes[i]=(Math.random()-.5)*14;motes[i+1]=Math.random()*5;motes[i+2]=(Math.random()-.5)*22;
 }
 dust.setAttribute("position",new T.BufferAttribute(motes,3));
 const air=new T.Points(dust,new T.PointsMaterial({color:0xffdfa0,size:.018,transparent:true,opacity:.26,depthWrite:false}));
 scene.add(air);
 for(const z of pendantRows(garage)){
  for(const x of pendantColumns(garage)){
   const bloom=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffae51,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false}));
   bloom.position.set(x,garage?2.95:4.22,z);bloom.scale.setScalar(garage?1.02:2.05);scene.add(bloom);
  }
  const lamp=new T.PointLight(0xffae60,garage?10:39,garage?7:13);
  lamp.position.set(garage?0:z%8===1||z===-7?-3.15:3.15,garage?2.68:3.87,z);
  if(z===(garage?-1.25:1)){
   lamp.castShadow=true;lamp.shadow.mapSize.setScalar(mobile?512:1024);lamp.shadow.normalBias=.023;
  }
  scene.add(lamp);
 }
 for(const side of [-1,1]){
  const lamp=new T.PointLight(0xff9f47,garage?1.75:7,garage?3.2:5.5);
  lamp.position.set(side*(garage?2.655:4.25),garage?2.29:3.13,garage?-3.65:-11.5);
  scene.add(lamp);
 }
 const entrance=new T.SpotLight(0xffbf80,garage?8:86,garage?6:11,1.05,.72);
 entrance.position.set(garage?-1.26:2.1,garage?3:5,garage?1.87:8);
 entrance.target.position.set(0,garage?1.3:2,garage?3.9:11.8);
 scene.add(entrance,entrance.target);
 const ropes=new T.Group();
 if(!garage){
  const key=new T.SpotLight(0xffb764,93,13,.83,.62);
  key.position.set(-2.33,5,-8.5);key.target.position.set(0,2,-11.7);scene.add(key,key.target);
  ropes.scale.x=wall;ropes.position.x=-wall*slide;ropes.position.z=rack;scene.add(ropes);fittings(ropes);
 }
 const composer=reflectionCapable()?new EffectComposer(renderer):null;
 const bloom=composer?new UnrealBloomPass(new T.Vector2(512,288),.085,.14,1.72):null;
 const output=new OutputPass();
 if(composer&&bloom){composer.addPass(new RenderPass(scene,eye));composer.addPass(bloom);composer.addPass(output);}
 const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight||1;eye.aspect=w/h;eye.updateProjectionMatrix();renderer.setSize(w,h,false);composer?.setSize(w,h);};
 const observer=new ResizeObserver(()=>{resize();painted=false;});observer.observe(canvas);resize();
 let look=pose.yaw,tilt=pose.pitch,yaw=look,pitch=tilt,x=0,y=0,last=performance.now(),label="";
 const capture=()=>{
  if(document.pointerLockElement||!canvas.requestPointerLock)return;
  try{canvas.requestPointerLock()?.catch(()=>{});}catch{/* Drag remains available. */}
 };
 canvas.onpointerdown=e=>{
  if(document.pointerLockElement===canvas)return;
  if(e.pointerType==="mouse")capture();
  if(document.pointerLockElement!==canvas)canvas.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY;
 };
 canvas.onpointermove=e=>{
  if(document.pointerLockElement===canvas)return;
  if(!canvas.hasPointerCapture(e.pointerId))return;
  yaw-=(e.clientX-x)*.005;pitch=T.MathUtils.clamp(pitch-(e.clientY-y)*.004,-1,1);
  x=e.clientX;y=e.clientY;
 };
 const motion=roomMotion();
 const down=(e:KeyboardEvent)=>{
  if(document.querySelector("dialog[open],.wh-room .wh-toggle[aria-expanded=true]")||e.metaKey||e.altKey)return;
  if(canvas.dataset.moving&&e.key.startsWith("Arrow"))return;
  if(e.code==="Space"){
   if(e.target instanceof HTMLElement&&e.target.closest("button,a,input,textarea,select")&&document.pointerLockElement!==canvas)return;
   e.preventDefault();
   if(!e.repeat)keys.add("jump");
  }else if(/^(w|a|s|d|c|control|shift|ArrowLeft|ArrowRight|ArrowUp|ArrowDown)$/i.test(e.key)){
   if(e.ctrlKey&&e.key.toLowerCase()==="c")return;
   e.preventDefault();keys.add(e.key.toLowerCase());
  }
 };
 const up=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());
 const clear=()=>keys.clear();
 const mouse=(e:MouseEvent)=>{
  if(document.pointerLockElement!==canvas)return;
  yaw-=e.movementX*.003;
  pitch=T.MathUtils.clamp(pitch-e.movementY*.003,-1.25,1.25);
 };
 document.addEventListener("mousemove",mouse);
 document.addEventListener("pointerlockchange",clear);
 window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",clear);
 const held=(a:string,b:string)=>Number(keys.has(a)||keys.has(b));
 const free=(worldX:number,worldZ:number)=>{
  if(garage&&(Math.abs(worldX)>=2.36||worldZ<=-3.49||worldZ>=3.41))return false;
  const x=turned?-worldZ-1.08:worldX*wall,z=turned?worldX-.99:worldZ;
  const toolX=turned?-worldX:x,toolZ=turned?worldZ:z;
  return garage?
  !(toolX< -1.87&&Math.abs(toolZ-rack+1.84)<.95)&&z> -2.52+rack&&!(toolX< -1.84&&Math.abs(toolZ-.3)<.8)&&!(x>1.24+push&&Math.abs(z-bench+.4)<1.56):
  Math.abs(x)<7.2&&Math.abs(z)<11.1&&!(x+slide< -4.7&&Math.abs(z-rack)<4.85)&&!(x-push>4.22&&x-push<6.12&&Math.abs(z-bench-2.9)<1.62)&&!(x+slide< -3.48&&x+slide> -4.9&&Math.abs(z-rack-2.52)<.77)&&!(x+slide< -3.63&&x+slide> -4.95&&Math.abs(z-rack-3.74)<.63)&&!(x>3.44&&x<6.12&&Math.abs(z+5.68)<1.02)&&!(x+slide< -3.4&&(Math.abs(z-rack-5)<1||Math.abs(z-rack+6)<1))&&!(x+slide< -4.1&&z-rack< -6.9&&z-rack> -8.6)&&!(x>3&&x<6.3&&Math.abs(z+7)<1.2);
 };
 
 const weather=wetWindows(scene,garage);
 function reflectionCapable(){return !software&&!mobile&&renderer.extensions.has("EXT_color_buffer_float");}
 const reflection=!reflectionCapable()?null:dampFloor(scene,garage,floor.map!);
 const audio=roomAudio(canvas,garage);
 let lastPaint=0,opened=false,selected='';
 const step=new T.Vector3(),axis=new T.Vector3(0,1,0);
 renderer.setAnimationLoop(()=>{
  const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
  if(document.querySelector("dialog[open]")||document.hidden){audio.update(false);keys.clear();return;}
  if(!opened&&!interior.ready()){keys.clear();return;}
  const piece=canvas.dataset.moving||"";
  const aim=piece&&(selected!==piece||live.current!==plan);
  selected=piece;
  if(live.current!==plan){
   plan=live.current;
   ({side:wall,bench,rack,push,slide,turned}=offsets(plan,garage));
   building.arrange(plan);interior.moveLamp(plan);
   ropes.scale.x=wall;ropes.position.set(-wall*slide,0,rack);
   renderer.shadowMap.needsUpdate=true;painted=false;
   // Step into the aisle only if the new furniture overlaps the player.
   if(!free(eye.position.x,eye.position.z)){
    eye.position.x=0;
    if(!free(0,eye.position.z))eye.position.z=garage?2.73:8.55;
   }
  }
  if(aim){
   // Keep the selected piece in view when it changes walls.
   const shelf=piece==="rack";
   const x=shelf?(garage?0:-6-slide):(garage?2.18:5.21)+push;
   const z=shelf?(garage?-3.44:0)+rack:(garage?-.38:2.9)+bench;
   const dx=(turned?z+.99:x*wall)-eye.position.x;
   const dz=(turned?-x-1.08:z)-eye.position.z;
   const angle=Math.atan2(-dx,-dz)-look;
   yaw=look+Math.atan2(Math.sin(angle),Math.cos(angle));
   pitch=shelf?0:-Math.atan2(.45,Math.max(1,Math.hypot(dx,dz)));
  }
  const move=motion(keys,dt);
  const changing=eye.position.y!==move.eye;
  eye.position.y=move.eye;
  interior.tide(dt);
  if(!keys.size)audio.update(false);
  if(software&&painted&&!changing&&now-lastPaint<100&&!keys.size&&Math.abs(look-yaw)+Math.abs(tilt-pitch)<.0001)return;
  lastPaint=now;painted=true;
  look=T.MathUtils.damp(look,yaw,26,dt);tilt=T.MathUtils.damp(tilt,pitch,26,dt);
  eye.rotation.set(tilt,look,0,"YXZ");
  step.set(held("d","arrowright")-held("a","arrowleft"),0,held("s","arrowdown")-held("w","arrowup")).normalize().applyAxisAngle(axis,look).multiplyScalar(dt*move.speed);
  const p=eye.position,oldX=p.x,oldZ=p.z;
  if(free(p.x+step.x,p.z))p.x+=step.x;
  if(free(p.x,p.z+step.z))p.z+=step.z;
  audio.update(move.grounded&&(p.x!==oldX||p.z!==oldZ),move.rate);
  // A small release margin keeps the prompt stable at the edge of each zone.
  const craft=s.station_space?"Craft items":"Install station";
  const shelfMargin=label==="Storage" ? .18 : 0, benchMargin=label===craft ? .18 : 0, doorMargin=label==="Exit" ? .12 : 0;
  const localX=turned?-p.z-1.08:p.x*wall,localZ=turned?p.x-.99:p.z;
  const shelfZ=localZ-rack,benchZ=localZ-bench;
  const byShelves=garage?shelfZ< -1.32&&(!turned||p.z<1.6):localX< -3-slide&&Math.abs(shelfZ)<5;
  const byBench=garage?localX>.4&&Math.abs(benchZ)<1.32:localX>3+push&&Math.abs(benchZ-2.9)<2.7;
  const byExit=garage?p.z>2.86-doorMargin&&Math.abs(p.x)<2+doorMargin:Math.abs(p.z)>9-doorMargin&&Math.abs(p.x)<3+doorMargin;
  const holdShelves=garage?shelfZ< -1.32+shelfMargin&&(!turned||p.z<1.8):localX< -3-slide+shelfMargin&&Math.abs(shelfZ)<5+shelfMargin;
  const holdBench=garage?localX>.4-benchMargin&&Math.abs(benchZ)<1.32+benchMargin:localX>3+push-benchMargin&&Math.abs(benchZ-2.9)<2.7+benchMargin;
  const next=byShelves?"Storage":byBench?craft:byExit?"Exit":holdShelves?"Storage":holdBench?craft:"";
  if(next!==label){label=next;near(next);}
  air.position.y=Math.sin(now*.00032)*.18;air.position.x=Math.cos(now*.00024)*.23;
  weather.update(now);
  if(composer)composer.render(dt);else renderer.render(scene,eye);
  if(!opened){opened=true;progress(1);}
 });
 return ()=>{
  interior.dispose();audio.dispose();weather.dispose();reflection?.dispose();
  Object.assign(pose,{x:eye.position.x,z:eye.position.z,yaw,pitch});
  document.removeEventListener("mousemove",mouse);document.removeEventListener("pointerlockchange",clear);
  if(document.pointerLockElement===canvas)document.exitPointerLock();
  renderer.setAnimationLoop(null);observer.disconnect();canvas.onpointerleave=canvas.onpointerdown=canvas.onpointermove=null;
  window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear);
  scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose();}});
  dust.dispose();air.material.dispose();halo.dispose();
  scene.traverse(o=>{if(o instanceof T.Sprite){o.material.map?.dispose();o.material.dispose();}if(o instanceof T.Light)o.dispose();});
  bloom?.dispose();composer?.dispose();output.dispose();renderer.dispose();
 };
}

function lampHalo(){
 const canvas=document.createElement("canvas");canvas.width=canvas.height=128;
 const c=canvas.getContext("2d")!,g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,"#fff");g.addColorStop(.24,"#ffffff55");g.addColorStop(1,"#ffffff00");
 c.fillStyle=g;c.fillRect(0,0,128,128);
 return new T.CanvasTexture(canvas);
}
