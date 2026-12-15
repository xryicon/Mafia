import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type BoardPose={x:number;y:number;rx:number;ry:number;done:boolean;marks:{id:string;x:number;y:number}[]};
export type Report={score:number;accuracy_percent?:number|null;hits:number;shots:number};
function receiver(mesh:T.Mesh,lane:number){
 const panel=document.createElement("canvas");
 panel.width=1280;panel.height=960;
 const ctx=panel.getContext("2d")!,map=new T.CanvasTexture(panel);
 ctx.scale(2,2);map.anisotropy=8;map.flipY=false;map.colorSpace=T.SRGBColorSpace;
 mesh.material=new T.MeshPhysicalMaterial({color:0x101010,emissiveMap:map,emissive:0xffffff,specularIntensity:.1,clearcoat:.06,roughness:.49,clearcoatRoughness:.42,toneMapped:false});
 let previous="";
 return (score:Report|null)=>{
  const key=JSON.stringify(score);
  if(previous===key)return;
  previous=key;
  const g=ctx.createRadialGradient(320,235,5,320,235,410);
  g.addColorStop(0,"#403328");g.addColorStop(1,"#0a0a09");
  ctx.fillStyle=g;ctx.fillRect(0,0,640,480);
  ctx.fillStyle="#ffda91";ctx.shadowColor="#ff9926";ctx.shadowBlur=9;
  ctx.font="bold 49px monospace";ctx.textAlign="center";ctx.fillText("LANE 0"+lane,320,70);
  ctx.font="bold 37px monospace";
  ctx.fillText(score?"SESSION RESULTS":"BLACKWATER",320,132);
  ctx.fillRect(42,158,556,3);
  const rows=score?[["SCORE",score.score.toLocaleString("en-US")],["ACCURACY",score.accuracy_percent==null?"—":Number(score.accuracy_percent.toFixed(1))+"%"],["HITS",score.hits+"/"+score.shots]]:[];
  ctx.font="bold 44px monospace";
  if(!rows.length)ctx.fillText("STAND BY",320,303);
  rows.forEach(([label,value],i)=>{
   ctx.textAlign="left";ctx.fillText(label,44,241+i*89);
   ctx.textAlign="right";ctx.fillText(value,596,241+i*89,275);
  });
  ctx.shadowBlur=0;ctx.fillStyle="#0002";
  for(let i=0;i<480;i+=5)ctx.fillRect(0,i,640,2);
  ctx.shadowBlur=0;map.needsUpdate=true;
 };
}

