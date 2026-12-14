import * as T from "three";
import {Reflector} from "three/examples/jsm/objects/Reflector.js";

// The same concrete grain breaks up both the reflection and its silhouette.
export function dampFloor(scene:T.Scene,garage:boolean,grain:T.Texture){
 const reflection=new Reflector(new T.PlaneGeometry(garage?5.8:15.6,garage?7.8:23.6),{
  textureWidth:640,textureHeight:360,multisample:0,clipBias:.001,
  shader:{
   name:"Damp concrete",
   uniforms:{color:{value:null},textureMatrix:{value:null},tDiffuse:{value:null},grain:{value:null}},
   vertexShader:`
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec2 ground;
    void main(){
     ground=position.xy;
     projected=textureMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    uniform sampler2D grain,tDiffuse;
    varying vec4 projected;
    varying vec2 ground;
    void main(){
     vec2 uv=projected.xy/projected.w;
     float rough=texture2D(grain,ground*.48).r;
     float wet=texture2D(grain,ground*.13+0.31).r;
     uv.y+=.038*(rough-.22);
     vec3 reflected=texture2D(tDiffuse,uv).rgb*.5;
     reflected+=.25*(texture2D(tDiffuse,uv+vec2(0.,.005)).rgb+texture2D(tDiffuse,uv-vec2(0.,.005)).rgb);
     gl_FragColor=vec4(reflected,.05+.25*smoothstep(.055,.32,wet));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  }
 });
 const mat=reflection.material as T.ShaderMaterial;
 mat.uniforms.grain.value=grain;
 mat.transparent=true;mat.depthWrite=false;
 reflection.rotation.x=-Math.PI/2;reflection.position.y=.002;
 scene.add(reflection);
 return reflection;
}

export function wetWindows(scene:T.Scene,garage:boolean){
 const pane=document.createElement("canvas");
 pane.width=512;pane.height=512;
 const ctx=pane.getContext("2d")!;
 for(let i=0;i<1300;i++){
  const x=Math.random()*512,y=Math.random()*512,r=.35+Math.random()**3*1.7;
  ctx.fillStyle="#13293570";ctx.beginPath();ctx.ellipse(x,y,r,r*1.5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#b6def69c";ctx.fillRect(x-r*.55,y+r,r,.8);
  if(i%18===0){ctx.fillStyle="#bfdfff24";ctx.fillRect(x,y-42,.7,42);}
 }
 const drops=new T.CanvasTexture(pane);
 drops.colorSpace=T.SRGBColorSpace;drops.wrapS=drops.wrapT=T.RepeatWrapping;
 drops.repeat.set(garage?3.8:10,garage?1.05:2.2);
 const glass=new T.MeshBasicMaterial({map:drops,transparent:true,opacity:.66,depthWrite:false});
 for(const side of garage?[-1]:[-1,1]){
  const mesh=new T.Mesh(new T.PlaneGeometry(garage?7.94:23.95,garage?2.1:4.55),glass);
  mesh.rotation.y=-side*Math.PI/2;
  mesh.position.set(side*(garage?2.97:7.98),garage?2.08:3.7,0);scene.add(mesh);
 }
 const lines=[];
 for(let i=0;i<(garage?320:1800);i++){
  const x=(garage?-1:i%2?1:-1)*((garage?3:8)+Math.random()*3);
  const y=Math.random()*16,z=(Math.random()-.5)*(garage?10:28);
  lines.push(x,y,z,x,y-.14,z+.025);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute("position",new T.Float32BufferAttribute(lines,3));
 const streaks=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xb8dfff,transparent:true,opacity:.21,depthWrite:false}));
 scene.add(streaks);
 return {update(time:number){streaks.position.y=-(time*.008%8);},dispose(){geo.dispose();streaks.material.dispose();}};
}
