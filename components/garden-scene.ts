import {roomLamp} from "./room-lamp";
import {overlap,type Rect} from "@/lib/room-layout";
import {dryingRack,type RackState} from "./garden-rack";
import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {createClient} from "@/lib/supabase/client";
import {duration} from "@/lib/game";

function gardenMaps(){
 const loader=new T.TextureLoader();
 const oak=loader.load("/art/waterfront/boards.jpg");
 oak.colorSpace=T.SRGBColorSpace;oak.wrapS=oak.wrapT=T.RepeatWrapping;oak.anisotropy=4;
 function load(name:string){
  const map=loader.load("/art/garden/"+name+".webp");
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;
  if(name!=="relief")map.colorSpace=T.SRGBColorSpace;
  return map;
 }
 return {oak,blade:load("blade"),terra:load("terra"),patina:load("patina"),linen:load("linen"),relief:load("relief")};
}

function dressGardenMesh(mesh:T.Mesh,maps:ReturnType<typeof gardenMaps>){
 const mat=mesh.material as T.MeshStandardMaterial;
 const leaf=mat.name.startsWith("Jade");
 mesh.receiveShadow=true;
 mat.envMapIntensity=.55;
 if(leaf||mat.name==="Silk"||mat.name==="Copper tips")mat.side=T.DoubleSide;
 if(mat.name==="Silk")mat.emissive.setRGB(.14,.16,.065);
 if(mat.name.startsWith("Calyx")){
  mat.bumpMap=maps.relief;mat.bumpScale=.0008;mat.roughness=.76;
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`
    #include <color_fragment>
    float grain=texture2D(bumpMap,vBumpMapUv).r;
    float frost=smoothstep(.57,.665,grain);
    float mottle=texture2D(bumpMap,vBumpMapUv*.12).r;
    diffuseColor.rgb=mix(diffuseColor.rgb*(.33+grain*mottle*2.7),vec3(.69,.75,.49),frost*.86);
   `);
  };
  return;
 }
 if(!mesh.geometry.hasAttribute("uv"))return;
 const cloth=mat.name==="Jute";
 if(mat.name==="RackOak"){
  mat.color.setRGB(.97,.84,.69);mat.map=maps.oak;
  const geom=mesh.geometry as T.BufferGeometry;
  const pos=geom.getAttribute("position"),uv=[];
  for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)+pos.getZ(i),pos.getY(i)+.33*pos.getZ(i));
  geom.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
 }
 if(mat.name==="Ivory"){mat.bumpMap=maps.linen;mat.bumpScale=.0004;return;}
 if(leaf)mat.map=maps.blade;
 else if(cloth)mat.map=maps.linen;
 else if(mat.name==="Kiln fired"||mat.name==="Ochre")mat.map=maps.terra;
 else if(mat.name==="Enamel")mat.map=maps.patina;
 mat.bumpMap=leaf?maps.blade:cloth?maps.linen:maps.relief;
 mat.bumpScale=leaf?.00025:cloth?.0018:.00085;
 mat.roughnessMap=maps.relief;
 mat.roughness=leaf?1:mat.metalness>.25?.63:1;
}

import {condition,gardenVariants,sizePlant} from './garden-variants';
type Slot={rotation?:number;height:number;spread:number;buds:number;picked:number;stage:number;token:string;ready:string;x:number;z:number};
export type PotControls={command:(key:string)=>void};
export type PotHint={lamp?:boolean;rack?:boolean;rackFree?:boolean;pickup?:boolean;budding?:boolean;label:string;placing:boolean;target:boolean;free:boolean};
const actions=["place","fill","plant","water","water","harvest"];
const labels=["Place pot","Add soil","Plant seed","Water seedling","Water plant","Pick bud"];