function promenade(canvas:HTMLCanvasElement,signal:AbortSignal){
 const lane=canvas.parentElement!,keys=new Set<string>();
 const options={signal};
 let x=1.65,z=5.24,yaw=.27,pitch=.02,playing=false,change=0;
 let stride=0;
 let drag:{x:number;y:number}|null=null;
 lane.addEventListener("gallery-step",event=>{
  const {code,down}=(event as CustomEvent<{code:string;down:boolean}>).detail;
  if(down&&!playing)keys.add(code);else keys.delete(code);
 },options);
 const clear=()=>{keys.clear();drag=null;};
 lane.addEventListener("blur",clear,options);
 window.addEventListener("blur",clear,options);
 lane.addEventListener("keydown",e=>{
  if(playing||!["KeyW","KeyS","KeyA","KeyD","KeyQ","KeyE"].includes(e.code))return;
  e.preventDefault();keys.add(e.code);
 },options);
 lane.addEventListener("keyup",e=>keys.delete(e.code),options);
 lane.addEventListener("pointerdown",e=>{
  if(playing||!e.isPrimary||e.button!==0)return;
  lane.focus({preventScroll:true});lane.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};
 },options);
 lane.addEventListener("pointermove",e=>{
  if(!drag||playing||!e.isPrimary)return;
  yaw=T.MathUtils.clamp(yaw+(e.clientX-drag.x)*.004,-1.62,1.62);
  pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.y)*.004,-.55,.65);
  drag={x:e.clientX,y:e.clientY};
 },options);
 lane.addEventListener("lostpointercapture",()=>{drag=null;},options);
 return (p:Pose,dt:number,camera:T.PerspectiveCamera)=>{
  if(p.active!==playing){
   clear();playing=p.active;
   if(!playing){x=1.65;z=5.24;yaw=.27;pitch=.02;}
  }
  if(!playing&&change!==p.view.id){
   change=p.view.id;
   const dest=p.view.lane;

   const tv=dest===-1;

   x=tv?2.26:dest===-2?1.65:0;
   z=tv?3.82:dest===-2?5.24:2.08;
   yaw=dest===-2?.27:0;pitch=tv?.51:dest===-2?.02:.04;
   clear();
  }
  if(!playing){
   const axis=(a:string,b:string)=>Number(keys.has("Key"+a))-Number(keys.has("Key"+b));
   yaw=T.MathUtils.clamp(yaw+axis("Q","E")*dt*1.6,-1.62,1.62);
   const f=axis("W","S"),r=axis("D","A"),step=dt*2.7/Math.max(1,Math.hypot(f,r));
   const oldX=x,oldZ=z;
   const nextZ=T.MathUtils.clamp(z-step*(f*Math.cos(yaw)+r*Math.sin(yaw)),1.98,5.32);
   const nextX=T.MathUtils.clamp(x+step*(r*Math.cos(yaw)-f*Math.sin(yaw)),-5.15,5.15);
   if(nextZ>=3.19){x=nextX;z=nextZ;}
   else if(z<3.19){x=T.MathUtils.clamp(nextX,-2.14,1.66);z=nextZ;}
   else if(nextX>-2.14&&nextX<1.66){x=nextX;z=nextZ;}
   else x=nextX;
   stride+=Math.hypot(x-oldX,z-oldZ);
   if(stride>=1.14){
    stride%=1.14;
    lane.dispatchEvent(new Event("wood-step",{bubbles:true}));
   }
   camera.position.set(x,1.74,z);camera.rotation.set(pitch,yaw,0,"YXZ");
  }else{
   camera.position.set(0,1.79,1.87);camera.rotation.set(.04,0,0,"YXZ");
  }
  return {hash:[x,z,yaw,pitch,playing,change].join("/")};
 };
}

