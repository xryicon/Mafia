import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type BoardPose={x:number;y:number;rx:number;ry:number;done:boolean;marks:{id:string;x:number;y:number}[]};
function makeBoard(){
 const group=new T.Group();
 const paper=document.createElement("canvas");
 paper.width=384;paper.height=512;
 const ctx=paper.getContext("2d")!;
 const map=new T.CanvasTexture(paper);
 map.colorSpace=T.SRGBColorSpace;
 const face=new T.MeshStandardMaterial({map,roughness:.89,emissiveMap:map,emissive:0x989898});
 const trim=new T.MeshStandardMaterial({color:0x554435,metalness:.48,roughness:.42});
 const board=new T.Mesh(new T.BoxGeometry(2.7,3.1,.09),trim);
 board.castShadow=true;board.position.set(0,.1,-.05);group.add(board);
 const sheet=new T.Mesh(new T.PlaneGeometry(2.7,3.1),face);
 sheet.position.y=.1;group.add(sheet);
 const hanger=new T.Mesh(new T.BoxGeometry(.044,24,.04),trim);
 hanger.position.set(0,13.65,-.04);group.add(hanger);
 const clip=new T.Mesh(new T.BoxGeometry(.62,.19,.16),trim);
 clip.position.y=1.61;group.add(clip);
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
  let seed=23;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  ctx.fillStyle="#30190122";
  for(let i=0;i<13000;i++)ctx.fillRect(rand()*384,rand()*512,1.3,1.3);
  for(const mark of p.marks){
   const x=192+384*mark.x/(27*p.rx),y=512*(1.65+mark.y/(6*p.ry))/3.1;
   ctx.beginPath();
   for(let j=0;j<20;j++){
    const a=j*Math.PI/10,r=(j%2?1:.56)*(22+rand()*12);
    ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));
   }
   ctx.fillStyle="#eed6a7";ctx.fill();ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.fillStyle="#110d08";ctx.fill();
  }
  map.needsUpdate=true;
 }
 return {group,update,dispose(){map.dispose();face.dispose();trim.dispose();for(const mesh of [board,sheet,hanger,clip])mesh.geometry.dispose();}};
}

export type Pose = {boards:BoardPose[];bull:number;active:boolean;x:number;y:number;long:boolean;reload:number;shotAge:number};

export async function mountRange(canvas:HTMLCanvasElement, pose:()=>Pose, signal:AbortSignal){
 // Software rendering can stall input for an entire timed round.
 const context=canvas.getContext("webgl2",{
  alpha:true,antialias:true,powerPreference:"low-power",failIfMajorPerformanceCaveat:true
 });
 if(!context)return;
 const info=context.getExtension("WEBGL_debug_renderer_info");
 if(info&&/swiftshader|llvmpipe|software rasterizer/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL)))return;
 const loader=new GLTFLoader();
 const [{scene:model,animations},{scene:hall}]=await Promise.all([
  loader.loadAsync("/art/range-props.glb"),loader.loadAsync("/art/range-interior.glb")
 ]);
 const release=()=>[hall,model].forEach(root=>root.traverse(node=>{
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
 room.fog=new T.FogExp2(0x30363b,.041);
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
 const skylight=new T.SpotLight(0xffdfac,25,22,.95,.56,1.8);
 skylight.position.set(-2.2,4.7,.76);
 skylight.target.position.set(.5,.2,-6.8);
 skylight.castShadow=true;
 skylight.shadow.mapSize.set(1024,1024);
 skylight.shadow.normalBias=.018;
 skylight.shadow.bias=-.0002;
 room.add(skylight,skylight.target);
 hall.traverse(o=>{if(o instanceof T.Mesh)o.receiveShadow=true;});
 renderer.shadowMap.enabled=true;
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
  if(time-last<1000/60-1)return;
  const ease=reduced.matches?1:1-Math.exp(-(time-last)/43);
  last=time;
  const p=pose(),r=reduced.matches?0:p.reload;
  const kick=reduced.matches?0:Math.max(0,1-p.shotAge/180)**2;
  gazeX+=ease*(p.x-gazeX);gazeY+=ease*(p.y-gazeY);
  const hash=[gazeX.toFixed(2),gazeY.toFixed(2),p.long,r,kick,p.active,p.bull,...p.boards.map(b=>[b.x,b.y,b.rx,b.ry,b.done,b.marks.length])].join("/");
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
  hallCamera.position.x=reduced.matches?0:.19*x;
  hallCamera.position.y=2.18+(reduced.matches?0:.08*y);
  hallCamera.lookAt(0,2.4,-12);
  hallCamera.updateMatrixWorld();
  bulb.intensity=kick*22;
  carriers.children.forEach(o=>{o.visible=false;});
  p.boards.forEach((b,i)=>{
   if(!boards[i]){
    boards[i]=makeBoard();
    carriers.add(boards[i].group);
   }
   const carrier=boards[i];
   carrier.update(b,i,p.bull);
   const target=carrier.group;
   target.visible=true;
   // Map the authoritative percent coordinates into a plane facing the camera.
   const depth=T.MathUtils.clamp(24/b.rx,4.45,5.25)+i*.1;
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
  if(!canvas.dataset.ready)canvas.dataset.ready="true";
 };
 const fallback=()=>{delete canvas.dataset.ready;visible=false;observer.disconnect();cancelAnimationFrame(frame);};
 canvas.addEventListener("webglcontextlost",fallback,{signal});
 const sync=()=>{cancelAnimationFrame(frame);if(visible&&!document.hidden)frame=requestAnimationFrame(draw);};
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
 const size=new ResizeObserver(()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const scale=Math.min(devicePixelRatio,1400/w,900/h);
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