export function roomPots(scene:T.Scene,eye:T.PerspectiveCamera,garage:boolean,id:string,hint:(v:PotHint)=>void,aim:()=>void,occupied:(b:Rect)=>boolean,refresh:()=>void){
 const root=new T.Group();root.name="Property pots";scene.add(root);
 let slots:Slot[]=[],model:T.Group|undefined,disposed=false,busy=false,placing=-1,target=-1,offset=0;
 let rotation=0,x=0,z=0,valid=false,last="",notice="",until=0;
 const pots:T.Group[]=[],plants:T.Group[]=[];
 const variants=gardenVariants();
 let bud=-1,manual=-1,previous=-1;
 const marker=new T.Mesh(new T.RingGeometry(.084,.088,48),new T.MeshBasicMaterial({color:0xffdd94,transparent:true,opacity:.9,depthTest:false,depthWrite:false}));
 marker.visible=false;marker.renderOrder=20;root.add(marker);
 const point=new T.Vector3(),delta=new T.Vector3();
 function center(flower:T.Object3D){return flower.localToWorld(point.set(0,.135,0));}
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const maps=gardenMaps();
 let rack:ReturnType<typeof dryingRack>|undefined,rackState:RackState|undefined,atRack=false;
 const rackPreview=new T.Group();root.add(rackPreview);
 function sideways(){return (rackState?.rotation??1)%2===0;}
 function intersects(b:Rect){
  return (!!rack?.group.visible&&overlap(b,{x:rack.group.position.x,z:rack.group.position.z,w:sideways()? .83:.25,d:sideways()? .25:.83}))||
   slots.some(s=>s.stage&&overlap(b,{x:s.x/100,z:s.z/100,w:.31,d:.31}));
 }
 const scissors=new T.Group();scissors.visible=false;root.add(scissors);
 const cutPoint=new T.Vector3();
 let cutTime=-5000;
 const green=new T.MeshBasicMaterial({color:0x9fe0bb,transparent:true,opacity:.58,depthWrite:false});
 const ghost=new T.Group();root.add(ghost);
 const ring=new T.Mesh(new T.RingGeometry(.34,.36,64),green);
 ring.rotation.x=-Math.PI/2;ring.position.y=.012;ghost.add(ring);
 const tex=document.createElement("canvas");tex.width=tex.height=128;
 const ctx=tex.getContext("2d")!,gradient=ctx.createRadialGradient(64,64,29,64,64,64);
 gradient.addColorStop(0,"#000e");gradient.addColorStop(.52,"#0006");gradient.addColorStop(1,"#0000");
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
 const shadow=new T.Mesh(new T.PlaneGeometry(1.12,1.12),new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.009;
 const water=new T.MeshBasicMaterial({color:0x94dafe}),dirt=new T.MeshBasicMaterial({color:0x643a20});
 const drops=new T.InstancedMesh(new T.SphereGeometry(.012,6,5),water,54);
 drops.frustumCulled=false;drops.visible=false;root.add(drops);
 const tools=new T.Group();root.add(tools);
 let animation="",active=-1,start=0;
 function sync(){
  if(!model)return;
  if(rack){
   rack.group.rotation.y=(rackState?.rotation??(garage?1:3))*Math.PI/2;
   rack.group.visible=rackState?.x!=null;
   if(rackState?.x!=null)rack.group.position.set(rackState.x/100,0,rackState.z!/100);
  }
  slots.forEach((s,i)=>{
   if(!pots[i]){
    const pot=new T.Group();pot.scale.setScalar(.68);
    const plant=new T.Group();plants.push(plant);pot.add(plant);
    for(const node of model!.children)if(!["Can","Sack"].includes(node.name)){
     const parent=node.name==="Bloom"||node.name.startsWith("Growth")?plant:pot;
     parent.add(node.clone());
    }
    pot.add(shadow.clone());root.add(pot);pots.push(pot);
   }
   const pot=pots[i];pot.visible=s.stage>0;pot.position.set(s.x/100,0,s.z/100);
   pot.rotation.y=(s.rotation??0)*Math.PI/2;
   for(const node of [...pot.children,...plants[i].children]){
    const threshold:Record<string,number>={Soil:2,Growth0:3,Growth1:4,Growth2:5,Bloom:5};
    node.visible=s.stage>=(threshold[node.name]??1);
    node.position.y=node.name===""?.009:0;
    node.scale.setScalar(1);
   }
   sizePlant(plants[i],s.height,s.spread);
  });
 }
 function cue(detail:string){window.dispatchEvent(new CustomEvent("blackwater:cue",{detail}));}
 function tell(msg:string){notice=msg;until=performance.now()+2600;}
 async function request(action="read",i=-1){
  if(busy||disposed)return;
  busy=true;
  try{
   const {data,error}=await createClient().rpc("property_garden",{p_building:id,p_action:action,p_slot:i+1,p_token:i<0?rackState?.token??null:slots[i]?.token??null,p_x:x,p_z:z,p_rotation:rotation,p_bud:action==='harvest'?bud:null});
   if(disposed)return;
   if(error||data?.error||!data?.slots){if(action!=="read"){placing=-1;setTimeout(()=>void request(),100);}
    if(action!=="read")cue("blocked");
    if(action!=="read")tell(data?.error||"Could not save. Check the pot again.");return;}
   rackState=data.rack;slots=data.slots;offset=Date.parse(data.now)-Date.now();sync();
   if(action!=="read"){
    placing=-1;active=i;start=performance.now();animation=i<0||action==="take-pot"?"":action;
    cue(action);refresh();
    if(action==="take-rack"||action==="take-pot")tell("Returned to inventory");
    window.dispatchEvent(new Event("blackwater:game"));
    if(action==="pack")tell("Packed 8 sealed packets");
    if(action==="unpack")tell("Returned 8 packets and your empty bag");
    if(action==="bag")tell("Bagged bud added to inventory");
    if(action==="harvest"){
     cutTime=start;cutPoint.copy(marker.position);
     animation="";manual=-1;
     if(slots[i].stage===1)tell("Last bud collected · Pot empty");
    }
   }
  }catch{if(action!=="read")tell("Connection interrupted. Check the pot again.");}
  finally{busy=false;}
 }
 void request();
 const poll=setInterval(()=>{if(!document.hidden&&!animation&&placing<0)void request();},20000);
 function disposeMeshes(obj:T.Object3D){obj.traverse(n=>{if(n instanceof T.Mesh){n.geometry.dispose();n.material.dispose();}});}
 const loader=new GLTFLoader();
 Promise.all([loader.loadAsync("/art/garden.glb"),loader.loadAsync("/art/garden/flowers.glb"),loader.loadAsync("/art/garden/drying-rack.glb"),loader.loadAsync("/art/garden/scissors.glb")]).then(([{scene:asset},{scene:flowers},{scene:rackAsset},{scene:shears}])=>{
  asset.getObjectByName("Bloom")!.add(...flowers.children);
  if(disposed){disposeMeshes(asset);disposeMeshes(rackAsset);disposeMeshes(shears);return;}
  model=asset;
  asset.traverse(n=>{if(n instanceof T.Mesh){
   dressGardenMesh(n,maps);
  }});
  rackAsset.traverse(n=>{if(n instanceof T.Mesh){n.receiveShadow=true;n.material.envMapIntensity=.4;}});
  rack=dryingRack(rackAsset,asset.getObjectByName("Bloom")!,garage);
  root.add(rack.group);
  const frame=rack.group.children[0].clone();
  frame.traverse(n=>{if(n instanceof T.Mesh)n.material=green;});
  rackPreview.add(frame);rackPreview.rotation.y=rack.group.rotation.y;
  scissors.add(...shears.children);
  const preview=asset.getObjectByName("Pot")!.clone();preview.scale.setScalar(.68);
  preview.traverse(n=>{if(n instanceof T.Mesh)n.material=green;});ghost.add(preview);
  for(const name of ["Can","Sack"])tools.add(asset.getObjectByName(name)!.clone());
  sync();
 }).catch(()=>tell("Pot artwork unavailable"));
 const lamp=roomLamp(scene,eye,garage,id,aim,tell,refresh);
 function command(key:string){
  until=0;
  if(placing<0&&lamp.command(key))return;
  if(key==="Escape"){if(placing>=0)cue("cancel");placing=-1;return;}
  if(key.startsWith("hold:")){
   placing=-1;
   key=key.slice(5);
   if(key!=="plant-pot"&&key!=="drying-rack")return;
  }
  if(busy||animation){tell("Wait for the current action to finish");return;}
  if(!model||!slots.length){tell("Pots unavailable");void request();return;}
  if(placing>=0&&key==="KeyR"){rotation=(rotation+1)%4;valid=false;cue("slot");return;}
  if(placing>=0&&key!=="KeyE")return;
  if(key==="KeyG"){
   if(atRack)void request("take-rack");
   else if(target>=0&&slots[target].stage===1)void request("take-pot",target);
   return;
  }
  if(key==="drying-rack")key="KeyR";
  if(key==="KeyR"||key==="KeyM"&&atRack){
   if(key==="KeyR"&&rackState?.x!=null){tell("Aim at your rack and press M to move it");return;}
   placing=slots.length;rotation=rackState?.rotation??(garage?1:3);valid=false;cue("preview");return;
  }
  if(key==="plant-pot")key="KeyP";
  if(key==="soil"||key==="blackwater-seed"){
   const fill=key==="soil";
   if(target<0||atRack||slots[target].stage!==(fill?1:2)){
    tell(fill?"Aim at an empty pot":"Aim at a pot filled with soil");return;
   }
   void request(fill?"fill":"plant",target);return;
  }
  if(["pack","unpack"].includes(key)){void request(key);return;}
  if(key==="KeyB"&&target>=0&&bud>=0){
   for(let k=1;k<=slots[target].buds;k++){
    const next=(bud+k)%slots[target].buds;
    if(!(slots[target].picked&(1<<next))){manual=bud=next;cue("slot");break;}
   }
   return;
  }
  if(key==="KeyP"||key==="KeyM"){
   placing=key==="KeyM"?target:slots.findIndex(s=>!s.stage);
   if(placing>=0){rotation=slots[placing].rotation??0;valid=false;cue("preview");}else tell("All pot spaces are in use");
  }else if(key==="KeyE"){
   if(placing>=0&&!valid)update(performance.now());
   if(placing>=0&&!valid){cue("blocked");return;}
   if(placing===slots.length){if(valid)void request(rackState?.x!=null?"move-rack":"place-rack");}
   else if(placing>=0){if(valid)void request(slots[placing].stage?"move":"place",placing);}
   else if(atRack&&rackState){
    const ready=Date.parse(rackState.started[0])+300000<=Date.now()+offset;
    if(ready||rackState.started.length<8)void request(ready?"bag":"hang");
   }
   else if(target>=0){
    const s=slots[target],now=Date.now()+offset,state=condition(s,now);
    if(state)void request(state===3?"clear":"revive",target);
    else if((s.stage!==5||bud>=0)&&Date.parse(s.ready)<=now)void request(actions[s.stage],target);
   }
  }
 }
 const direction=new T.Vector3(),temp=new T.Object3D(),tip=new T.Vector3();
 function update(now:number){
  const p=eye.position;
  eye.getWorldDirection(direction);
  const frame=placing>=0&&placing===slots.length;
  const horizontal=Math.hypot(direction.x,direction.z)||1;
  const wide=frame&&rotation%2===0;
  const reach=direction.y>-.45?1.7:T.MathUtils.clamp(p.y*horizontal/-direction.y,frame?1.06:.58,3.35);
  const width=garage?(wide?174:frame?230:224):(wide?654:frame?710:705);
  const depth=garage?(wide?360:frame?300:355):(wide?1160:frame?1100:1150);
  x=T.MathUtils.clamp(Math.round((p.x+direction.x*reach/horizontal)*100),-width,width);
  z=T.MathUtils.clamp(Math.round((p.z+direction.z*reach/horizontal)*100),-depth,depth);
  const dx=Math.abs(x-p.x*100),dz=Math.abs(z-p.z*100);
  const box={x:x/100,z:z/100,w:wide ? .83:frame ? .25 : .31,d:wide ? .25:frame ? .83 : .31};
  let reason="";
  if(placing>=0){
   if(frame?dx<(wide?96:50)&&dz<(wide?50:96):Math.hypot(dx,dz)<54)reason="Step back";
   else if((garage?z>200:Math.abs(z)>880)&&Math.abs(x)<(garage?85:125))reason="Keep the entrance clear";
   else if(occupied(box))reason="Furniture in the way";
   else if(!frame&&rackState?.x!=null&&Math.abs(rackState.x-x)<(sideways()?120:65)&&Math.abs(rackState.z!-z)<(sideways()?65:120))reason="Too close to the rack";
   else if(slots.some((s,i)=>s.stage&&i!==placing&&(frame?Math.abs(s.x-x)<(wide?120:65)&&Math.abs(s.z-z)<(wide?65:120):Math.hypot(s.x-x,s.z-z)<70)))reason="Too close to another pot";
  }
  valid=placing>=0&&!reason;
  rackPreview.rotation.y=ghost.rotation.y=rotation*Math.PI/2;
  rackPreview.visible=frame;rackPreview.position.set(x/100,0,z/100);
  ghost.visible=placing>=0&&!frame;ghost.position.set(x/100,0,z/100);green.color.set(valid?0x9fe0bb:0xff6253);
  target=-1;let best=2.15;
  const clock=Date.now()+offset;
  pots.forEach((o,i)=>{
   if(!o.visible)return;
   const dx=o.position.x-p.x,dz=o.position.z-p.z,d=Math.hypot(dx,dz);
   const dot=(dx*direction.x+dz*direction.z)/(d*Math.hypot(direction.x,direction.z)||1);
   if(d<best&&dot>.84){target=i;best=d;}
   const stage=slots[i].stage,state=condition(slots[i],clock);
   variants.pose(plants[i],state);
   if(stage===5)o.getObjectByName("Bloom")!.visible=state!==3;
   if(stage>=4){
    const fraction=T.MathUtils.clamp(1-(Date.parse(slots[i].ready)-clock)/(stage===4?180000:300000),0,1);
    const section=o.getObjectByName(stage===4?"Growth1":"Growth2")!;
    const scale=.24+.76*T.MathUtils.smoothstep(fraction,0,stage===4?1:.72);
    section.scale.setScalar(scale);
    const anchor=stage===4?1.065:1.445;
    section.position.y=anchor*(1-scale);
    if(stage===5){
     const top=o.getObjectByName("Bloom")!;
     top.scale.copy(section.scale);top.position.y=section.position.y;
    }
   }
   if(stage===5){
    const progress=T.MathUtils.clamp(1-(Date.parse(slots[i].ready)-Date.now()-offset)/300000,0,1);
    const bloom=o.getObjectByName("Bloom");
    if(bloom)for(const flower of bloom.children){
     if(!flower.name.startsWith("Flower"))continue;
     flower.visible=Number(flower.name.slice(6))<slots[i].buds&&!(slots[i].picked&(1<<Number(flower.name.slice(6))));
     const size=.21+.79*T.MathUtils.smoothstep(progress,0,1);
     flower.scale.set(size,size**.76,size);
    }
   }
   if(!reduced&&state!==3)for(const child of plants[i].children)if(child.name.startsWith("Growth"))child.rotation.y=.035*Math.sin(now*.0016+i+Number(child.name.slice(-1)));
  });
  atRack=false;
  let rackLabel="";
  if(rack?.group.visible&&rackState){
   const times=rackState.started;
   rack.update(times,clock,reduced);
   delta.copy(rack.group.position).sub(p);delta.y=0;
   const dist=delta.length();
   if(placing<0&&dist<2.15&&delta.normalize().dot(direction)/horizontal>.65&&(target<0||dist<best)){
    atRack=true;target=-1;
    const wait=Math.ceil((Date.parse(times[0])+300000-clock)/1000);
    rackLabel=wait<=0?"Bag dried bud":(times.length===8?"Rack full":"Hang bud")+" · "+times.length+"/8"+(wait>0?" · "+duration(wait):"");
   }
  }
  const snip=(now-cutTime)/630;
  scissors.visible=!reduced&&snip>=0&&snip<1;
  if(scissors.visible){
   scissors.position.copy(cutPoint);scissors.quaternion.copy(eye.quaternion);
   scissors.translateX(.18-.1*Math.sin(snip*Math.PI));scissors.translateZ(.09);
   scissors.rotateX(Math.PI/2);scissors.rotateY(1.15);
   scissors.children.forEach((blade,i)=>blade.rotation.y=(i?1:-1)*.17*Math.sin(Math.PI*snip));
  }
  if(target!==previous){manual=-1;previous=target;}
  marker.visible=false;bud=-1;
  const ripe=target>=0&&placing<0&&slots[target].stage===5&&!condition(slots[target],clock)&&Date.parse(slots[target].ready)<=Date.now()+offset&&!animation;
  if(ripe){
   const bloom=pots[target].getObjectByName("Bloom")!;
   let score=-Infinity;
   for(const flower of bloom.children){
    if(!flower.visible||!flower.name.startsWith("Flower"))continue;
    const index=Number(flower.name.slice(6));
    delta.copy(center(flower)).sub(p);
    const alignment=delta.normalize().dot(direction);
    if(index===manual||alignment>score){
     score=index===manual?2:alignment;bud=index;
     marker.position.copy(point);
    }
   }
   marker.visible=bud>=0;
   marker.quaternion.copy(eye.quaternion);
  }
  const t=reduced?1:Math.min(1,(now-start)/1550);
  tools.visible=drops.visible=false;
  if(animation&&pots[active]){
   const pot=pots[active],lift=Math.sin(t*Math.PI),fill=animation==="fill";
   if(fill||animation==="water"||animation==="revive"){
    tools.visible=t<1;tools.position.copy(pot.position);tools.rotation.y=eye.rotation.y;
    const tool=tools.children[fill?1:0];tool.visible=true;tools.children[fill?0:1].visible=false;
    tool.scale.setScalar(.63);tool.position.set((fill?-1:1)*(.95-.32*lift),.52+.25*lift,-.1-(1-lift)*1.3);
    tool.rotation.z=(fill?-1.12:.7)*lift;
    drops.visible=t>.24&&t<.8;drops.material=fill?dirt:water;
    tip.set(fill?0:-.82,fill?.73:.65,0);tool.localToWorld(tip);
    for(let i=0;i<drops.count;i++){
     const f=(t*5+i*.618)%1;
     temp.position.set(T.MathUtils.lerp(tip.x,pot.position.x+.13*Math.cos(i),f),T.MathUtils.lerp(tip.y,.47,f*f),T.MathUtils.lerp(tip.z,pot.position.z+.13*Math.sin(i),f));
     temp.updateMatrix();drops.setMatrixAt(i,temp.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
    if(fill)pot.getObjectByName("Soil")!.position.y=-.33*(1-t);
   }
   if(animation==="place"||animation==="move")pot.position.y=.26*(1-t)**3;
   for(const node of plants[active].children){
    const level=["Growth0","Growth1","Growth2","Bloom"].indexOf(node.name);
    if(level<0)continue;
    if(slots[active].stage===3+Math.min(level,2)&&(animation==="plant"||animation==="water")){
     const v=t*(level===0?1:.24);
     node.visible=true;node.scale.setScalar(Math.max(.001,v));node.position.y=(.685+.38*Math.min(level,2))*(1-v);
    }
   }
   if(t>=1){animation="";sync();}
  }
  const s=slots[target],left=s?Math.max(0,Math.ceil((Date.parse(s.ready)-Date.now()-offset)/1000)):0;
  const care=s?["","Thirsty · Water","Dying · Water now","Clear dead plant"][condition(s,clock)]:"";
  const label=now<until?notice:animation?"":placing>=0?(valid?(frame?"Place here · Drying rack":"Place here · Pot"):reason)+" · "+rotation*90+"°":rackLabel?rackLabel:care?care:s&&bud>=0?"Pick bud "+(bud+1)+" · "+(s.buds-s.picked.toString(2).replaceAll("0","").length)+" left":s?labels[s.stage]+(left?" · "+duration(left):""):"";
  const state=lamp.update(now,placing<0&&!animation)??{label,rack:atRack,rackFree:!!rack&&!!rackState&&rackState.x==null,pickup:atRack?!rackState?.started.length:s?.stage===1,budding:bud>=0&&!atRack,placing:placing>=0,target:(atRack||target>=0)&&placing<0,free:!!model&&slots.some(s=>!s.stage)};
  const str=JSON.stringify(state);if(str!==last){last=str;hint(state);}
 }
 return {lampVolume:lamp.volume,command,update,intersects,blocked:(x:number,z:number)=>(!!rack?.group.visible&&Math.abs(x-rack.group.position.x)<(sideways()? .94:.49)&&Math.abs(z-rack.group.position.z)<(sideways()? .49:.94))||slots.some(s=>s.stage&&Math.hypot(x-s.x/100,z-s.z/100)<.44),
 dispose(){lamp.dispose();disposed=true;clearInterval(poll);scene.remove(root);plants.forEach(p=>variants.pose(p,0));variants.dispose();disposeMeshes(root);Object.values(maps).forEach(map=>map.dispose());shadow.material.map?.dispose();shadow.material.dispose();shadow.geometry.dispose();drops.dispose();water.dispose();dirt.dispose();}};
}
