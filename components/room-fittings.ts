import * as T from "three";
type Box=(x:number,y:number,z:number,w:number,h:number,d:number,m:number|T.Material,a?:number)=>void;

export function fittings(scene:T.Scene,box:Box,garage:boolean,wood:T.Material,iron:T.Material,occupied:number,refresh:()=>void){
 const atlas=new T.TextureLoader().load("/art/room-signs.webp",refresh);
 atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
 const ink=new T.MeshStandardMaterial({map:atlas,roughness:.52});
 function sign(id:number,x:number,y:number,z:number,size:number,angle=0){
  const plane=new T.PlaneGeometry(size,size);
  const uv=plane.attributes.uv;
  for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*.49+(id%2)*.5+.005,uv.getY(i)*.49+(id<2?.5:0)+.005);
  const plate=new T.Mesh(plane,ink);plate.position.set(x,y,z);plate.rotation.y=angle;scene.add(plate);
 }
 const half=Math.PI/2;
 function crate(x:number,y:number,z:number,w:number){
  const h=w*.8;
  box(x,y+h/2,z,w,h,w,wood);
  for(const side of [-1,1]){
   for(const dy of [.06,h-.06])box(x,y+dy,z+side*w*.5,w,.09,.07,wood);
   for(const dx of [-.39,.39])box(x+dx*w,y+h/2,z,.05,h+.018,w+.09,iron);
  }
  sign(2,x,y+h*.51,z+w*.5+.006,w*.5);
  sign(2,x+w*.5+.006,y+h*.51,z,w*.5,half);
 }
 if(garage){
  sign(0,-2.72,.59,.98,.79,half);
  sign(3,2.93,2.2,-2.25,1.07,-half);
  if(occupied<=8)sign(1,-1.8,2.29,-3.04,.68);
  if(occupied<=6)sign(0,.6,1.46,-3.08,.54);
  if(occupied<=1)crate(-.62,.22,-3.36,.71);
  if(occupied<=11)crate(1.75,1.94,-3.36,.74);
 }else{
  // Packing rails and empty pallets above the selectable cargo slots.
  for(const z of [-3.34,-1.12,1.1,3.32]){
   for(let j=0;j<3;j++){
    const y=5.23+j*.17;
    for(const side of [-1,1])box(-6,y,z+side*.77,1.68,.125,.106,wood);
    for(let i=0;i<6;i++)box(-6.73+i*.292,y+.077,z,.25,.034,1.8,wood);
   }
  }
  for(const z of [-4.5,-2.25,0,2.25,4.5]){
   box(-5.08,1.46,z,.024,.4,.31,iron);
   sign(2,-5.063,1.46,z,.26,half);
  }
  sign(1,6.51,3.98,-11.97,1.38);
  for(const [x,z,n] of [[-5.65,5.26,2],[-4.36,5.1,1],[-5.8,-6,3],[-4.5,-6,2],[5.3,-7,2],[4,-7.2,1]]){
   for(let i=0;i<n;i++)sign(2,x,i*.99+.49,z+.614,.52);
  }
  for(let i=0;i<10;i++){
   const coil=new T.Mesh(new T.TorusGeometry(.44,.042,8,36),wood);
   coil.position.set(-4.34,1.02+i*.078,5.1);coil.rotation.x=half;scene.add(coil);
  }
  // Mooring rope hanging from the end of the rack.
  for(let i=0;i<6;i++){
   const rope=new T.Mesh(new T.TorusGeometry(.32,.036,10,40),wood);
   rope.scale.y=1.75;rope.position.set(-5.3,2.7,4.62+i*.07);scene.add(rope);
  }
 }
}
