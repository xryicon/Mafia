import {nightSky} from "./room-sky";
import * as T from "three";

// Local X follows the waterfront. Negative local Z points away from the building.
export function harbor(scene:T.Scene,library:T.Group,garage:boolean){
 const cloud=document.createElement("canvas");
 cloud.width=cloud.height=96;
 const ctx=cloud.getContext("2d")!;
 const gradient=ctx.createRadialGradient(48,48,1,48,48,47);
 gradient.addColorStop(0,"#fff");gradient.addColorStop(.28,"#ffffff65");gradient.addColorStop(1,"#ffffff00");
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
 const haze=new T.CanvasTexture(cloud);
 const movers:Array<(seconds:number)=>void>=[];
 const time={value:0};
 nightSky(scene,time);
 for(const side of garage?[-1]:[-1,1]){
  const coast=new T.Group();
  coast.position.set(side*(garage?3:8),-.94,0);
  coast.rotation.y=-side*Math.PI/2;
  scene.add(coast);
  function put(id:string,x:number,z:number,scale:number){
   const model=library.getObjectByName(id)!.clone();
   model.position.set(x,0,z);model.scale.setScalar(scale);coast.add(model);
   return model;
  }
  const pierX=side<0?-5.3:6.4;
  put("Pier",pierX,-6,1);
  put("Derrick",pierX,-9,.61).rotation.y=side<0?-.42:Math.PI+.35;
  put("Pier",-pierX*2,-7,1.07);
  put("Sheds",side*20,-36,1.12);
  put("Sheds",-side*27,-42,1.27);
  const boat=put("Tug",0,-16,.78);
  const distant=put("Freighter",0,-27,.71);
  for(const [x,y,z,size] of [[pierX-.81,3.12,-2.4,2],[pierX-.81,3.12,-9.6,2],[pierX,3.43,-8.22,2.4]]){
   const halo=new T.Sprite(new T.SpriteMaterial({map:haze,color:0xffac55,transparent:true,opacity:.36,blending:T.AdditiveBlending,depthWrite:false}));
   halo.position.set(x,y,z);halo.scale.setScalar(size);coast.add(halo);
  }
  for(let i=0;i<18;i++){
   const puff=new T.Sprite(new T.SpriteMaterial({map:haze,color:0x263346,transparent:true,depthWrite:false}));
   boat.add(puff);
   movers.push(t=>{
    const f=(t*.21+i/18)%1;
    puff.position.set(-1.44-f*6,3.89+f*3.1,.29*Math.sin(t+i));
    puff.scale.setScalar(.78+f*3.1);puff.material.opacity=.6*(1-f);
   });
  }
  distant.rotation.y=Math.PI;
  const water=new T.Mesh(new T.PlaneGeometry(320,148),new T.ShaderMaterial({
   uniforms:{time,vessel:{value:0},pier:{value:pierX}},
   vertexShader:`
    varying vec3 local;
    varying vec3 world;
    void main(){
     local=position;world=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
   fragmentShader:`

    uniform float time,vessel,pier;
    varying vec3 local,world;
    void main(){
     vec2 q=local.xy;
     float d=q.y+74.;
     float wave=sin(q.x*3.+q.y*14.+time*2.)*.46+sin(q.y*13.-q.x*1.1-time)*.34+sin(q.x*6.+q.y*28.+time*3.)*.2;
     float view=abs(normalize(cameraPosition-world).y);
     vec3 col=mix(vec3(.015,.033,.059),vec3(.002,.011,.019),clamp(view*2.+wave*.31,0.,1.));
     float gleam=smoothstep(.22,.96,wave)*.58;
     float lights=exp(-abs(q.x-vessel*.73)*1.25)*step(d,16.)+exp(-abs(q.x-pier*.84)*2.)*step(d,10.);
     float strip=pow(max(0.,cos(q.x*1.72+wave*1.53)),8.);
     lights+=strip*.58*smoothstep(9.,31.,d);
     col+=vec3(.87,.41,.13)*lights*(gleam+.03);
     float keel=abs(q.x-vessel*d/16.+wave*.47);
     col*=1.-.72*(1.-smoothstep(2.4,3.7,keel))*smoothstep(10.,15.,d)*step(d,16.);
     float wake=abs(abs(d-16.)-.14*(vessel-q.x)-.85);
     col+=vec3(.14,.22,.26)*exp(-wake*5.)*smoothstep(-15.,-2.,q.x-vessel)*step(q.x,vessel+1.)*(.6+wave*.4);
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  }));
  water.rotation.x=-Math.PI/2;water.position.z=-74;coast.add(water);
  const lamps=new Set<T.MeshStandardMaterial>();
  coast.traverse(o=>{
   if(!(o instanceof T.Mesh)||!o.material.isMeshStandardMaterial)return;
   const mat=o.material as T.MeshStandardMaterial;
   mat.envMapIntensity=.12;
   if(!mat.userData.graded){
    mat.color.multiply(new T.Color(.55,.65,.76));mat.userData.graded=true;
   }
   if(mat.name==="Signal")lamps.add(mat);
   if(mat.name==="Glow")mat.emissiveIntensity=1.28;
  });
  movers.push(t=>{
   boat.position.x=(t*1.24+76+side*1.1)%156-78;
   boat.position.y=.065*Math.sin(t*1.51);
   boat.rotation.z=.017*Math.cos(t*1.36);
   distant.position.x=104-(t*.72+93+side*3)%208;
   distant.position.y=.046*Math.sin(t*1.7);
   water.material.uniforms.vessel.value=boat.position.x;
   lamps.forEach(m=>m.emissiveIntensity=Math.sin(t*3.1)>.72?3.5:.24);
  });
 }
 let elapsed=0;
 return (dt:number)=>{elapsed+=dt;time.value=elapsed;for(const tick of movers)tick(elapsed);};
}
