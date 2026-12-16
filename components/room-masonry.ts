import * as T from "three";

export const pendantRows=(garage:boolean)=>garage?[-1.25,1.98]:[-11,-7,-3,1,5,9];
export const pendantColumns=(garage:boolean)=>garage?[0]:[-3.15,3.15];

export function masonry(shell:T.Group,library:T.Group,garage:boolean,wallModel:T.Group){
 const placements=new Map<T.Mesh,T.Matrix4[]>();
 const sources=new Map<string,T.Mesh[]>();
 const width=garage?3:8,depth=garage?4:12,roof=garage?3.72:8;
 for(const id of ["Fired_clay","Recessed_lime"]){
  const mesh=wallModel.getObjectByName(id) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
  if(mesh.material.map)mesh.material.map.anisotropy=4;
  if(mesh.material.normalMap)mesh.material.normalMap.anisotropy=4;
  sources.set(id,[mesh]);
 }
 function place(id:string,x:number,y:number,z:number,yaw:number,sx=1,sy=sx,sz=sx){
  if(!sources.has(id)){
   const meshes:T.Mesh[]=[];
   library.getObjectByName(id)!.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});
   sources.set(id,meshes);
  }
  const matrix=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(sx,sy,sz)).setPosition(x,y,z);
  for(const mesh of sources.get(id)!){
   if(!placements.has(mesh))placements.set(mesh,[]);
   placements.get(mesh)!.push(matrix);
  }
 }
 function wall(length:number,bottom:number,top:number,offset:number,yaw:number,doorHeight=0){
  const sine=Math.sin(yaw),cosine=Math.cos(yaw);
  // Anchor every course to floor height. Cut the 4 x 3 m panels at
  // openings instead of squeezing a whole panel into each remaining strip.
  const half=length/2;
  function section(left:number,right:number,low:number,high:number){
   const first=Math.floor((left+half)/4),end=Math.ceil((right+half)/4);
   const base=Math.floor(low/3),limit=Math.ceil(high/3);
   const along=new T.Vector3(cosine,0,-sine);
   const cuts:T.Plane[]=[];
   if(first*4-half<left)cuts.push(new T.Plane(along,-left));
   if(end*4-half>right)cuts.push(new T.Plane(along.clone().negate(),right));
   if(base*3<low)cuts.push(new T.Plane(new T.Vector3(0,1,0),-low));
   if(limit*3>high)cuts.push(new T.Plane(new T.Vector3(0,-1,0),high));
   for(const id of ["Fired_clay","Recessed_lime"]){
    const source=sources.get(id)![0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    const material=source.material.clone();
    material.clippingPlanes=cuts;
    material.clipShadows=true;
    const panels=new T.InstancedMesh(source.geometry,material,(end-first)*(limit-base));
    panels.name=id;
    const transform=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(1,1,.55));
    let index=0;
    for(let col=first;col<end;col++)for(let row=base;row<limit;row++){
     const u=col*4+2-half,d=.005-offset;
     panels.setMatrixAt(index++,transform.setPosition(cosine*u+sine*d,row*3,-sine*u+cosine*d));
    }
    shell.add(panels);
   }
  }
  if(doorHeight){
   const opening=garage?2.08:2.91;
   section(-half,-opening,bottom,doorHeight);
   section(opening,half,bottom,doorHeight);
  }
  section(-half,half,doorHeight||bottom,top);
 }
 wall(width*2,0,roof,depth,0,garage?0:4.19);
 wall(width*2,0,roof,depth,Math.PI,garage?3.16:4.19);
 for(const side of [-1,1]){
  const yaw=-side*Math.PI/2;
  if(garage&&side===1)wall(depth*2,0,roof,width,yaw);
  else{
   wall(depth*2,0,garage?1.03:1.35,width-.12,yaw);
   wall(depth*2,garage?3.14:6,roof,width-.12,yaw);
  }
  place("Bulkhead",side*(garage?2.655:4.25),garage?2.29:3.13,-depth+.022,0,garage?.88:1.37);
 }
 for(const z of pendantRows(garage))for(const x of pendantColumns(garage)){
  const scale=garage?.89:1.24,y=garage?3.04:4.35;
  place("Pendant",x,y,z,0,scale);
  const start=y+.4*scale;
  place("Stem",x,start,z,0,1,(garage?roof:5.82)-start,1);
 }
 for(const [mesh,matrices] of placements){
  const inst=new T.InstancedMesh(mesh.geometry,mesh.material,matrices.length);
  inst.name=mesh.name;
  matrices.forEach((m,i)=>inst.setMatrixAt(i,m));
  shell.add(inst);
 }
}
