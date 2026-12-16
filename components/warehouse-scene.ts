import {placementPreview} from "./placement-preview";
import {positions,footprint,overlap,distance,garageProps,obstacles,type Piece,type PlacementControl,offsets,type RoomLayout} from "@/lib/room-layout";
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
import {roomPots,type PotControls,type PotHint} from "./garden-scene";
import * as T from "three";
import type {Store} from "@/lib/inventory";

export function startRoom(canvas:HTMLCanvasElement,s:Store,keys:Set<string>,near:(name:string)=>void,pose:{x:number;z:number;yaw:number;pitch:number},building:Awaited<ReturnType<typeof import('./waterfront').loadInterior>>,progress:(value:number)=>void,live:{current:RoomLayout},control:PlacementControl,controller:{current:PotControls|null},hint:(v:PotHint)=>void,refresh:()=>void){
 let plan=live.current;
 const {side:wall,rack,slide}=offsets(plan,s.building_type==="garage");
 const garage=s.building_type==="garage";
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.localClippingEnabled=true;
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
  ropes.scale.x=wall;ropes.position.x=-wall*slide;ropes.position.z=rack;scene.add(ropes);fittings(ropes,building.objects.rack);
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
 const garden=roomPots(scene,eye,garage,s.id,hint,()=>{if(pitch>-.72)pitch=tilt=-.82;},b=>boxes.all.some(o=>overlap(o,b)),refresh);
 controller.current=garden;
 const motion=roomMotion();
 const down=(e:KeyboardEvent)=>{
  if(document.querySelector("dialog[open],.wh-room .wh-toggle[aria-expanded=true]")||e.metaKey||e.altKey)return;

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
 const preview=placementPreview(scene,garage,building.objects,control,garden.intersects);
 function collision(value:RoomLayout){
  const at=positions(value,garage);
  const bench=footprint("bench",at.bench,garage),rack=footprint("rack",at.rack,garage);
  const fixed=garage?garageProps(value,[bench,rack]).boxes:obstacles(value,garage);
  return {bench,rack,all:[bench,rack,...fixed]};
 }
 let boxes=collision(plan);
 const free=(x:number,z:number)=>Math.abs(x)<(garage?2.36:7.2)&&Math.abs(z)<(garage?3.41:11.1)&&boxes.all.every(b=>distance(b,x,z)>.29);
 const weather=wetWindows(scene,garage);
 function reflectionCapable(){return !software&&!mobile&&renderer.extensions.has("EXT_color_buffer_float");}
 const reflection=!reflectionCapable()?null:dampFloor(scene,garage,floor.map!);
 const audio=roomAudio(canvas,garage);
 let lastPaint=0,opened=false;
 const step=new T.Vector3(),axis=new T.Vector3(0,1,0);
 renderer.setAnimationLoop(()=>{
  const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
  if(document.querySelector("dialog[open]")||document.hidden){audio.update(false);keys.clear();return;}
  if(!opened&&!interior.ready()){keys.clear();return;}
  const piece=canvas.dataset.moving as Piece|undefined;
  if(live.current!==plan){
   plan=live.current;
   building.arrange(plan);interior.moveLamp(plan);
   boxes=collision(plan);
   renderer.shadowMap.needsUpdate=true;painted=false;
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
  if(free(p.x+step.x,p.z)&&!garden.blocked(p.x+step.x,p.z))p.x+=step.x;
  if(free(p.x,p.z+step.z)&&!garden.blocked(p.x,p.z+step.z))p.z+=step.z;
  audio.update(move.grounded&&(p.x!==oldX||p.z!==oldZ),move.rate);
  preview.update(piece,plan,p,look,tilt);
  const craft=s.station_space?"Craft items":"Install station";
  const shelf=distance(boxes.rack,p.x,p.z),table=distance(boxes.bench,p.x,p.z);
  const storageRange=(garage?1.64:2.08)+(label==="Storage" ? .15 : 0);
  const benchRange=(garage?1.13:1.55)+(label===craft ? .15 : 0);
  const byExit=garage?p.z>2.86&&Math.abs(p.x)<2:Math.abs(p.z)>9&&Math.abs(p.x)<3;
  const next=byExit?"Exit":table<benchRange&&(shelf>=storageRange||table<shelf)?craft:shelf<storageRange?"Storage":"";
  if(next!==label){label=next;near(next);}
  air.position.y=Math.sin(now*.00032)*.18;air.position.x=Math.cos(now*.00024)*.23;
  garden.update(now);audio.lamp(garden.lampVolume());
  weather.update(now);
  if(composer)composer.render(dt);else renderer.render(scene,eye);
  if(!opened){opened=true;progress(1);}
 });
 return ()=>{
  controller.current=null;garden.dispose();
  preview.dispose();interior.dispose();audio.dispose();weather.dispose();reflection?.dispose();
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
