import * as T from "three";
import type {Store} from "@/lib/inventory";

// Blender models face +Z in glTF. Repeat furniture via instancing, keeping
// the number of draw calls independent of how full the player's property is.
export function furnish(groups:Record<string,T.Group>,library:T.Group,store:Store,bench:number,rack:number,side:number,push:number,slide:number,turned:boolean){
 const garage=store.building_type==="garage";
 const capacity=garage?12:24;
 const used=Math.min(capacity,Math.ceil(capacity*store.used/Math.max(1,store.capacity)));
 const batches=new Map<T.Group,Map<T.Mesh,T.Matrix4[]>>();
 const half=Math.PI/2;
 function add(id:string,x:number,y:number,z:number,yaw=0,w=1,h=w,d=w){
  const group=id==="Joiner"||id==="Vise"?groups.bench:id==="Spare"?groups.props:!garage&&id==="Shipping"&&Math.abs(z)>=5?groups.fixed:groups.rack;
  if(!batches.has(group))batches.set(group,new Map());
  const batch=batches.get(group)!;
  if(id==="Joiner"||id==="Vise")z+=bench;
  else if(garage||x<0)z+=rack;
  // Face the aisle without mirroring lettering on the models.
  if(id==="Vise"&&side===-1)z+=2*.837;
  if(id==="Joiner"||id==="Vise")x+=push;
  else if(x<0)x-=slide;
  if(turned&&id==="Spare"){
   // Keep the tyres by the side wall and the doorway clear.
   [x,z]=[-z-1.08,-x-.99];
  }
  x*=side;
  yaw*=side;
  const source=library.getObjectByName(id);
  if(!source)throw new Error("Missing workshop model "+id);
  const pose=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
  source.traverse(mesh=>{
   if(!(mesh instanceof T.Mesh))return;
   if(!batch.has(mesh))batch.set(mesh,[]);
   batch.get(mesh)!.push(pose.clone().multiply(mesh.matrixWorld));
  });
 }
 library.updateMatrixWorld(true);
 const x=garage?2.18:5.21,z=garage?-.38:2.9;
 add("Joiner",x,0,z,-half);
 if(store.station_space)add("Vise",x-.38,1.06,z-.837,-half);
 if(garage){
  add("Lockup",0,0,-3.44);
  for(let i=0;i<4;i++)add("Spare",-2.43+.021*Math.sin(i),i*.214,-2.14+.017*Math.cos(i),i*.43);
  for(let i=0;i<12;i++){
   const cx=1.2*(i%4-1.5),y=.212+.86*Math.floor(i/4);
   if(i<used)add("Shipping",cx,y,-3.43,.017*Math.sin(i),1,.92,.95);
   else if([0,5,10].includes(i))add("Dispatch",cx,y,-3.35,.043*Math.sin(i));
   else if(i===1||i===11)add("Shipping",cx,y,-3.37,.05,.74);
  }
 }else{
  add("Racking",-6,0,0,half);
  for(let i=0;i<8;i++){
   const cz=(i-3.5)*1.125;
   add(i%3?"Shipping":"Dispatch",-5.91,3.922,cz,half,1,1.1,1.23);
  }
  for(let i=0;i<used;i++){
   const y=.172+Math.floor(i/8)*1.25,cz=(i%8-3.5)*1.125;
   add("Shipping",-6,y,cz,half,1,1.36,1.8);
  }
  for(let i=0;i<4;i++)for(let j=0;j<2+i%3;j++)
   add("Skid",-6,5.172+j*.165,(i-1.5)*2.25,half);
  for(const [cx,cz,n] of [[-5.65,5.26,2],[-4.36,5.1,1],[-5.8,-6,3],[-4.5,-6,2],[5.3,-7,2],[4,-7.2,1]]){
   for(let j=0;j<n;j++)add("Shipping",cx,.992*j,cz,.027*Math.sin(j),1.23,1.35,1.4);
  }
 }
 for(const [shell,batch] of batches)for(const [mesh,transforms] of batch){
  const inst=new T.InstancedMesh(mesh.geometry,mesh.material,transforms.length);
  inst.name=mesh.name;
  transforms.forEach((matrix,index)=>inst.setMatrixAt(index,matrix));
  shell.add(inst);
 }
 return used;
}
