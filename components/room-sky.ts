import * as T from "three";

// Sample clouds by world direction. The camera can move anywhere without
// exposing a seam or changing the apparent distance to the moon.
export function nightSky(scene:T.Scene,time:{value:number}){
 const dome=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({
  uniforms:{time},side:T.BackSide,depthWrite:false,
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
    gl_Position=clip.xyww;
   }`,
  fragmentShader:`
   uniform float time;
   varying vec3 ray;
   float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
   }
   float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
   }
   float cloud(vec2 p){
    float f=0.,w=.52;
    for(int i=0;i<6;i++){
     f+=noise(p)*w;
     p=mat2(1.63,1.22,-1.22,1.63)*p+13.9;
     w*=.49;
    }
    return f;
   }
   void main(){
    vec3 d=normalize(ray);
    float h=max(0.,d.y);
    vec3 moon=normalize(vec3(-1.,.51,-.22));
    float dist=length(d-moon);
    vec2 p=d.xz*2.7/(h+.16)+vec2(time*.013,0.);
    float n=cloud(p+cloud(p*.57)*1.6);
    float cover=smoothstep(.35,.68,n);
    vec3 col=mix(vec3(.051,.095,.154),vec3(.003,.009,.025),smoothstep(.0,.85,h));
    col+=vec3(.36,.58,.86)*(.021/(dist+.024)+.4*exp(-dist*16.));
    col+=vec3(3.2,3.8,4.)*(1.-smoothstep(.028,.031,dist));
    vec3 vapor=mix(vec3(.082,.13,.19),vec3(.008,.015,.029),smoothstep(.32,.68,n));
    vapor+=vec3(.18,.27,.39)*exp(-dist*4.)*(1.-cover);
    col=mix(col,vapor,cover*.91);
    gl_FragColor=vec4(mix(vec3(.065,.085,.116),col,smoothstep(.0,.24,h)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));
 dome.frustumCulled=false;dome.renderOrder=10;scene.add(dome);

 // Two staggered rings of actual setback towers, with inset window grids.
 let seed=172;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const blocks:T.Matrix4[]=[];
 for(let ring=0;ring<2;ring++){
  const count=ring?78:60;
  for(let i=0;i<count;i++){
   const a=(i+.28*rand())*Math.PI*2/count,r=ring?86+rand()*12:56+rand()*10;
   let w=4+rand()*5;
   let base=-1.3;
   const tall=rand()>.8;
   for(let j=0;j<(tall?4:2);j++){
    const height=j===0?(ring?9:4)+rand()*(ring?16:9):1+rand()*(tall?5:1);
    blocks.push(new T.Matrix4().makeRotationY(a).scale(new T.Vector3(w,height,w*.88)).setPosition(r*Math.sin(a),base+height/2,r*Math.cos(a)));
    w*=.72;base+=height;
   }
  }
 }
 const towers=new T.InstancedMesh(new T.BoxGeometry(),new T.ShaderMaterial({
  vertexShader:`
   varying vec3 world,normalDir;
   void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    world=p.xyz;normalDir=normalize(mat3(instanceMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 world,normalDir;
   void main(){
    vec2 grid=vec2(dot(world.xz,vec2(-normalDir.z,normalDir.x))*1.36,world.y*.82);
    vec2 cell=floor(grid);
    float light=fract(sin(dot(cell,vec2(17.37,45.21)))*34879.1);
    vec2 pane=abs(fract(grid)-.5);
    float windowMask=(1.-smoothstep(.19,.28,pane.x))*(1.-smoothstep(.23,.32,pane.y));
    vec3 col=vec3(.007,.012,.021)*(1.+.42*normalDir.x);
    if(light>.755&&abs(normalDir.y)<.2)col+=vec3(.75,.37,.11)*windowMask*light;
    gl_FragColor=vec4(mix(col,vec3(.045,.073,.11),smoothstep(42.,123.,length(world.xz))*.82),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }),blocks.length);
 blocks.forEach((m,i)=>towers.setMatrixAt(i,m));scene.add(towers);
}
