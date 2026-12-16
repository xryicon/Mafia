import * as T from "three";

export type RackState={rotation?:number;x:number|null;z:number|null;started:string[];token:string};
export function dryingRack(asset:T.Group,flowers:T.Object3D,garage:boolean){
 const group=new T.Group();
 group.position.set(garage?-1.94:3.71,0,garage?1.88:6.42);
 group.rotation.y=garage?Math.PI/2:-Math.PI/2;
 group.add(asset.getObjectByName("Rack")!.clone());
 const materials=new Map<T.Material,T.MeshStandardMaterial>();
 const bundles=Array.from({length:8},(_,i)=>{
  const flower=flowers.getObjectByName("Flower"+i)!.clone();
  flower.position.set((i%4-1.5)*.34,i<4?1.631:1.04,0);
  flower.rotation.z=Math.PI;
  flower.visible=false;
  materials.clear();
  const palette:{mat:T.MeshStandardMaterial;base:T.Color}[]=[];
  flower.traverse(n=>{
   if(!(n instanceof T.Mesh))return;
   const original=n.material as T.MeshStandardMaterial;
   if(!materials.has(original)){
    const mat=original.clone();
    mat.onBeforeCompile=original.onBeforeCompile;
    materials.set(original,mat);palette.push({mat,base:mat.color.clone()});
   }
   n.material=materials.get(original);
  });
  group.add(flower);
  return {flower,palette};
 });
 const dry=new T.Color(.48,.255,.079);
 function update(started:string[],now:number,reduced:boolean){
  bundles.forEach(({flower,palette},i)=>{
   flower.visible=i<started.length;
   if(!flower.visible)return;
   const t=T.MathUtils.clamp((now-Date.parse(started[i]))/300000,0,1);
   flower.scale.set(1-.24*t,1-.16*t,1-.24*t);
   flower.rotation.y=i*2.39+(reduced?0:.048*Math.sin(now*.001+i));
   for(const {mat,base} of palette)mat.color.copy(base).lerp(dry,t*.66);
  });
 }
 return {group,update};
}
