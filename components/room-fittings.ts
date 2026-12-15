import * as T from "three";

export function fittings(scene:T.Object3D,rack:T.Group){
  const wood=new T.MeshStandardMaterial({color:0x866036,roughness:.92});
  const half=Math.PI/2;
  for(let i=0;i<10;i++){
   const coil=new T.Mesh(new T.TorusGeometry(.44,.042,8,36),wood);
   coil.position.set(-4.34,1.02+i*.078,5.1);coil.rotation.x=half;scene.add(coil);
  }
  // Mooring rope hanging from the end of the rack.
  for(let i=0;i<6;i++){
   const rope=new T.Mesh(new T.TorusGeometry(.32,.036,10,40),wood);
   rope.scale.y=1.75;rope.position.set(-4.18+i*.06,2.7,.85);rope.rotation.y=half;rack.add(rope);
  }
 }