// The same recorded mark always produces the same split edge and loose fibres.
function paperTear(ctx:CanvasRenderingContext2D,id:string,x:number,y:number){
 let seed=2166136261;
 for(const ch of String(id))seed=Math.imul(seed^ch.charCodeAt(0),16777619);
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 ctx.save();ctx.translate(x,y);ctx.rotate(random()*Math.PI*2);
 ctx.scale(.9+random()*.2,.86+random()*.16);
 const shade=ctx.createRadialGradient(0,0,9,0,0,27);
 shade.addColorStop(0,"#090601db");shade.addColorStop(1,"#190e0000");
 ctx.fillStyle=shade;ctx.fillRect(-28,-28,56,56);
 const edge=Array.from({length:48},()=>10+random()*3);
 function ring(offset:number,tatter:number,fill:string){
  ctx.beginPath();
  edge.forEach((r,i)=>{
   const a=i*Math.PI/24,d=r+offset+random()**3*tatter;
   ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);
  });
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
 }
 ring(5,7,"#68533b");ring(4,6,"#d4b88e");
 for(let i=0;i<32;i++){
  const a=random()*Math.PI*2;
  ctx.save();ctx.rotate(a);
  ctx.strokeStyle=i%3?"#ffedcb":"#5f4830";
  ctx.lineWidth=.55+random()*1.25;
  ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(15+random()*10,random()*4-2);ctx.stroke();ctx.restore();
 }
 ring(2,2,"#f8e6bf");ring(1,1,"#372817");
 ctx.globalCompositeOperation="destination-out";ring(0,.6,"black");
 ctx.restore();
}
function makeBoard(kit:T.Object3D){
 const group=kit.clone();group.visible=true;
 const paper=document.createElement("canvas");
 paper.width=768;paper.height=1024;
 const ctx=paper.getContext("2d")!;
 ctx.scale(2,2);
 const map=new T.CanvasTexture(paper);
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;
 const face=new T.MeshStandardMaterial({map,roughness:.89,emissiveMap:map,emissive:0x989898});
 const sheet=group.getObjectByName("TargetKit_Card") as T.Mesh;
 face.alphaTest=.45;
 sheet.material=face;
 const backing=group.getObjectByName("TargetKit_Walnut") as T.Mesh;
 const recess=new T.MeshStandardMaterial({color:0x090604,roughness:1});
 backing.material=recess;
 group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=true;});
 let signature="";
 function update(p:BoardPose,lane:number,bull:number){
  const next=[p.done,bull,p.rx,p.ry,...p.marks.map(m=>m.id)].join(",");
  if(next===signature)return;
  signature=next;
  ctx.save();
  const g=ctx.createLinearGradient(0,0,340,512);
  g.addColorStop(0,"#bca77d");g.addColorStop(.5,"#f1deb2");g.addColorStop(1,"#998160");
  ctx.fillStyle=g;ctx.fillRect(0,0,384,512);
  ctx.strokeStyle="#594735";ctx.lineWidth=2;ctx.strokeRect(10,10,364,492);
  ctx.font="bold 17px Georgia";ctx.textAlign="center";ctx.fillStyle="#332415";
  ctx.fillText("B L A C K W A T E R    /    0"+(lane+1),192,53);
  ctx.fillText(p.done?"S C O R E D":"T R A I N I N G   H A L L",192,479);
  ctx.translate(192,512*1.65/3.1);ctx.scale(384/2.7,512/3.1);
  ctx.lineWidth=.014;
  for(const r of [1.12,1,.85,.7,.55,.4,bull]){
   ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
   if(r===1.12||r===bull){ctx.fillStyle=r===bull?"#b23721":p.done?"#424a3c":"#202324";ctx.fill();}
   ctx.strokeStyle="#dec399";ctx.stroke();
  }
  ctx.restore();
  // Debossed edge and twin brass fasteners on the paper carrier.
  ctx.lineWidth=1;ctx.strokeStyle="#fff1ba99";ctx.strokeRect(12,12,360,488);
  for(const x of [24,360]){
   const pin=ctx.createRadialGradient(x-2,21,0,x,24,7);
   pin.addColorStop(0,"#fff4c0");pin.addColorStop(.52,"#ae8443");pin.addColorStop(1,"#241507");
   ctx.fillStyle=pin;ctx.beginPath();ctx.arc(x,24,6,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#321e13";ctx.fillRect(x-4,23,8,1.5);
  }
  let seed=23;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  ctx.fillStyle="#30190122";
  for(let i=0;i<13000;i++)ctx.fillRect(rand()*384,rand()*512,1.3,1.3);
  for(const mark of p.marks){
   const x=192+384*mark.x/(27*p.rx),y=512*(1.65+mark.y/(6*p.ry))/3.1;
   paperTear(ctx,mark.id,x,y);
  }
  map.needsUpdate=true;
 }
 return {group,update,dispose(){map.dispose();face.dispose();recess.dispose();}};
}

export type Pose = {view:{id:number;lane:number};report:Report|null;boards:BoardPose[];bull:number;active:boolean;x:number;y:number;long:boolean;reload:number;shotAge:number};

