import * as T from "three";
import type {Store} from "@/lib/inventory";

export function startRoom(canvas:HTMLCanvasElement,s:Store,keys:Set<string>,near:(name:string)=>void){
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 const mobile=matchMedia("(pointer:coarse)").matches;
 renderer.setPixelRatio(Math.min(mobile?1.4:2,window.devicePixelRatio));
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.18;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(68,1,.05,60);
 scene.background=new T.Color(0x151c20);
 scene.fog=new T.FogExp2(0x273136,.033);
 eye.position.set(0,1.67,7);
 const cube=new T.BoxGeometry(),loader=new T.TextureLoader();
 function texture(file:string,x:number,y:number){
  const t=loader.load("/art/scavenging/materials/"+file+".webp");
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;
 }
 const brick=new T.MeshStandardMaterial({map:texture("warehouse-brick",5,2),color:0xb69b87});
 const floor=new T.MeshStandardMaterial({map:texture("dockside-asphalt",5,7),roughness:.65});
 brick.bumpMap=brick.map;brick.bumpScale=.075;
 floor.bumpMap=floor.map;floor.bumpScale=.026;floor.roughnessMap=floor.map;floor.roughness=.92;
 const iron=new T.MeshStandardMaterial({color:0x434345,roughness:.48,metalness:.48});
 const wood=timber(),brass=0xb48249;
 const harbor=texture("blackwater-harbor-panorama",1,1);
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
 const glow=new T.MeshBasicMaterial({color:0xffe6a1});
 box(0,-.1,0,16,.2,24,floor);box(0,8,0,16,.2,24,iron);
 for(const side of [-1,1]){
  box(0,4,12*side,16,8,.2,brick);box(8*side,4,0,.2,8,24,brick);
  box(2*side,.006,0,.07,.01,23,brass);
  for(let z=-10;z<=10;z+=4){
   box(side*7.7,4,z,.34,8,.32,iron);
   box(side*5.7,6.65,z,5,.24,.24,wood,-side*.44);
   if(z===10)continue;
   const view=new T.Mesh(new T.PlaneGeometry(3.35,3.8),new T.MeshBasicMaterial({map:harbor,color:0xa1bdd7,toneMapped:false}));
   const uv=view.geometry.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setX(i,((side>0?z+10:6-z)/4+uv.getX(i))/5);
   view.position.set(side*7.83,4.1,z+2);view.rotation.y=-side*Math.PI/2;scene.add(view);
   for(let j=0;j<=4;j++){
    box(side*7.75,4.1,z+.32+j*.84,.12,3.95,.07,iron);
    box(side*7.75,2.2+j*.95,z+2,.12,.08,3.5,iron);
   }
   box(side*7.7,2.12,z+2,.48,.15,3.7,wood);
  }
 }
 scene.add(new T.HemisphereLight(0xb4cce1,0x645043,.85));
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
  lamp.position.set(z%8===-2||z%8===6?-3:3,4,z);scene.add(lamp);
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
 if(s.station_space){
  box(5.9,1,0,1.65,.18,4,wood);
  for(const x of [5.3,6.5])for(const z of [-1.7,1.7])box(x,.5,z,.17,1,.17,iron);
  box(6.6,1.62,0,.12,1.3,4,wood);
  for(let i=0;i<8;i++)box(6.48,1.6,i*.44-1.6,.12,.3+i%3*.15,.1,brass);
  box(5.8,1.26,1,.9,.36,.78,iron);
  box(6.3,2.2,0,.4,.06,2,glow);
 }
 for(const [m,matrices] of batches){
  const mesh=new T.InstancedMesh(cube,typeof m==="number"?new T.MeshStandardMaterial({color:m}):m,matrices.length);
  mesh.receiveShadow=true;mesh.castShadow=m!==glow&&m!==floor;
  matrices.forEach((v,i)=>mesh.setMatrixAt(i,v));scene.add(mesh);
 }
 const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight||1;eye.aspect=w/h;eye.updateProjectionMatrix();renderer.setSize(w,h,false);};
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 let edge=0,look=0,tilt=0,yaw=0,pitch=0,x=0,y=0,last=performance.now(),label="";
 canvas.onpointerdown=e=>{if(e.pointerType==="mouse")return;canvas.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY;};
 canvas.onpointermove=e=>{
  if(e.pointerType==="mouse"){
   const width=canvas.clientWidth,height=canvas.clientHeight;
   const band=Math.min(64,width*.07);
   edge=e.offsetY>height*.2&&e.offsetY<height*.8?
    Math.max(0,1-(width-e.offsetX)/band)-Math.max(0,1-e.offsetX/band):0;
   if(e.altKey){edge=0;return;}
   yaw-=T.MathUtils.clamp(e.movementX,-100,100)*.004;
   pitch=T.MathUtils.clamp(pitch-T.MathUtils.clamp(e.movementY,-80,80)*.003,-1,1);
   return;
  }
  if(!canvas.hasPointerCapture(e.pointerId))return;
  yaw-=(e.clientX-x)*.005;pitch=T.MathUtils.clamp(pitch-(e.clientY-y)*.004,-1,1);
  x=e.clientX;y=e.clientY;
 };
 const down=(e:KeyboardEvent)=>{if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^(w|a|s|d|ArrowLeft|ArrowRight|ArrowUp|ArrowDown)$/i.test(e.key)){e.preventDefault();keys.add(e.key.toLowerCase());}};
 const up=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());
 const clear=()=>{edge=0;keys.clear();};
 canvas.onpointerleave=()=>{edge=0;};
 window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",clear);
 const held=(a:string,b:string)=>Number(keys.has(a)||keys.has(b));
 const free=(x:number,z:number)=>Math.abs(x)<7.2&&Math.abs(z)<11.1&&!(x< -4.7&&Math.abs(z)<4.85)&&!(s.station_space&&x>4.7&&Math.abs(z)<2.35);
 const step=new T.Vector3(),axis=new T.Vector3(0,1,0);
 renderer.setAnimationLoop(()=>{
  const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
  yaw-=edge*dt*1.9;
  look=T.MathUtils.damp(look,yaw,26,dt);tilt=T.MathUtils.damp(tilt,pitch,26,dt);
  eye.rotation.set(tilt,look,0,"YXZ");
  step.set(held("d","arrowright")-held("a","arrowleft"),0,held("s","arrowdown")-held("w","arrowup")).normalize().applyAxisAngle(axis,look).multiplyScalar(dt*4);
  const p=eye.position;
  if(free(p.x+step.x,p.z))p.x+=step.x;
  if(free(p.x,p.z+step.z))p.z+=step.z;
  const next=p.x< -3&&Math.abs(p.z)<5?"Storage":s.station_space&&p.x>3&&Math.abs(p.z)<2.7?"Workbench":Math.abs(p.z)>9&&Math.abs(p.x)<3?"Exit":"";
  if(next!==label){label=next;near(next);}
  air.position.y=Math.sin(now*.00032)*.18;air.position.x=Math.cos(now*.00024)*.23;
  renderer.render(scene,eye);
 });
 return ()=>{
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
