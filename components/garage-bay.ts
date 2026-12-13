import * as T from "three";

type Box=(x:number,y:number,z:number,w:number,h:number,d:number,m:number|T.Material,angle?:number)=>void;

// The centre bay previews the first stored vehicle. The register lists every car.
export function garageBay(scene:T.Scene,box:Box,steel:T.Material,light:T.Material,vehicle?:string){
 const rubber=new T.MeshStandardMaterial({color:0x151619,roughness:.92});
 const enamel=new T.MeshStandardMaterial({color:0x8c2820,roughness:.36,metalness:.27});
 const nickel=new T.MeshStandardMaterial({color:0xbdb7a1,metalness:.52,roughness:.24});
 const ochre=0xc58a44;
 function cylinder(x:number,y:number,z:number,r:number,length:number,mat:T.Material,axis:"x"|"y"|"z"="y"){
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,length,24),mat);
  mesh.position.set(x,y,z);
  if(axis==="x")mesh.rotation.z=Math.PI/2;
  if(axis==="z")mesh.rotation.x=Math.PI/2;
  mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
 }
 function plaque(title:string,x:number,y:number,z:number,w:number,h:number){
  const c=document.createElement("canvas");c.width=1024;c.height=192;
  const g=c.getContext("2d")!;
  g.fillStyle="#132027";g.fillRect(0,0,1024,192);
  g.strokeStyle="#b58344";g.lineWidth=7;g.strokeRect(10,10,1004,172);
  g.fillStyle="#efcb92";g.font="bold 100px Georgia";g.textAlign="center";g.fillText(title.toUpperCase(),512,130,950);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  mesh.position.set(x,y,z);scene.add(mesh);
 }
 // Riveted service gantry and suspended inspection lights.
 for(const side of [-1,1]){
  const x=side*1.78;
  box(x,1.98,-2.6,.24,3.96,.32,enamel);
  box(x,.15,-2.6,.52,.3,.62,steel);
  box(x,1.4,-2.41,.14,2.4,.07,nickel);
  box(x,.57,-2.38,.29,.48,.12,steel);
  box(x,.74,-2.3,.14,.07,.05,light);
  box(side*.87,.065,-2.6,.45,.12,5.75,steel);
  for(let i=0;i<20;i++)box(side*.87,.135,i*.28-5.26,.42,.015,.045,ochre);
  box(side*1.21,3.75,-2.6,.19,.09,4,light);
  box(side*1.21,3.86,-2.6,.32,.13,4.14,steel);
  // Wall cabinets and spares along the back of the shop.
  box(side*5.25,.78,-9.6,2.42,1.56,1,enamel);
  for(let i=0;i<6;i++){
   box(side*5.25,.18+i*.23,-9.07,2.29,.21,.08,steel);
   box(side*5.25,.22+i*.23,-9,1.75,.035,.07,nickel);
  }
  for(let i=0;i<4;i++)cylinder(side*5.52,1.71+i*.27,-9.62,.49,.25,rubber);
  plaque(side===1?"PARTS & SERVICE":"BLACKWATER TYRES",side*5.25,2.93,-9.52,3,.54);
  for(let i=0;i<3;i++){
   const px=side*(4.4+i*.98);
   cylinder(px,.61,8,.45,1.2,i===1?enamel:steel);
   for(const y of [.08,.44,.84,1.2])cylinder(px,y,8,.466,.04,nickel);
  }
 }
 box(0,4,-2.6,3.86,.42,.4,enamel);
 plaque("MOTOR WORKS  ·  01",0,4,-2.38,3.2,.56);
 box(0,.01,1.05,3.8,.015,.09,ochre);
 // Ribbed steel rolling doors.
 for(const side of [-1,1]){
  for(let i=0;i<23;i++)box(0,.12+i*.175,side*11.39,6,.162,.09,steel);
  box(0,.24,side*11.29,5.96,.18,.12,ochre);
 }
 plaque("EXIT",0,2.1,-11.3,1.1,.32);
 if(!vehicle)return;
 const paint=new T.MeshStandardMaterial({color:0x193631,metalness:.38,roughness:.22});
 const glass=new T.MeshStandardMaterial({color:0x293d4b,roughness:.15,metalness:.5});
 // Coach body, running boards, upright grille and whitewall tyres.
 box(0,.74,-2.58,1.76,.66,4.62,paint);
 box(0,1.3,-3.22,1.78,1.12,2.62,paint);
 box(0,1.92,-3.22,1.89,.16,2.8,rubber);
 box(0,1.05,-1.15,1.41,.54,1.75,paint);
 box(0,1.55,-1.89,1.58,.54,.07,glass);
 box(0,1.55,-1.84,.045,.58,.04,nickel);
 box(0,1.55,-4.55,1.5,.51,.05,glass);
 box(0,.91,-.21,1,.91,.12,nickel);
 for(let i=-7;i<=7;i++)box(i*.059,.91,-.14,.033,.79,.035,rubber);
 box(0,.46,-.045,2.16,.135,.16,nickel);
 plaque(vehicle,0,.47,.045,1.04,.2);
 for(const side of [-1,1]){
  box(side*.98,.42,-2.53,.39,.09,3.34,rubber);
  for(const z of [-2.57,-3.85]){
   box(side*.9,1.55,z,.05,.54,1.12,glass);
   box(side*.93,1.23,z,.04,.04,1.26,nickel);
   box(side*.93,1.1,z-.36,.07,.05,.2,nickel);
  }
  cylinder(side*.76,1.08,-.29,.2,.26,nickel,"z");
  cylinder(side*.76,1.08,-.15,.16,.03,light,"z");
  for(const z of [-1,-4.16]){
   box(side*.96,1.07,z,.44,.11,1.26,paint);
   cylinder(side*.96,.59,z,.45,.32,rubber,"x");
   cylinder(side*1.13,.59,z,.342,.035,nickel,"x");
   cylinder(side*1.16,.59,z,.26,.045,paint,"x");
   cylinder(side*1.2,.59,z,.14,.06,nickel,"x");
  }
 }
}
