import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type Pose = {x:number;y:number;long:boolean;reload:number;shotAge:number};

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
 // Reuse a single grain texture for brushed surfaces and glove creases.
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
  if(m.name==="Weathered steel")m.color.setRGB(.86,.83,.77);
  if(m.name==="Black walnut")m.color.setRGB(.115,.046,.021);
  if(m.name==="Leather")m.color.setRGB(.044,.074,.098);
  if(m.normalMap){
   m.normalScale.multiplyScalar(m.name==="Leather" ? .68 : 1.3);
   m.roughness=m.name==="Leather" ? .92 : .55;
   return;
  }
  m.map=grain;m.bumpMap=grain;m.roughnessMap=grain;
  m.bumpScale=m.metalness>.5 ? .0018 : .005;
  if(m.metalness>.5)m.roughness=.39;
 });
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,12);
 // The fixed Blender camera projects the finished lighting onto the room.
 // Only the viewing camera shifts. Target coordinates stay in the SVG layer.
 const hallCamera=new T.PerspectiveCamera(2*Math.atan(.75/1.65)*180/Math.PI,1.65,.1,40);
 hallCamera.position.set(0,1.73,3);
 hallCamera.lookAt(0,1.98,-9);
 hallCamera.updateMatrixWorld();
 const projection=new T.Matrix4().multiplyMatrices(hallCamera.projectionMatrix,hallCamera.matrixWorldInverse);
 const hallMap=new T.Texture();
 hallMap.colorSpace=T.SRGBColorSpace;
 const surface=new T.ShaderMaterial({
  uniforms:{projection:{value:projection},plate:{value:hallMap}},
  side:T.DoubleSide,
  vertexShader:`
   uniform mat4 projection;
   varying vec4 projected;
   void main(){
    projected=projection*modelMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform sampler2D plate;
   varying vec4 projected;
   void main(){
    vec2 uv=projected.xy/projected.w*.5+.5;
    gl_FragColor=texture2D(plate,uv);
    #include <colorspace_fragment>
   }`
 });
 hall.traverse(o=>{if(o instanceof T.Mesh){o.material.dispose();o.material=surface;}});
 renderer.autoClear=false;
 // Capture the hall's lamps and windows once for moving reflections.
 const backdrop=canvas.parentElement?.querySelector("img");
 let reflection:T.Texture|undefined;
 const reflect=()=>{
  if(!backdrop?.naturalWidth||signal.aborted)return;
  hallMap.image=backdrop;hallMap.needsUpdate=true;
  const strip=document.createElement("canvas");
  strip.width=512;strip.height=256;
  const ctx=strip.getContext("2d");
  if(!ctx)return;
  ctx.drawImage(backdrop,0,0,512,256);
  reflection=new T.CanvasTexture(strip);
  reflection.mapping=T.EquirectangularReflectionMapping;
  reflection.colorSpace=T.SRGBColorSpace;
  scene.environment=reflection;
  scene.environmentIntensity=1.6;
  previous="";
 };
 camera.position.set(0,.66,2.65);
 camera.lookAt(0,.18,0);
 const long=model.getObjectByName("LongProp")!,short=model.getObjectByName("ShortProp")!;
 const hand=model.getObjectByName("LeftGlove")!,spare=model.getObjectByName("Spare")!;
 const key=new T.DirectionalLight(0xffce97,3.8),rim=new T.DirectionalLight(0xbde1ff,3.1);
 key.position.set(-2,4,2);rim.position.set(1,3,-2);
 model.scale.setScalar(.73);
 scene.add(model,key,rim,new T.HemisphereLight(0xffe6ce,0x684d40,.7));
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 let visible=false,frame=0,last=-100,previous="";
 if(backdrop?.complete)reflect();else backdrop?.addEventListener('load',reflect,{once:true,signal});
 const draw=(time:number)=>{
  if(!visible||document.hidden)return;
  frame=requestAnimationFrame(draw);
  if(time-last<1000/45)return;
  last=time;
  const p=pose(),r=reduced.matches?0:p.reload;
  const kick=reduced.matches?0:Math.max(0,1-p.shotAge/180)**2;
  const hash=[p.x,p.y,p.long,r,kick].join("/");
  if(hash===previous)return;
  previous=hash;
  long.visible=p.long;short.visible=!p.long;
  const ramp=(a:number,b:number)=>T.MathUtils.smoothstep(r,a,b);
  const tilt=ramp(0,.29)*(1-ramp(.7,1));
  const reach=ramp(.09,.39)*(1-ramp(.53,.79));
  const arc=Math.sin(Math.PI*reach);
  const x=(p.x-50)/100,y=(50-p.y)/100;
  model.position.set(.42+x*.44-.33*tilt,-.31+y*.17+.31*tilt,.17*kick-.19*tilt);
  model.rotation.set(.08+y*.42+.16*kick+.23*tilt,.29-x*.64,-.11+.99*tilt);
  hand.position.set( .045+.07*reach-.09*arc,-.53*reach,p.long?-.92*(1-tilt):.045);
  spare.visible=reach>.032;
  spare.position.set(-.038*reach-.09*arc,-.53*reach+.58,.03);
  mixer.setTime(r*duration);
  renderer.clear();
  if(hallMap.image){
   hallCamera.position.x=reduced.matches?0:.052*x;
   hallCamera.position.y=1.73+(reduced.matches?0:.028*y);
   hallCamera.lookAt(0,1.98,-9);
   renderer.render(hall,hallCamera);
   renderer.clearDepth();
  }
  renderer.render(scene,camera);
 };
 const sync=()=>{cancelAnimationFrame(frame);if(visible&&!document.hidden)frame=requestAnimationFrame(draw);};
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
 const size=new ResizeObserver(()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const scale=Math.min(devicePixelRatio,1400/w,900/h);
  renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
  camera.aspect=w/h;camera.updateProjectionMatrix();previous="";
 });
 size.observe(canvas);observer.observe(canvas);
 document.addEventListener("visibilitychange",sync);
 signal.addEventListener("abort",()=>{
  cancelAnimationFrame(frame);observer.disconnect();size.disconnect();
  document.removeEventListener("visibilitychange",sync);mixer.stopAllAction();mixer.uncacheRoot(model);hallMap.dispose();reflection?.dispose();grain.dispose();release();renderer.dispose();
 },{once:true});
}
