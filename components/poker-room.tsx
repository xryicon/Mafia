import * as T from 'three';
import {useEffect,useRef} from 'react';

const denominations=[100,50,10];
function texture(size:number,draw:(ctx:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 draw(canvas.getContext('2d')!);
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;
 return map;
}

function chip(value:number,color:string){
 const face=texture(256,c=>{
  c.translate(128,128);
  c.fillStyle=color;c.fillRect(-128,-128,256,256);
  for(let i=0;i<8;i++){
   c.rotate(Math.PI/4);
   c.fillStyle='#ffefd5';c.fillRect(-16,-130,32,31);
   c.fillStyle='#ac8749';c.fillRect(-4,-130,8,31);
  }
  for(const radius of [119,98,84,75,68]){
   c.beginPath();c.arc(0,0,radius,0,Math.PI*2);
   c.strokeStyle='#e7c886';c.lineWidth=radius===84?5:2;
   c.setLineDash(radius===84?[6,6]:[]);c.stroke();
  }
  c.fillStyle='#fff4d8';c.textAlign='center';
  c.font="bold 17px Georgia";c.fillText("♠ BW ♠",0,-32);c.fillText("♦ ♣ ♦",0,46);c.font="bold 58px Georgia";c.fillText(String(value),0,24);
 });
 const side=texture(128,c=>{
  c.fillStyle=color;c.fillRect(0,0,128,128);
  for(let x=0;x<128;x+=16){
   c.fillStyle='#eee1c6';c.fillRect(x+6,0,4,128);
  }
  c.fillStyle='#0009';c.fillRect(0,106,128,22);
 });
 const top=new T.MeshStandardMaterial({map:face});
 return [new T.MeshStandardMaterial({map:side}),top,top];
}

function room(host:HTMLDivElement){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 host.appendChild(renderer.domElement);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,5000);
 camera.position.set(0,1400,1300);camera.lookAt(0,0,0);
 const key=new T.DirectionalLight(0xffebcc,2.1);
 key.position.set(-4,8,-3);
 scene.add(key,new T.HemisphereLight(0xfff5ec,0x927c74,1.65));
 const materials=denominations.map((v,i)=>chip(v,['#171622','#1658a3','#c12027'][i]));
 const disc=new T.CylinderGeometry(1,1,.29,48);
 const plane=new T.PlaneGeometry(5,4);
 const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#000f');g.addColorStop(.48,'#0009');g.addColorStop(1,'#0000');
  c.fillStyle=g;c.fillRect(0,0,128,128);
 })});
 const stacks=Array.from({length:3},()=>materials.map(mat=>{
  const group=new T.Group();scene.add(group);
  const shadow=new T.Mesh(plane,shade);
  shadow.rotation.x=-Math.PI/2;shadow.position.set(.32,0,.4);group.add(shadow);
  const pieces=Array.from({length:10},(_,i)=>{
   const piece=new T.Mesh(disc,mat);
   piece.position.set(Math.sin(i)*.04,.15+i*.29,0);
   piece.rotation.y=Math.PI/2+Math.sin(i*3.8)*.21;
   group.add(piece);return piece;
  });
  return {group,pieces};
 }));
 let counts:number[]=[];
 function render(){
  const {clientWidth:w,clientHeight:h}=host;
  if(!w||!h)return;
  camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;
  camera.updateProjectionMatrix();
  const radius=Math.min(24,w*.034);
  stacks.forEach((row,j)=>{
   let rest=counts[j]||0;
   let n=0;
   row.forEach(({group,pieces},i)=>{
    const amount=Math.floor(rest/denominations[i]);
    rest%=denominations[i];group.visible=amount>0;
    if(!amount)return;
    group.scale.setScalar(radius);
    group.position.set((j===1?1:-1)*(w*(w<650?.42:.335)-n*radius*(w<650?.44:2.08)),0,
      (h*([.84,.32,.54][j]-.5)+(w<650?(n-0.5)*radius*1.7:(n%2)*radius*.85))/.733);
    pieces.forEach((m,k)=>m.visible=k<amount);n++;
   });
  });
  renderer.render(scene,camera);
 }
 const observer=new ResizeObserver(()=>{
  renderer.setSize(host.clientWidth,host.clientHeight);render();
 });
 observer.observe(host);
 return {update(values:number[]){counts=values;render()},dispose(){
  observer.disconnect();disc.dispose();plane.dispose();shade.map?.dispose();shade.dispose();
  new Set(materials.flat()).forEach(m=>{m.map?.dispose();m.dispose()});
  renderer.dispose();renderer.domElement.remove();
 }};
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
