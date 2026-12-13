import {garageBay} from "./garage-bay";
import * as T from "three";
import type {Store} from "@/lib/inventory";

export function startRoom(canvas:HTMLCanvasElement,s:Store,keys:Set<string>,near:(name:string)=>void,pose:{x:number;z:number;yaw:number;pitch:number}){
 const garage=s.building_type==="garage";
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 const gl=renderer.getContext(),info=gl.getExtension("WEBGL_debug_renderer_info");
 const software=!!info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
 const mobile=matchMedia("(pointer:coarse)").matches;
 renderer.setPixelRatio(software ? .5 : Math.min(mobile?1.4:2,window.devicePixelRatio));
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.18;
 renderer.shadowMap.enabled=!software;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(68,1,.05,60);
 scene.background=new T.Color(0x283949);
 scene.fog=new T.FogExp2(0x273136,.033);
 eye.position.set(pose.x,1.67,pose.z);
 let painted=false;
 const cube=new T.BoxGeometry(),loader=new T.TextureLoader();
 function texture(file:string,x:number,y:number){
  const t=loader.load("/art/scavenging/materials/"+file+".webp",()=>{painted=false;});
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;
 }
 const brick=new T.MeshStandardMaterial({map:texture("warehouse-brick",5,2),color:0xb69b87});
 const floor=new T.MeshStandardMaterial({map:texture("dockside-asphalt",5,7),roughness:.65});
 brick.bumpMap=brick.map;brick.bumpScale=.075;
 floor.bumpMap=floor.map;floor.bumpScale=.026;floor.roughnessMap=floor.map;floor.roughness=.92;
 const iron=new T.MeshStandardMaterial({color:0x434345,roughness:.48,metalness:.48});
 const wood=timber(),brass=0xb48249;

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
 const labelMat=new T.MeshBasicMaterial({color:0xd9ba84});
 const glow=new T.MeshBasicMaterial({color:0xffe6a1});
 function street(side:number,offset:number){
  box(side*(17-offset),-.26,0,18,.4,70,floor);
  const lit=new T.MeshBasicMaterial({color:0xffbc6d,toneMapped:false});
  for(let i=-5;i<=5;i++){
   const z=i*5.7,h=5+((i+6)*7+(side+1))%5*1.6;
   const facade=side*(17-offset+Math.sin(i)*1.3);
   box(facade+side*2,h/2,z,4,h,5.55,brick);
   box(facade+side*2,h,z,4.4,.36,5.8,iron);
   box(facade+side*3,h+.8,z+1,.7,1.7,.7,brick);
   for(let j=1.6;j<h-.6;j+=2.6){
    box(facade,j-.88,z,.32,.16,5.6,iron);
    for(let k=-1;k<=1;k++){
     box(facade,j,z+k*1.65,.16,1.5,1.05,Math.cos(i*17+j*4+k)>.2?lit:iron);
     box(facade-side*.1,j,z+k*1.65,.05,1.5,.07,iron);
     box(facade-side*.1,j+.2,z+k*1.65,.05,.08,1.05,iron);
    }
   }
   if(i%2===0){
    box(side*(12-offset),1.9,z,.12,3.8,.12,iron);
    box(side*(12-offset),4,z,.34,.54,.34,glow);
    box(side*(12-offset),4.3,z,.5,.12,.5,iron);
   }
  }
 }
 if(garage){
  garageBay(scene,box,s,{iron,wood,brick,floor,glow});
  street(-1,5);
 }else{
 const harbor=texture("blackwater-harbor-panorama",1,1);
 box(0,-.1,0,16,.2,24,floor);box(0,8,0,16,.2,24,iron);
 for(const side of [-1,1]){
  box(0,4,12*side,16,8,.2,brick);
  box(8*side,.7,0,.2,1.4,24,brick);
  box(8*side,7,0,.2,2,24,brick);
  for(const z of [-11,11])box(side*8,3.7,z,.2,4.6,2,brick);
  const city=new T.Mesh(new T.PlaneGeometry(112,31),new T.MeshBasicMaterial({map:harbor,color:0x9cbad3,toneMapped:false}));
  city.position.set(side*29,6,0);city.rotation.y=-side*Math.PI/2;scene.add(city);
  street(side,0);
  box(2*side,.006,0,.07,.01,23,brass);
  for(let z=-10;z<=10;z+=4){
   box(side*7.7,4,z,.34,8,.32,iron);
   box(side*5.7,6.65,z,5,.24,.24,wood,-side*.44);
   if(z===10)continue;
   box(side*8,3.7,z,.62,4.6,.64,brick);
   for(let j=0;j<=4;j++){
    box(side*7.75,3.7,z+.32+j*.84,.12,4.65,.07,iron);
    box(side*7.75,1.4+j*1.15,z+2,.12,.08,3.5,iron);
   }
   box(side*7.7,1.36,z+2,.48,.15,3.7,wood);
  }
 }
 scene.add(new T.HemisphereLight(0xb4cce1,0x645043,software?1.5:.85));
 for(let z=-10;z<=10;z+=4){
  box(0,5.75,z,16,.32,.32,wood);
  box(0,7,z,.2,2.45,.22,iron);
  for(const x of [-3,3]){
   box(x,5.1,z,.034,1.2,.034,iron);
   const shade=new T.Mesh(new T.CylinderGeometry(.13,.5,.32,16),iron);
   shade.position.set(x,4.55,z);scene.add(shade);
   box(x,4.37,z,.55,.09,.55,glow);
  }
  const lamp=new T.PointLight(0xffb665,86,11,2);
  lamp.position.set(z%8===-2||z%8===6?-3:3,4,z);if(!software||Math.abs(z)===2)scene.add(lamp);
  if(z===2){
   lamp.castShadow=true;lamp.shadow.mapSize.setScalar(mobile?256:512);
   lamp.shadow.normalBias=.035;lamp.shadow.bias=-.0003;lamp.shadow.radius=3;
  }
  for(const x of [-3,3]){
   const bloom=new T.Sprite(new T.SpriteMaterial({map:halo,color:0xffab49,transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false}));
   bloom.position.set(x,4.27,z);bloom.scale.set(2.9,2.9,1);scene.add(bloom);
  }
 }
 for(const z of [-11.74,11.74]){
  for(let i=-9;i<=9;i++)box(i*.32,2.05,z,.31,4.1,.16,i%2?wood:0x573521);
  for(const y of [.35,2,3.86])box(0,y,z,6.3,.16,.3,iron);
  for(const x of [-1.5,1.5])box(x,2.1,z,4.45,.15,.29,wood,Math.sign(x)*.89);
  box(0,4.2,z,7,.16,.32,iron);
 }
 const sign=document.createElement("canvas");sign.width=1024;sign.height=160;
 const ctx=sign.getContext("2d")!;
 ctx.fillStyle="#10191a";ctx.fillRect(0,0,1024,160);ctx.strokeStyle="#c39258";ctx.lineWidth=5;ctx.strokeRect(8,8,1008,144);
 ctx.fillStyle="#f1ca8c";ctx.textAlign="center";ctx.font="bold 80px Georgia";ctx.fillText("BLACKWATER  ·  "+s.code,512,108,960);
 const board=new T.Mesh(new T.PlaneGeometry(6.6,1.03),new T.MeshBasicMaterial({map:new T.CanvasTexture(sign)}));
 board.position.set(0,4.98,-11.5);scene.add(board);
 // Cool skylight cutting across the warm loading bay.
 const sky=new T.SpotLight(0x9dcfff,720,21,.58,.65);
 sky.position.set(7.5,5.1,-4);sky.target.position.set(-2,0,1);
 sky.castShadow=true;sky.shadow.mapSize.setScalar(mobile?512:1024);sky.shadow.normalBias=.025;
 scene.add(sky,sky.target);
 for(const side of [-1,1]){
  for(let n=0;n<3;n++)box(7.57*side,.36+n*.19,0,.12,.12,23.8,n===2?0x845138:iron);
  for(let z=-10;z<=10;z+=4){
   box(7.52*side,1,z,.46,2,.56,iron);
   for(const y of [.35,1.7])box(7.51*side,y,z,.49,.08,.61,brass);
   box(5.5*side,6.6,z,.16,2,.16,iron);
  }
 }
 // Rack uprights, shelf lips, numbered picking bays and pallet slats.
 for(let r=0;r<3;r++){
  const y=.12+r*1.25;
  box(-5.09,y,0,.08,.19,9.1,iron);
  for(let i=0;i<8;i++){
   const z=i*1.1-3.85;
   box(-5.03,y,z,.055,.12,.38,labelMat);
   for(let j=0;j<5;j++)box(-4.99,y,z-.12+j*.056,.015,.07,.012+j%2*.018,iron);
   for(let j=0;j<4;j++)box(-6,y+.083,z-.36+j*.24,1.67,.04,.2,wood);
  }
 }
 for(const z of [-4.5,0,4.5]){
  box(-5.2,.26,z,.29,.52,.29,brass);
  for(let i=0;i<10;i++)box(-5.13,.6+i*.34,z,.044,.065,.065,brass);
 }
 const count=Math.ceil(24*s.used/Math.max(1,s.capacity));
 for(let row=0;row<3;row++){
  box(-6,.12+row*1.25,0,1.8,.14,9,wood);
  for(let i=0;i<8;i++){
   if(row*8+i>=count)break;
   const z=i*1.1-3.85,y=.72+row*1.25;
   box(-6,y,z,1.45,1,1,0x93643d);
   for(const dy of [-.4,.4])box(-6,y+dy,z,1.53,.1,1.04,wood);
   for(const dz of [-.35,.35])box(-6,y,z+dz,1.5,1.02,.08,iron);
  }
 }
 for(const x of [-6.8,-5.2])for(const z of [-4.5,0,4.5])box(x,1.92,z,.12,3.84,.12,iron);
 }
 const benchOffset=garage?3.92:0;
 const bench:typeof box=(x,y,z,w,h,d,m,a)=>box(x-benchOffset,y,z,w,h,d,m,a);
 if(s.station_space){
  bench(5.9,1,0,1.65,.18,4,wood);
  for(const x of [5.3,6.5])for(const z of [-1.7,1.7])bench(x,.5,z,.17,1,.17,iron);
  bench(6.6,1.62,0,.12,1.3,4,wood);
  for(let i=0;i<8;i++)bench(6.48,1.6,i*.44-1.6,.12,.3+i%3*.15,.1,brass);
  // Cabinet, drawer pulls, rail, vice, tool handles and bent-neck task lamp.
  bench(5.9,.51,1.14,1.25,.94,1.36,wood);
  for(let i=0;i<4;i++){
   const y=.18+i*.215;
   bench(5.24,y,1.14,.11,.196,1.25,0x44332a);
   bench(5.15,y,1.14,.08,.042,.38,brass);
  }
  bench(5.92,.26,-.64,1.19,.095,2.1,wood);
  for(let j=0;j<5;j++)bench(5.92,.42,-1.4+j*.26,.84,.19,.23,j%2?wood:iron);
  bench(5.48,1.155,-1.3,.65,.13,.65,iron);
  for(const z of [-1.52,-1.17]){
   bench(5.46,1.31,z,.46,.25,.12,0x354956);
   bench(5.46,1.46,z,.51,.06,.14,iron);
  }
  bench(5.45,1.27,-1.28,.095,.095,.97,iron);
  bench(5.45,1.27,-.8,.047,.45,.047,brass);
  bench(6.32,1.88,0,.08,.065,3.8,iron);
  for(let i=0;i<8;i++){
   const z=i*.44-1.6;
   bench(6.36,1.56,z,.07,.25,.087,wood);
   bench(6.34,1.88,z,.09,.11,i%2?.24:.12,iron);
  }
  bench(5.73,1.105,0,.87,.026,.95,0x355365);
  for(let i=0;i<6;i++)bench(5.7,1.122,-.32+i*.11,.52,.005,.009,labelMat);
  bench(6,1.13,1.42,.41,.09,.41,iron);
  bench(6.06,1.49,1.42,.055,.78,.055,brass,-.2);
  bench(5.84,1.95,1.42,.63,.055,.055,brass,-.33);
  bench(5.56,2,1.42,.37,.19,.36,0x214537);
  bench(5.56,1.89,1.42,.33,.04,.33,glow);
  const taskLight=new T.PointLight(0xffcc88,3,2.5);
  taskLight.position.set(5.57-benchOffset,1.79,1.42);scene.add(taskLight);
  box(6.3,2.2,0,.4,.06,2,glow);
 }

 for(const [m,matrices] of batches){
  const mesh=new T.InstancedMesh(cube,typeof m==="number"?new T.MeshStandardMaterial({color:m}):m,matrices.length);
  mesh.receiveShadow=true;mesh.castShadow=m!==glow&&m!==floor;
  matrices.forEach((v,i)=>mesh.setMatrixAt(i,v));scene.add(mesh);
 }
 const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight||1;eye.aspect=w/h;eye.updateProjectionMatrix();renderer.setSize(w,h,false);};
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
  Math.abs(x)<2.36&&z> -2.52&&z<3.41&&!(s.station_space&&x>.82&&Math.abs(z)<2.32):
  Math.abs(x)<7.2&&Math.abs(z)<11.1&&!(x< -4.7&&Math.abs(z)<4.85)&&!(s.station_space&&x>4.7&&Math.abs(z)<2.35);
 
 const step=new T.Vector3(),axis=new T.Vector3(0,1,0);
 renderer.setAnimationLoop(()=>{
  const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
  if(document.querySelector("dialog[open]")||document.hidden){keys.clear();return;}
  if(software&&painted&&!keys.size&&Math.abs(look-yaw)+Math.abs(tilt-pitch)<.0001)return;
  painted=true;
  look=T.MathUtils.damp(look,yaw,26,dt);tilt=T.MathUtils.damp(tilt,pitch,26,dt);
  eye.rotation.set(tilt,look,0,"YXZ");
  step.set(held("d","arrowright")-held("a","arrowleft"),0,held("s","arrowdown")-held("w","arrowup")).normalize().applyAxisAngle(axis,look).multiplyScalar(dt*4);
  const p=eye.position;
  if(free(p.x+step.x,p.z))p.x+=step.x;
  if(free(p.x,p.z+step.z))p.z+=step.z;
  const next=garage?
   (p.z< -1.32?"Storage":p.z>2.86&&Math.abs(p.x)<2?"Exit":p.x>.4&&Math.abs(p.z)<1.32?(s.station_space?"Workbench":"Install station"):""):
   p.x< -3&&Math.abs(p.z)<5?"Storage":p.x>3&&Math.abs(p.z)<2.7?(s.station_space?"Workbench":"Install station"):Math.abs(p.z)>9&&Math.abs(p.x)<3?"Exit":"";
  if(next!==label){label=next;near(next);}
  air.position.y=Math.sin(now*.00032)*.18;air.position.x=Math.cos(now*.00024)*.23;
  renderer.render(scene,eye);
 });
 return ()=>{
  Object.assign(pose,{x:eye.position.x,z:eye.position.z,yaw,pitch});
  document.removeEventListener("mousemove",mouse);document.removeEventListener("pointerlockchange",clear);
  if(document.pointerLockElement===canvas)document.exitPointerLock();
  renderer.setAnimationLoop(null);observer.disconnect();canvas.onpointerleave=canvas.onpointerdown=canvas.onpointermove=null;
  window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear);
  scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose();}});
  dust.dispose();air.material.dispose();halo.dispose();
  scene.traverse(o=>{if(o instanceof T.Sprite)o.material.dispose();if(o instanceof T.Light)o.dispose();});
  renderer.dispose();
 };
}

function lampHalo(){
 const canvas=document.createElement("canvas");canvas.width=canvas.height=128;
 const c=canvas.getContext("2d")!,g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,"#fff");g.addColorStop(.24,"#ffffff55");g.addColorStop(1,"#ffffff00");
 c.fillStyle=g;c.fillRect(0,0,128,128);
 return new T.CanvasTexture(canvas);
}
function timber(){
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=256;
 const c=canvas.getContext("2d")!;
 c.fillStyle="#754729";c.fillRect(0,0,512,256);
 for(let i=0;i<1500;i++){
  const y=Math.random()*256;
  c.strokeStyle=i%3?"#210e061d":"#feb46725";
  c.beginPath();c.moveTo(0,y);
  c.bezierCurveTo(120,y+Math.sin(y*.2)*7,350,y-8,512,y);c.stroke();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.018,roughness:.79});
}
