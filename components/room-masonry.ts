import * as T from "three";

export const pendantRows=(garage:boolean)=>garage?[-1.25,1.98]:[-11,-7,-3,1,5,9];
export const pendantColumns=(garage:boolean)=>garage?[0]:[-3.15,3.15];

export function masonry(shell:T.Group,library:T.Group,garage:boolean){
 const placements=new Map<T.Mesh,T.Matrix4[]>();
 const sources=new Map<string,T.Mesh[]>();
 const width=garage?3:8,depth=garage?4:12,roof=garage?3.72:8;
 let seed=1943;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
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
  const rows=Math.round((top-bottom)/.088),pitch=(top-bottom)/rows;
  const columns=Math.round(length/.257),step=length/columns;
  const s=Math.sin(yaw),c=Math.cos(yaw);
  for(let row=0;row<rows;row++){
   const h=bottom+(row+.5)*pitch;
   for(let j=0;j<columns+row%2;j++){
    const left=Math.max(0,j-row%2*.5),right=Math.min(columns,j+1-row%2*.5);
    const u=(left+right-columns)*step*.5;
    if(h<doorHeight&&Math.abs(u)<(garage?2.08:2.91))continue;
    const d=-offset+rand()*.003;
    place("Brick"+Math.floor(rand()*6),c*u+s*d,h,-s*u+c*d,yaw,(right-left)*step/.257,pitch/.088,.82+rand()*.32);
   }
  }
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
  matrices.forEach((m,i)=>{
   inst.setMatrixAt(i,m);
   if(mesh.name.startsWith("Brick")){
    const k=.48+rand()*.47;
    inst.setColorAt(i,new T.Color(k,k*(.84+rand()*.22),k*.86));
   }
  });
  shell.add(inst);
 }
}
