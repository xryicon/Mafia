"use client";
import {useEffect,useRef} from "react";

// Coordinates follow the fixed 1200 x 560 atlas. Leave bridges, piers and boats dry.
const channels=[
 "M398 289L480 263 565 287 687 300 749 339 674 393 602 357 549 300 502 314Z",
 "M685 389L774 342 862 356 975 364 902 430 876 483 944 520 980 560 546 560 588 510 704 443 723 405Z",
 "M29 449L133 464 250 484 330 459 467 509 540 560 0 560 0 484Z",
 "M789 86L870 52 1070 52 1046 81 920 118 827 156 763 133Z",
 "M461 66L552 61 546 101 498 123Z",
 "M1118 350L1200 327 1200 431 1156 399Z"
];
export function HarborWater(){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current!,motion=matchMedia("(prefers-reduced-motion: reduce)");
  let disposed=false,stop:(()=>void)|undefined;
  async function start(){
   if(motion.matches||!window.WebGL2RenderingContext)return;
   const T=await import("three");
   if(disposed||motion.matches||stop)return;
   const gl=canvas.getContext("webgl2",{alpha:true,antialias:false,powerPreference:"low-power"});
   if(!gl)return;
   const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true});
   const mask=document.createElement("canvas");mask.width=1200;mask.height=560;
   const ctx=mask.getContext("2d")!;ctx.fillStyle="white";ctx.filter="blur(5px)";
   for(const path of channels)ctx.fill(new Path2D(path));
   const water=new T.CanvasTexture(mask);
   const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
   camera.position.z=1;
   const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0},water:{value:water}},
    vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
    uniform sampler2D water;
    uniform float time;
    float glint(vec2 p,vec2 origin,float spread){
     vec2 d=p-origin;
     return exp(-abs(d.x)/(spread+abs(d.y)*.13)-abs(d.y)*.014);
    }
    void main(){
     float mask=texture2D(water,coord).a;
     if(mask<.01)discard;
     vec2 p=vec2(coord.x,1.-coord.y)*vec2(1200.,560.);
     float t=time;
     float chop=sin(p.x*.095+p.y*.23+t*.76)+sin(p.x*.153-p.y*.31-t*.53);
     float wave=sin(p.y*1.52+chop*1.18+t*1.7)+.62*sin(p.y*2.7-p.x*.18+t*2.24)+.38*sin(p.x*.31+p.y*.79-t);
     float crest=smoothstep(.57,1.96,wave);
     p.x+=chop*4.;
     float amber=glint(p,vec2(622.,308.),24.)+glint(p,vec2(552.,295.),9.)+glint(p,vec2(810.,350.),13.)+glint(p,vec2(928.,372.),10.)+glint(p,vec2(272.,471.),18.)+glint(p,vec2(675.,442.),10.);
     float silver=glint(p,vec2(950.,62.),20.);
     vec3 light=mix(vec3(.39,.61,.77),vec3(1.,.71,.32),smoothstep(.06,.4,amber));
     float intensity=crest*(.105+amber*.72+silver*.49);
     gl_FragColor=vec4(light,mask*min(.76,intensity));
    }`
   });
   const geom=new T.PlaneGeometry(2,2);
   scene.add(new T.Mesh(geom,material));
   let frame=0,last=-100,visible=false;
   const draw=(now:number)=>{
    if(!visible||document.hidden)return;
    if(now-last>=40){
     last=now;material.uniforms.time.value=now/1000;renderer.render(scene,camera);
    }
    frame=requestAnimationFrame(draw);
   };
   const sync=()=>{cancelAnimationFrame(frame);if(visible&&!document.hidden)frame=requestAnimationFrame(draw);};
   const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
   const resize=new ResizeObserver(()=>{
    const width=Math.min(1600,Math.ceil(canvas.clientWidth*devicePixelRatio));
    renderer.setSize(width,Math.ceil(width*560/1200),false);
   });
   resize.observe(canvas);observer.observe(canvas);document.addEventListener("visibilitychange",sync);
   stop=()=>{cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();document.removeEventListener("visibilitychange",sync);renderer.clear();geom.dispose();material.dispose();water.dispose();renderer.dispose();};
  }
  const update=()=>{if(motion.matches){stop?.();stop=undefined;}else void start().catch(()=>{canvas.hidden=true;});};
  update();motion.addEventListener("change",update);
  return ()=>{disposed=true;motion.removeEventListener("change",update);stop?.();};
 },[]);
 return <canvas aria-hidden="true" ref={ref} className="atlas-water"/>;
}