export async function mountRange(canvas:HTMLCanvasElement, pose:()=>Pose, signal:AbortSignal){
 // Prefer acceleration but give slower devices a smaller render budget.
 const preferred=canvas.getContext("webgl2",{alpha:true,antialias:true,failIfMajorPerformanceCaveat:true});
 const context=preferred??canvas.getContext("webgl2",{alpha:true,antialias:false});
 if(!context)throw new Error("WebGL 2 unavailable");
 const info=context.getExtension("WEBGL_debug_renderer_info");
 const lite=!preferred||!!(info&&/swiftshader|llvmpipe|software rasterizer/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL)));
 canvas.dataset.quality=lite?"lite":"full";
 const loader=new GLTFLoader();
 const [{scene:model,animations},{scene:hall},{scene:gallery}]=await Promise.all([
  loader.loadAsync("/art/range-props.glb"),loader.loadAsync("/art/range-interior.glb"),loader.loadAsync("/art/range-gallery.glb")
 ]);
 const release=()=>[gallery,hall,model].forEach(root=>root.traverse(node=>{
  if(node instanceof T.Mesh){
   node.geometry.dispose();
   for(const m of [node.material].flat()){
    for(const texture of Object.values(m))if(texture instanceof T.Texture)texture.dispose();
    m.dispose();
   }
   if(node instanceof T.SkinnedMesh)node.skeleton.dispose();
  }
 }));
 if(signal.aborted){release();return;}
 const mixer=new T.AnimationMixer(model);
 const duration=Math.max(0,...animations.map(clip=>clip.duration));
 for(const clip of animations){
  const action=mixer.clipAction(clip);
  action.setLoop(T.LoopOnce,1);
  action.clampWhenFinished=true;
  action.play();
 }
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:"low-power"});
 // Reuse scans already loaded with the room on small foreground details.
 const finishes=new Map<string,T.MeshStandardMaterial>();
 hall.traverse(o=>{
  if(o instanceof T.Mesh&&o.material instanceof T.MeshStandardMaterial)finishes.set(o.material.name,o.material);
 });
 const treated=new Set<T.MeshStandardMaterial>();
 const pixels=new Uint8Array(256*256*4);
 let seed=127;
 for(let i=0;i<pixels.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const n=seed>>>24;
  pixels.set([110+n*.55,155+n*.39,255,255],i);
 }
 const grain=new T.DataTexture(pixels,256,256);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;
 grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;
 grain.needsUpdate=true;
 model.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return;
  const m=o.material;
  if(treated.has(m))return;
  treated.add(m);
  const surface=m.name==="Black walnut"?finishes.get("Oak"):
   ["Gunmetal","Oxide","Worn nickel"].includes(m.name)?finishes.get("Steel"):undefined;
  if(surface){
   m.map=surface.map;m.normalMap=surface.normalMap;m.normalScale.setScalar(.32);
   m.color.multiplyScalar(2.4);
   m.roughness=.38;
   return;
  }
  if(m.name==="Weathered steel")m.color.setRGB(.74,.79,.84);

  if(m.name==="Leather")m.color.setRGB(.062,.085,.116);
  if(m.normalMap){
   m.normalScale.multiplyScalar(m.name==="Leather" ? .84 : .86);
   m.roughness=m.name==="Leather" ? .85 : .49;
   return;
  }
  m.map=grain;m.bumpMap=grain;m.roughnessMap=grain;
  m.bumpScale=m.metalness>.5 ? .0018 : .005;
  if(m.metalness>.5)m.roughness=.39;
 });
 // Preserve the scanned surfaces while giving the foreground a softer leather finish.
 const skins=new Map<T.MeshStandardMaterial,T.MeshPhysicalMaterial>();
 model.traverse(o=>{
  if(!(o instanceof T.Mesh)||o.material.name!=="Leather")return;
  const source=o.material as T.MeshStandardMaterial;
  let skin=skins.get(source);
  if(!skin){
   skin=new T.MeshPhysicalMaterial({
    name:source.name,map:source.map,color:source.color,normalMap:source.normalMap,
    normalScale:source.normalScale,roughness:source.roughness,roughnessMap:source.roughnessMap,
    vertexColors:source.vertexColors,clearcoat:.22,clearcoatRoughness:.44,sheen:.17,
    sheenColor:0x98603c,sheenRoughness:.68
   });
   skins.set(source,skin);
   source.dispose();
  }
  o.material=skin;
 });
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,12);
 const room=new T.Scene();
 room.background=new T.Color(0x151d21);
 room.fog=new T.FogExp2(0x30363b,.034);
 room.add(hall,new T.HemisphereLight(0xcce0ff,0x8292ae,.34));
 // World-space light falloff and contact shading for the fixed architecture.
 const surfaces=new Set<T.MeshStandardMaterial>();
 hall.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return;
  const m=o.material;
  if(surfaces.has(m))return;
  surfaces.add(m);
  if(m.name==="Slab"){m.roughness=.29;m.metalness=.29;m.normalScale.setScalar(.37);}
  if(m.name==="Oak")m.color.setRGB(.42,.31,.22);
  if(m.name==="Brick")m.color.setRGB(.55,.53,.51);
  if(m.name==="Steel")m.color.setRGB(.52,.56,.58);
  if(m.name==="Moonlight")m.emissiveIntensity=.68;
  if(m.name==="Filament"||m.name==="Moonlight")return;
  m.onBeforeCompile=shader=>{
   shader.vertexShader="varying vec3 roomPoint;\n"+shader.vertexShader.replace("#include <project_vertex>",
    "#include <project_vertex>\nroomPoint=(modelMatrix*vec4(transformed,1.)).xyz;");
   shader.fragmentShader="varying vec3 roomPoint;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
    vec3 loc=roomPoint;
    float wall=5.72-abs(loc.x);
    float bay=abs(mod(loc.z+1.5,3.)-1.5);
    float beam=smoothstep(.02,.85,bay);
    float corners=smoothstep(-.02,.58,wall)*smoothstep(.0,.54,loc.y);
    float post=mix(1.,.24+.76*beam,smoothstep(4.4,5.75,abs(loc.x)));
    float overhead=smoothstep(5.1,5.95,loc.y);
    float distanceToLamp=length(vec2(mod(loc.x+2.,4.)-2.,bay));
    float pool=exp(-distanceToLamp*distanceToLamp*.93);
    float floorLight=mix(.26+pool*1.54,1.,smoothstep(.02,.14,loc.y));
    float shade=post*floorLight*(.59+.41*corners)*(1.-.75*overhead);
    outgoingLight*=shade;
    #include <opaque_fragment>`);
  };
 });
 hall.getObjectByName("Partitions")!.visible=false;
 const kit=gallery.getObjectByName("TargetKit")!;
 kit.visible=false;
 const materials=new Set<T.MeshStandardMaterial>();
 gallery.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return;
  const m=o.material;
  if(materials.has(m))return;
  materials.add(m);
  if(m.name==="Walnut"||m.name==="Parquet"){
   const boards=m.name==="Walnut";
   m.color.setRGB(1.05,boards ? .76 : .92,boards ? .56 : .78);
   m.roughness=boards ? .68 : .54;
   m.normalScale.setScalar(boards?1.35:1.55);
   if(m.map)m.map.anisotropy=8;
  }
  if(m.name==="Walnut"||m.name==="Parquet"){
   m.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 plank;\n"+shader.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nplank=(modelMatrix*vec4(transformed,1.)).xyz;");
    shader.fragmentShader="varying vec3 plank;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
     float panel=abs(abs(plank.x)-2.4);
     float wallAO=smoothstep(.03,.46,plank.y);
     float seam=smoothstep(.08,.38,abs(plank.z-1.42));
     float shade=mix(.18,1.,smoothstep(.0,.52,length(vec2(panel,max(0.,plank.z-2.37)))));
     float contact=mix(shade*mix(.09,1.,seam),mix(.21,1.,wallAO),step(.07,plank.y));
     float spill=smoothstep(2.15,3.85,plank.z);
     float streak=pow(max(0.,sin((plank.z-.33*plank.x)*3.3)),2.);
     vec3 skylight=vec3(.039,.062,.083)*spill*(.27+streak)*max(0.,1.-plank.y);
     outgoingLight=(outgoingLight+skylight)*contact;
     #include <opaque_fragment>`);
   };
  }
  if(m.name==="Riveted"||m.name==="Patina"){
   const steel=finishes.get("Steel")!;
   m.map=steel.map;m.normalMap=steel.normalMap;m.normalScale.setScalar(.52);
   m.color.multiplyScalar(m.name==="Patina"?7.2:3.3);
  }
  if(["Dusk","Harbor","Wharf","Lit"].includes(m.name)){
   m.emissive.copy(m.color);m.emissiveIntensity=m.name==="Lit"?2.9:.67;
  }
  if(m.name==="Amber"){m.emissive.set(0xffce81);m.emissiveIntensity=4;}
 });
 const screen=receiver(gallery.getObjectByName("Display01_Glass") as T.Mesh,1);
 room.add(gallery);
 const dockLight=new T.PointLight(0xb7e1ff,13,8);
 dockLight.position.set(-4.9,2.45,4.35);room.add(dockLight);
 for(const x of [-3.84,3.84]){
  const fixture=new T.PointLight(0xffd29c,8,4.9);
  fixture.position.set(x,4.42,4.35);
  room.add(fixture);
 }
 const fill=new T.HemisphereLight(0xffdfbb,0x956b45,.6);
 room.add(fill);
 const walk=promenade(canvas,signal);
 for(const x of [0]){
  const lamp=new T.PointLight(0xffce8a,6.8,4.7);
  lamp.position.set(x-1.78,2.52,3.12);room.add(lamp);
  const bounce=new T.PointLight(0xffd7aa,4.6,4.1);
  bounce.position.set(x+1.92,1.9,3.85);room.add(bounce);
 }
 const hallCamera=new T.PerspectiveCamera(49,1.65,.08,45);
 hallCamera.position.set(0,2.18,3);
 renderer.autoClear=false;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 const bulb=new T.PointLight(0xffbc75,0,9);
 bulb.position.set(.4,1.9,2);
 room.add(bulb);
 const glow=document.createElement("canvas");
 glow.width=glow.height=128;
 const paint=glow.getContext("2d")!;
 const gradient=paint.createRadialGradient(64,64,0,64,64,64);
 gradient.addColorStop(0,"#ffedbc");gradient.addColorStop(.16,"#ffb65461");gradient.addColorStop(1,"#e7782400");
 paint.fillStyle=gradient;paint.fillRect(0,0,128,128);
 const halo=new T.SpriteMaterial({map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,depthWrite:false,opacity:.72});
 for(let row=3;row<=15;row+=3){
  for(const column of [-4,0,4]){
   const sprite=new T.Sprite(halo);
   sprite.position.set(column,4.23,-row);sprite.scale.set(2.4,1.37,1);room.add(sprite);
  }
  const lamp=new T.PointLight(0xffbd78,23,8.5,1.8);
  lamp.position.set(0,4.12,-row);room.add(lamp);
 }
 for(const side of [-1,1]){
  const moon=new T.PointLight(0x96ccf4,24,9);
  moon.position.set(side*4.85,3.8,-6.8);room.add(moon);
 }
 const sign=new T.PointLight(0xffb565,27,5);
 sign.position.set(0,4.5,-16.1);room.add(sign);
 // Reflections are captured from the actual interior once, before the targets move.
 const probe=new T.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const capture=new T.CubeCamera(.1,45,probe);
 capture.position.set(0,2,1);
 capture.update(renderer,room);
 scene.environment=probe.texture;
 scene.environmentIntensity=1.5;
 room.environment=probe.texture;
 room.environmentIntensity=.43;
 for(const x of [-1.78]){
  const spill=new T.Sprite(halo);
  spill.position.set(x,2.68,3.045);spill.scale.set(1.3,1.05,1);room.add(spill);
  const lamp=new T.SpotLight(0xffcb89,7,5,.88,.86,1.8);
  lamp.position.set(x,2.62,3);lamp.target.position.set(x+.26,0,2.7);room.add(lamp,lamp.target);
 }
 const skylight=new T.SpotLight(0xffdfac,25,22,.95,.56,1.8);
 skylight.position.set(-2.2,4.7,.76);
 skylight.target.position.set(.5,.2,-6.8);
 skylight.castShadow=true;
 skylight.shadow.mapSize.set(1024,1024);
 skylight.shadow.normalBias=.018;
 skylight.shadow.bias=-.0002;
 room.add(skylight,skylight.target);
 hall.traverse(o=>{if(o instanceof T.Mesh)o.receiveShadow=true;});
 renderer.shadowMap.enabled=!lite;
 renderer.shadowMap.type=T.PCFShadowMap;
 const hazeGeometry=new T.CylinderGeometry(.28,1.68,4.1,28,1,true);
 const hazeMaterial=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   varying float opacity;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    float edge=max(0.,dot(normalMatrix*normal,normalize(-p.xyz)));
    opacity=pow(uv.y,2.4)*edge;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){gl_FragColor=vec4(.98,.65,.31,opacity*.095);}
  `
 });
 for(let row=3;row<=15;row+=3)for(const x of [-4,0,4]){
  const shaft=new T.Mesh(hazeGeometry,hazeMaterial);
  shaft.position.set(x,2.26,-row);room.add(shaft);
 }
 const carriers=new T.Group();
 room.add(carriers);
 const boards:ReturnType<typeof makeBoard>[]=[];
 camera.position.set(0,.66,2.65);
 camera.lookAt(0,.18,0);
 const long=model.getObjectByName("LongProp")!,short=model.getObjectByName("ShortProp")!;
 const hand=model.getObjectByName("LeftGlove")!,spare=model.getObjectByName("Spare")!;
 const key=new T.DirectionalLight(0xffce97,5.1),rim=new T.DirectionalLight(0xbde1ff,5.4);
 key.position.set(-2,4,2);rim.position.set(1,3,-2);
 model.scale.setScalar(.73);
 scene.add(model,key,rim,new T.HemisphereLight(0xffe6ce,0x684d40,.7));
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 let visible=false,frame=0,last=-100,previous="";
 let gazeX=50,gazeY=50;
 const draw=(time:number)=>{
  if(!visible||document.hidden)return;
  frame=requestAnimationFrame(draw);
  if(time-last<1000/(lite?24:60)-1)return;
  const dt=Math.min(.06,(time-last)/1000);
  const ease=reduced.matches?1:1-Math.exp(-(time-last)/43);
  last=time;
  const p=pose(),r=reduced.matches?0:p.reload;
  const kick=reduced.matches?0:Math.max(0,1-p.shotAge/180)**2;
  gazeX+=ease*(p.x-gazeX);gazeY+=ease*(p.y-gazeY);
  const location=walk(p,dt,hallCamera);
  const hash=[location.hash,JSON.stringify(p.report),gazeX.toFixed(2),gazeY.toFixed(2),p.long,r,kick,p.active,p.bull,...p.boards.map(b=>[b.x,b.y,b.rx,b.ry,b.done,b.marks.at(-1)?.id])].join("/");
  if(hash===previous)return;
  previous=hash;
  long.visible=p.long;short.visible=!p.long;
  const ramp=(a:number,b:number)=>T.MathUtils.smoothstep(r,a,b);
  const tilt=ramp(0,.29)*(1-ramp(.7,1));
  const reach=ramp(.09,.39)*(1-ramp(.53,.79));
  const arc=Math.sin(Math.PI*reach);
  const x=(gazeX-50)/100,y=(50-gazeY)/100;
  model.position.set(.49+x*.44-.33*tilt,-.40+y*.33+.31*tilt,.17*kick-.19*tilt);
  model.rotation.set(.08+y*.42+.16*kick+.23*tilt,.29-x*.64,-.11+.99*tilt);
  hand.position.set( .045+.07*reach-.09*arc,-.53*reach,p.long?-.92*(1-tilt):.045);
  spare.visible=reach>.032;
  spare.position.set(-.038*reach-.09*arc,-.53*reach+.58,.03);
  mixer.setTime(r*duration);
  renderer.clear();
  hallCamera.fov=p.active?46:Math.max(64,T.MathUtils.radToDeg(2*Math.atan(.97/hallCamera.aspect)));
  hallCamera.updateProjectionMatrix();hallCamera.updateMatrixWorld();
  screen(p.report);
  gallery.getObjectByName("GalleryRails")!.visible=!p.active;
  bulb.intensity=kick*22;
  carriers.children.forEach(o=>{o.visible=false;});
  p.boards.forEach((b,i)=>{
   if(!b)return;
   if(!boards[i]){
    boards[i]=makeBoard(kit);
    carriers.add(boards[i].group);
   }
   const carrier=boards[i];
   carrier.update(p.active?b:{...b,marks:[],done:false},i,p.bull);
   const target=carrier.group;
   target.visible=true;
   if(!p.active){
    target.position.set((b.x-50)*.069,2.05+(45-b.y)*.038,-14.4-i*.42);
    const perspective=(16.27+i*.42)/((7.97+i*.42)*2.25);
    target.scale.set(.32,.36,.38).multiplyScalar(perspective);target.rotation.set(0,0,0);
    return;
   }
   // Map the authoritative percent coordinates into a plane facing the camera.
   // Compress depth near the side walls without changing projected size or scoring.
   const slope=Math.tan(hallCamera.fov*Math.PI/360);
   const side=Math.abs(b.x/100-.5)+1.35*b.rx/100;
   const depth=Math.min(16.9,5.25/(2*slope*hallCamera.aspect*side),
    1.65/(2*slope*Math.max(.01,b.y/100-.46+1.45*b.ry/100)),
    2.92/(2*slope*Math.max(.01,.54-b.y/100+1.65*b.ry/100)),
    (T.MathUtils.clamp(21/(b.rx*2.25),6.8,8.5)+i*.07)*2.25);
   const height=2*depth*Math.tan(hallCamera.fov*Math.PI/360);
   const width=height*hallCamera.aspect;
   target.scale.set(width*b.rx/100,height*b.ry/100,.55);
   target.position.set(width*(b.x/100-.5),height*(.5-b.y/100),-depth);
   hallCamera.localToWorld(target.position);
   target.quaternion.copy(hallCamera.quaternion);
  });
  renderer.render(room,hallCamera);
  renderer.clearDepth();
  if(p.active)renderer.render(scene,camera);
  if(!canvas.dataset.ready){canvas.dataset.ready="true";canvas.parentElement?.setAttribute("data-gallery","true");canvas.dispatchEvent(new Event("gallery-ready"));}
 };
 const fallback=()=>{canvas.dataset.failure="lost";canvas.hidden=true;delete canvas.dataset.ready;canvas.parentElement?.removeAttribute("data-gallery");visible=false;observer.disconnect();cancelAnimationFrame(frame);};
 canvas.addEventListener("webglcontextlost",fallback,{signal});
 const sync=()=>{cancelAnimationFrame(frame);if(visible&&!document.hidden)frame=requestAnimationFrame(draw);};
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
 const size=new ResizeObserver(()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const scale=Math.min(devicePixelRatio,(lite?840:2160)/w,(lite?540:1350)/h);
  renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
  hallCamera.aspect=w/h;hallCamera.updateProjectionMatrix();camera.aspect=w/h;camera.updateProjectionMatrix();previous="";
 });
 size.observe(canvas);observer.observe(canvas);
 document.addEventListener("visibilitychange",sync);
 signal.addEventListener("abort",()=>{
  cancelAnimationFrame(frame);observer.disconnect();size.disconnect();
  document.removeEventListener("visibilitychange",sync);mixer.stopAllAction();mixer.uncacheRoot(model);boards.forEach(b=>b.dispose());probe.dispose();skylight.shadow.dispose();hazeGeometry.dispose();hazeMaterial.dispose();halo.map?.dispose();halo.dispose();grain.dispose();release();renderer.dispose();
 },{once:true});
}
