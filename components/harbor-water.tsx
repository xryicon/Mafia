"use client";
import {useEffect,useRef} from "react";

// Coordinates follow the fixed 1200 x 635 atlas. Leave bridges, piers and boats dry.
const channels=[
 "M0 193L86 220 205 228 121 295 173 330 115 371 24 375 0 367Z",
 "M0 404L43 415 47 451 119 453 150 499 138 537 180 560 304 580 330 635 0 635Z",
 "M324 567L379 580 443 605 528 596 567 538 581 508 681 467 703 426 736 427 690 459 796 475 870 476 826 540 848 635 310 635Z",
 "M608 356L741 349 784 329 829 326 836 354 728 361 664 389Z",
 "M770 425L877 393 979 391 939 429 889 435 853 476 757 445Z",
 "M962 539L1079 492 1136 493 1113 390 1200 362 1200 635 897 635 901 574Z",
 "M737 203L891 206 838 260 826 289 785 279 752 254Z",
 "M926 181L1198 168 1198 260 1064 212 974 200Z"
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
   const mask=document.createElement("canvas");mask.width=1200;mask.height=635;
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
     vec2 p=vec2(coord.x,1.-coord.y)*vec2(1200.,635.);
     float t=time;
     float chop=sin(p.x*.095+p.y*.23+t*.76)+sin(p.x*.153-p.y*.31-t*.53);
     float wave=sin(p.y*1.52+chop*1.18+t*1.7)+.62*sin(p.y*2.7-p.x*.18+t*2.24)+.38*sin(p.x*.31+p.y*.79-t);
     float crest=smoothstep(.57,1.96,wave);
     p.x+=chop*4.;
     float amber=glint(p,vec2(661.,354.),24.)+glint(p,vec2(256.,582.),9.)+glint(p,vec2(824.,404.),13.)+glint(p,vec2(1094.,482.),10.)+glint(p,vec2(85.,448.),18.)+glint(p,vec2(737.,471.),10.);
     float silver=glint(p,vec2(971.,193.),20.);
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
    renderer.setSize(width,Math.ceil(width*635/1200),false);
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
