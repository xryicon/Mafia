import * as T from "three";

export function condition(slot:{stage:number;ready:string},now:number){
 if(slot.stage<3)return 0;
 return T.MathUtils.clamp(Math.floor((now-Date.parse(slot.ready))/600000),0,3);
}

// Cache each pose once across all pots. The stem stays rooted as the outer leaves curl.
export function gardenVariants(){
 const shapes=new Map<string,T.BufferGeometry>(),colors=new Map<string,T.MeshStandardMaterial>();
 const originals=new WeakMap<T.Mesh,{geometry:T.BufferGeometry;material:T.MeshStandardMaterial}>();
 function pose(plant:T.Object3D,state:number){
  if(plant.userData.pose===state)return;
  plant.userData.pose=state;
  plant.traverse(mesh=>{
   if(!(mesh instanceof T.Mesh))return;
   if(!originals.has(mesh))originals.set(mesh,{geometry:mesh.geometry,material:mesh.material});
   const {geometry,material}=originals.get(mesh)!;
   mesh.geometry=geometry;mesh.material=material;
   mesh.visible=true;
   if(!state)return;
   if(mesh.parent?.name==="Branches")return;
   const leaf=material.name.startsWith("Jade");
   const key=material.uuid+state;
   if(!colors.has(key)){
    const mat=material.clone();
    mat.color.set([0,0xacc65a,0xd18c3c,0x91603b][state]);
    mat.roughness=1;
    colors.set(key,mat);
   }
   mesh.material=colors.get(key)!;
   if(!leaf)return;
   const id=geometry.uuid+state;
   if(!shapes.has(id)){
    const shape=geometry.clone(),pos=shape.getAttribute("position");
    for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
     const r=Math.hypot(x,z),tip=Math.max(0,r-.16);
     const fold=1-Math.min(.72,tip*state*.39);
     const curl=Math.sin(30*r+Math.atan2(z,x)*3)*tip*.024*state;
     pos.setXYZ(i,x*fold,y-tip*.21*state+curl,z*fold);
    }
    shape.computeVertexNormals();shape.computeBoundingSphere();shapes.set(id,shape);
   }
   mesh.geometry=shapes.get(id)!;
  });
 }
 return {pose,dispose(){shapes.forEach(s=>s.dispose());colors.forEach(m=>m.dispose());}};
}

export function sizePlant(plant:T.Group,height:number,spread:number){
 plant.scale.set(spread/100,height/100,spread/100);
 plant.position.y=.685*(1-height/100);
}
