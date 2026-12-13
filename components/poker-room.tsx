import * as T from 'three';
import {useEffect,useRef} from 'react';

function room(host:HTMLDivElement){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 host.appendChild(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,80);
 camera.position.set(0,8,7);camera.lookAt(0,0,0);
 scene.background=new T.Color(0x100e10);
 const meshes:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[];
 function add(shape:T.BufferGeometry,color:number,x:number,y:number,z:number){
  const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color}));
  mesh.position.set(x,y,z);scene.add(mesh);meshes.push(mesh);return mesh;
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>add(new T.BoxGeometry(w,h,d),c,x,y,z);
 box(0,-1,0,40,.2,30,0x331e18);
 box(0,2,-5,40,9,.2,0x2d1919);
 for(let i=-16;i<=16;i++)box(i,2,-4.8,.07,8,.1,0x895231);
 for(const x of [-4,4]){
  const lamp=add(new T.SphereGeometry(.38),0xffda83,x,1,-4);
  lamp.material.emissive.setHex(0xffbb60);
  const light=new T.PointLight(0xffad59,15,7);
  light.position.set(x,1,-3.5);scene.add(light);
 }
 scene.add(new T.HemisphereLight(0xfff2de,0x695030,1.8));
 const key=new T.DirectionalLight(0xffedcc,2);
 key.position.set(-3,6,3);scene.add(key);
 for(const [r,y,c] of [[5.65,-.45,0x582e20],[5.6,-.33,0xcb9849],[5.52,-.22,0x231518],[5.17,-.12,0xd1a75c],[5.12,-.08,0x095540]]){
  add(new T.CylinderGeometry(r,r,.16,96),c,0,y,0).scale.z=.64;
 }
 const stacks=[[-2.2,1.65],[2.25,-1.7],[-2.65,-.85]].map(([x,z])=>{
  const chips=[];
  for(let i=0;i<20;i++){
   const px=x+(i%3)*.39,py=.045+Math.floor(i/3)*.082;
   const disk=add(new T.CylinderGeometry(.185,.185,.078,24),[0xad202a,0x235692,0x191927][i%3],px,py,z);
   const ring=add(new T.TorusGeometry(.128,.012,5,24),0xffedca,px,py+.041,z);
   ring.rotation.x=Math.PI/2;
   chips.push([disk,ring]);
  }
  return chips;
 });
 function resize(){
  const {clientWidth:w,clientHeight:h}=host;
  if(!w||!h)return;
  camera.aspect=w/h;camera.zoom=Math.min(1,camera.aspect/1.26);
  camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.render(scene,camera);
 }
 const observer=new ResizeObserver(resize);observer.observe(host);
 return {update(values:number[]){stacks.forEach((pile,j)=>pile.forEach((pair,i)=>pair.forEach(m=>m.visible=i<Math.ceil(values[j]/50))));resize()},
 dispose(){observer.disconnect();meshes.forEach(m=>{m.geometry.dispose();m.material.dispose()});renderer.dispose();renderer.domElement.remove()}};
}
export function PokerRoom({chips}:{chips:number[]}){
 const host=useRef<HTMLDivElement>(null),table=useRef<ReturnType<typeof room>|null>(null);
 useEffect(()=>{
  try{table.current=room(host.current!)}catch{host.current!.classList.add('flat')}
  return ()=>table.current?.dispose();
 },[]);
 useEffect(()=>table.current?.update(chips),[chips]);
 return <div ref={host} className="poker-room" aria-hidden="true"/>;
}
