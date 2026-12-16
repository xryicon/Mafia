import * as T from "three";

// Batch repeated parts separately so the small fittings share draw calls.
export function pipework(shell:T.Group,kit:T.Group,garage:boolean){
 shell.getObjectByName("copper")?.removeFromParent();
 const run=kit.getObjectByName("Copper_run")!;
 const batches=new Map<T.Mesh,T.Matrix4[]>();
 function fit(part:string,base:T.Matrix4,x:number,y:number,length=1){
  const node=run.children.find(c=>c.name.startsWith(part))!;
  const pose=base.clone().multiply(new T.Matrix4().makeTranslation(x,y,0));
  pose.multiply(new T.Matrix4().makeRotationFromQuaternion(node.quaternion));
  pose.scale(new T.Vector3(length,1,1));
  node.updateMatrixWorld(true);
  const inverse=node.matrixWorld.clone().invert();
  node.traverse(mesh=>{
   if(!(mesh instanceof T.Mesh))return;
   const list=batches.get(mesh)??[];
   list.push(pose.clone().multiply(inverse).multiply(mesh.matrixWorld));
   batches.set(mesh,list);
  });
 }
 function line(side:number,height:number,inset:number,end:number){
  const half=garage?4:12;
  const start=-half+.045;
  const base=new T.Matrix4().makeRotationY(-side*Math.PI/2)
   .setPosition(side*((garage?3:8)-inset),height,side*start);
  // Back the saddles with short metal spacers over the recessed brick faces.
  const gap=inset-(garage&&side===1 ? .063:.183);
  const span=half+end-start-.065;
  const pieces=Math.ceil(span/3),step=span/pieces;
  for(let i=0;i<pieces;i++){
   fit("Straight",base,i*step,0,step);
   fit("Coupler",base,(i+1)*step-.04,0);
   const mount=i*step+.28;
   fit("Saddle",base,mount,0);
   const spacer=new T.Mesh(new T.BoxGeometry(.032,.086,gap),new T.MeshStandardMaterial({color:0x735031,metalness:.55,roughness:.48}));
   spacer.applyMatrix4(base.clone().multiply(new T.Matrix4().makeTranslation(mount,0,-gap/2)));
   shell.add(spacer);
  }
  fit("Elbow",base,span,0);
  fit("Drop",base,span+.065,-.065,height-.065);

 }
 for(const side of [-1,1]){
  if(garage&&side===1){
   for(let j=0;j<3;j++)line(side,3.04+j*.105,.146,-.22+j*.065);
  }else{
   line(side,.42,.252,-.33);
   if(!garage)line(side,.59,.252,-.2);
  }
 }
 for(const [mesh,poses] of batches){
  const inst=new T.InstancedMesh(mesh.geometry,mesh.material,poses.length);
  poses.forEach((pose,i)=>inst.setMatrixAt(i,pose));
  shell.add(inst);
 }
}
