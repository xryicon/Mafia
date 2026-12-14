import {EffectComposer} from "three/examples/jsm/postprocessing/EffectComposer.js";
import {RenderPass} from "three/examples/jsm/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {OutputPass} from "three/examples/jsm/postprocessing/OutputPass.js";
import {fittings} from "./room-fittings";
import {dampFloor,wetWindows} from "./room-weather";
import {roomAudio} from "./room-audio";
import {lightInterior} from "./waterfront";
export {loadInterior} from "./waterfront";
import {garageBay} from "./garage-bay";
import * as T from "three";
import type {Store} from "@/lib/inventory";

export function startRoom(canvas:HTMLCanvasElement,s:Store,keys:Set<string>,near:(name:string)=>void,pose:{x:number;z:number;yaw:number;pitch:number},building:T.Group){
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
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(61,1,.05,90);
 scene.background=new T.Color(0x283949);
 scene.fog=new T.FogExp2(0x202c38,.027);
 eye.position.set(pose.x,1.67,pose.z);
 let painted=false;

 const cube=new T.BoxGeometry();
 const interior=lightInterior(scene,renderer,building,garage,()=>{painted=false;});
 const {wood,iron,floor}=interior,brass=0xb48249;
 const halo=lampHalo();
 const dust=new T.BufferGeometry();
 const motes=new Float32Array(1800);
 for(let i=0;i<motes.length;i+=3){
  motes[i]=(Math.random()-.5)*14;motes[i+1]=Math.random()*5;motes[i+2]=(Math.random()-.5)*22;
 }
 dust.setAttribute("position",new T.BufferAttribute(motes,3));
 const air=new T.Points(dust,new T.PointsMaterial({color:0xffdfa0,size:.018,transparent:true,opacity:.26,depthWrite:false}));
 scene.add(air);
 const batches=new Map<number|T.Material,T.Matrix4[]>();
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:number|T.Material,angle=0){
  const mat=new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
  if(!batches.has(m))batches.set(m,[]);
  batches.get(m)!.push(mat);
 }

 for(const z of garage?[-1.25,1.98]:[-11,-7,-3,1,5,9]){
  for(const x of garage?[0]:[-3.15,3.15]){
   const bloom=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffae51,transparent:true,opacity:.43,blending:T.AdditiveBlending,depthWrite:false}));
   bloom.position.set(x,garage?2.95:4.22,z);bloom.scale.setScalar(garage?1.58:3.3);scene.add(bloom);
  }
  const lamp=new T.PointLight(0xff9f47,garage?11:43,garage?7:13);
  lamp.position.set(garage?0:z%8===1||z===-7?-3:3,garage?2.84:4,z);
  if(z===(garage?-1.25:1)){
   lamp.castShadow=true;lamp.shadow.mapSize.setScalar(mobile?512:1024);lamp.shadow.normalBias=.023;
  }
  scene.add(lamp);
 }
 if(garage)garageBay(scene,box,s,{iron,wood});
 else{
 const sign=document.createElement("canvas");sign.width=1024;sign.height=160;
 const ctx=sign.getContext("2d")!;
 ctx.fillStyle="#10191a";ctx.fillRect(0,0,1024,160);ctx.strokeStyle="#c39258";ctx.lineWidth=5;ctx.strokeRect(8,8,1008,144);
 ctx.fillStyle="#f1ca8c";ctx.textAlign="center";ctx.font="bold 80px Georgia";ctx.fillText("BLACKWATER  ·  "+s.code,512,108,960);
 const plate=new T.CanvasTexture(sign);plate.colorSpace=T.SRGBColorSpace;
 const board=new T.Mesh(new T.PlaneGeometry(6.6,1.03),new T.MeshBasicMaterial({map:plate,toneMapped:false}));
 board.position.set(0,4.98,-11.5);scene.add(board);
 const count=Math.ceil(24*s.used/Math.max(1,s.capacity));
 for(let row=0;row<3;row++){

  for(let i=0;i<8;i++){
   if(row*8+i>=count)break;
   const z=i*1.1-3.85,y=.72+row*1.25;
   box(-6,y,z,1.45,1,1,wood);
   for(const dy of [-.4,.4])box(-6,y+dy,z,1.53,.1,1.04,wood);
   for(const dz of [-.35,.35])box(-6,y,z+dz,1.5,1.02,.08,iron);
  }
 }

  const key=new T.SpotLight(0xffb764,164,13,.83,.62);
  key.position.set(0,5,-7);key.target.position.set(0,2,-11.7);scene.add(key,key.target);
  for(const side of [-1,1]){
   const c=document.createElement("canvas");c.width=512;c.height=384;
   const ctx=c.getContext("2d")!;ctx.fillStyle="#192220";ctx.fillRect(0,0,512,384);
   ctx.strokeStyle="#bf9659";ctx.lineWidth=7;ctx.strokeRect(10,10,492,364);
   ctx.textAlign="center";ctx.fillStyle="#f1ca8c";ctx.font="bold 45px Georgia";ctx.fillText("BLACKWATER",256,74);
   ctx.font="bold 150px Georgia";ctx.fillText(side<0?"01":"02",256,242);
   ctx.font="bold 37px Georgia";ctx.fillText(side<0?"RECEIVING":"DISPATCH",256,324);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   const plaque=new T.Mesh(new T.PlaneGeometry(2.4,1.8),new T.MeshStandardMaterial({map:tex}));
   plaque.position.set(side*4.86,2.75,-11.91);scene.add(plaque);
  }
 }

 if(s.station_space){
  const x=garage?2.18:5.21,z=garage?-.38:2.9;
  for(let i=0;i<3;i++)box(x-.22,1.17+i*.085,z-.85,.46,.08,.56,i===1?wood:iron);
  for(const d of [-.21,.21])box(x-.22,1.4,z-.85+d,.42,.24,.082,iron);
  box(x-.22,1.23,z-.85,.05,.05,.89,brass);
  box(x-.22,1.23,z-1.29,.033,.42,.033,iron);
 }
 fittings(scene,box,garage,wood,iron,Math.ceil(12*s.used/Math.max(1,s.capacity)),()=>{painted=false;});
 for(const [m,matrices] of batches){
  const mesh=new T.InstancedMesh(cube,typeof m==="number"?new T.MeshStandardMaterial({color:m}):m,matrices.length);
  mesh.receiveShadow=true;mesh.castShadow=true;
  matrices.forEach((v,i)=>mesh.setMatrixAt(i,v));scene.add(mesh);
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
  if(e.pointerType==="mouse")capture();
  if(document.pointerLockElement!==canvas)canvas.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY;
 };
 canvas.onpointermove=e=>{
  if(document.pointerLockElement===canvas)return;
  if(!canvas.hasPointerCapture(e.pointerId))return;
  yaw-=(e.clientX-x)*.005;pitch=T.MathUtils.clamp(pitch-(e.clientY-y)*.004,-1,1);
  x=e.clientX;y=e.clientY;
 };
 const down=(e:KeyboardEvent)=>{if(document.querySelector("dialog[open]"))return;if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^(w|a|s|d|ArrowLeft|ArrowRight|ArrowUp|ArrowDown)$/i.test(e.key)){e.preventDefault();keys.add(e.key.toLowerCase());}};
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
 const free=(x:number,z:number)=>garage?
  Math.abs(x)<2.36&&!(x< -1.87&&Math.abs(z+1.84)<.95)&&z> -2.52&&z<3.41&&!(x< -1.84&&Math.abs(z-.3)<.8)&&!(x>1.24&&Math.abs(z+.4)<1.56):
  Math.abs(x)<7.2&&Math.abs(z)<11.1&&!(x< -4.7&&Math.abs(z)<4.85)&&!(x>4.22&&x<6.12&&Math.abs(z-2.9)<1.62)&&!(x< -3.48&&x> -4.9&&Math.abs(z-2.52)<.77)&&!(x< -3.63&&x> -4.95&&Math.abs(z-3.74)<.63)&&!(x>3.44&&x<6.12&&Math.abs(z+5.68)<1.02)&&!(x< -3.4&&(Math.abs(z-5)<1||Math.abs(z+6)<1))&&!(x< -4.1&&z< -6.9&&z> -8.6)&&!(x>3&&x<6.3&&Math.abs(z+7)<1.2);
 
 const weather=wetWindows(scene,garage);
 function reflectionCapable(){return !software&&!mobile&&renderer.extensions.has("EXT_color_buffer_float");}
 const reflection=!reflectionCapable()?null:dampFloor(scene,garage,floor.map!);
 const audio=roomAudio(canvas,garage);
 const step=new T.Vector3(),axis=new T.Vector3(0,1,0);
 renderer.setAnimationLoop(()=>{
  const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
  if(document.querySelector("dialog[open]")||document.hidden){audio.update(false);keys.clear();return;}
  if(!keys.size)audio.update(false);
  if(software&&painted&&!keys.size&&Math.abs(look-yaw)+Math.abs(tilt-pitch)<.0001)return;
  painted=true;
  look=T.MathUtils.damp(look,yaw,26,dt);tilt=T.MathUtils.damp(tilt,pitch,26,dt);
  eye.rotation.set(tilt,look,0,"YXZ");
  step.set(held("d","arrowright")-held("a","arrowleft"),0,held("s","arrowdown")-held("w","arrowup")).normalize().applyAxisAngle(axis,look).multiplyScalar(dt*4);
  const p=eye.position,oldX=p.x,oldZ=p.z;
  if(free(p.x+step.x,p.z))p.x+=step.x;
  if(free(p.x,p.z+step.z))p.z+=step.z;
  audio.update(p.x!==oldX||p.z!==oldZ);
  const next=garage?
   (p.z< -1.32?"Storage":p.z>2.86&&Math.abs(p.x)<2?"Exit":p.x>.4&&Math.abs(p.z)<1.32?(s.station_space?"Workbench":"Install station"):""):
   p.x< -3&&Math.abs(p.z)<5?"Storage":p.x>3&&Math.abs(p.z-2.9)<2.7?(s.station_space?"Workbench":"Install station"):Math.abs(p.z)>9&&Math.abs(p.x)<3?"Exit":"";
  if(next!==label){label=next;near(next);}
  air.position.y=Math.sin(now*.00032)*.18;air.position.x=Math.cos(now*.00024)*.23;
  weather.update(now);
  if(composer)composer.render(dt);else renderer.render(scene,eye);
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
  scene.traverse(o=>{if(o instanceof T.Sprite)o.material.dispose();if(o instanceof T.Light)o.dispose();});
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
