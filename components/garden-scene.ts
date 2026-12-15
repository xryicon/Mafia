import * as T from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {createClient} from "@/lib/supabase/client";
import {duration} from "@/lib/game";

function gardenMaps(){
 const loader=new T.TextureLoader();
 function load(name:string){
  const map=loader.load("/art/garden/"+name+".webp");
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;
  if(name!=="relief")map.colorSpace=T.SRGBColorSpace;
  return map;
 }
 return {blade:load("blade"),terra:load("terra"),patina:load("patina"),linen:load("linen"),relief:load("relief")};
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
 if(leaf)mat.map=maps.blade;
 else if(cloth)mat.map=maps.linen;
 else if(mat.name==="Kiln fired"||mat.name==="Ochre")mat.map=maps.terra;
 else if(mat.name==="Enamel")mat.map=maps.patina;
 mat.bumpMap=leaf?maps.blade:cloth?maps.linen:maps.relief;
 mat.bumpScale=leaf?.00025:cloth?.0018:.00085;
 mat.roughnessMap=maps.relief;
 mat.roughness=leaf?1:mat.metalness>.25?.63:1;
}

type Slot={picked:number;stage:number;token:string;ready:string;x:number;z:number};
export type PotControls={command:(key:string)=>void};
export type PotHint={budding?:boolean;label:string;placing:boolean;target:boolean;free:boolean};
const actions=["place","fill","plant","water","water","harvest"];
const labels=["Place pot","Add soil · $25","Plant seed","Water seedling","Water plant","Pick bud"];

export function roomPots(scene:T.Scene,eye:T.PerspectiveCamera,garage:boolean,id:string,hint:(v:PotHint)=>void,aim:()=>void){
 const root=new T.Group();root.name="Property pots";scene.add(root);
 let slots:Slot[]=[],model:T.Group|undefined,disposed=false,busy=false,placing=-1,target=-1,offset=0;
 let x=0,z=0,valid=false,last="",notice="",until=0;
 const pots:T.Group[]=[];
 let bud=-1,manual=-1,previous=-1;
 const marker=new T.Mesh(new T.RingGeometry(.084,.088,48),new T.MeshBasicMaterial({color:0xffdd94,transparent:true,opacity:.9,depthTest:false,depthWrite:false}));
 marker.visible=false;marker.renderOrder=20;root.add(marker);
 const point=new T.Vector3(),delta=new T.Vector3();
 function center(flower:T.Object3D){return flower.localToWorld(point.set(0,.135,0));}
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const maps=gardenMaps();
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
  slots.forEach((s,i)=>{
   if(!pots[i]){
    const pot=new T.Group();pot.scale.setScalar(.68);
    for(const node of model!.children)if(!["Can","Sack"].includes(node.name))pot.add(node.clone());
    pot.add(shadow.clone());root.add(pot);pots.push(pot);
   }
   const pot=pots[i];pot.visible=s.stage>0;pot.position.set(s.x/100,0,s.z/100);
   pot.rotation.y=i*2.39;
   for(const node of pot.children){
    const threshold:Record<string,number>={Soil:2,Growth0:3,Growth1:4,Growth2:5,Bloom:5};
    node.visible=s.stage>=(threshold[node.name]??1);
    node.position.y=node.name===""?.009:0;
    node.scale.setScalar(1);
   }
  });
 }
 function tell(msg:string){notice=msg;until=performance.now()+2600;}
 async function request(action="read",i=-1){
  if(busy||disposed)return;
  busy=true;
  try{
   const {data,error}=await createClient().rpc("property_garden",{p_building:id,p_action:action,p_slot:i+1,p_token:slots[i]?.token??null,p_x:x,p_z:z,p_bud:action==='harvest'?bud:null});
   if(disposed)return;
   if(error||data?.error||!data?.slots){if(action!=="read"){placing=-1;setTimeout(()=>void request(),100);}
    if(action!=="read")tell(data?.error||"Could not save. Check the pot again.");return;}
   slots=data.slots;offset=Date.parse(data.now)-Date.now();sync();
   if(action!=="read"){
    placing=-1;active=i;start=performance.now();animation=action;
    window.dispatchEvent(new Event("blackwater:game"));
    if(action==="harvest"){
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
 Promise.all([loader.loadAsync("/art/garden.glb"),loader.loadAsync("/art/garden/flowers.glb")]).then(([{scene:asset},{scene:flowers}])=>{
  asset.getObjectByName("Bloom")!.add(...flowers.children);
  if(disposed){disposeMeshes(asset);return;}
  model=asset;
  asset.traverse(n=>{if(n instanceof T.Mesh){
   dressGardenMesh(n,maps);
  }});
  const preview=asset.getObjectByName("Pot")!.clone();preview.scale.setScalar(.68);
  preview.traverse(n=>{if(n instanceof T.Mesh)n.material=green;});ghost.add(preview);
  for(const name of ["Can","Sack"])tools.add(asset.getObjectByName(name)!.clone());
  sync();
 }).catch(()=>tell("Pot artwork unavailable"));
 function command(key:string){
  if(key==="Escape"){placing=-1;return;}
  if(busy||animation)return;
  if(!model||!slots.length){tell("Pots unavailable");void request();return;}
  if(key==="KeyB"&&target>=0&&bud>=0){
   for(let k=1;k<=8;k++){
    const next=(bud+k)%8;
    if(!(slots[target].picked&(1<<next))){manual=bud=next;break;}
   }
   return;
  }
  if(key==="KeyP"||key==="KeyM"){
   if(placing>=0){placing=-1;return;}
   placing=key==="KeyM"?target:slots.findIndex(s=>!s.stage);
   if(placing>=0){valid=false;aim();}else tell("No empty pots");
  }else if(key==="KeyE"){
   if(placing>=0){if(valid)void request(slots[placing].stage?"move":"place",placing);}
   else if(target>=0&&(slots[target].stage!==5||bud>=0)&&Date.parse(slots[target].ready)<=Date.now()+offset)void request(actions[slots[target].stage],target);
  }
 }
 const direction=new T.Vector3(),temp=new T.Object3D(),tip=new T.Vector3();
 function update(now:number){
  const p=eye.position;
  eye.getWorldDirection(direction);
  const reach=T.MathUtils.clamp(p.y/Math.max(.1,-direction.y),.85,3.8);
  x=Math.round((p.x+direction.x*reach)*100);z=Math.round((p.z+direction.z*reach)*100);
  const distance=Math.hypot(x-p.x*100,z-p.z*100);
  valid=direction.y<-.3&&distance>=65&&distance<=175&&
   (garage?x>=-145&&x<=90&&z>=-165&&z<=215:Math.abs(x)<=295&&Math.abs(z)<=850)&&
   slots.every((s,i)=>!s.stage||i===placing||Math.hypot(s.x-x,s.z-z)>=90);
  ghost.visible=placing>=0;ghost.position.set(x/100,0,z/100);green.color.set(valid?0x9fe0bb:0xff6253);
  target=-1;let best=1.95;
  const clock=Date.now()+offset;
  pots.forEach((o,i)=>{
   if(!o.visible)return;
   const dx=o.position.x-p.x,dz=o.position.z-p.z,d=Math.hypot(dx,dz);
   const dot=(dx*direction.x+dz*direction.z)/(d*Math.hypot(direction.x,direction.z)||1);
   if(d<best&&dot>.84){target=i;best=d;}
   const stage=slots[i].stage;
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
     flower.visible=!(slots[i].picked&(1<<Number(flower.name.slice(6))));
     const size=.21+.79*T.MathUtils.smoothstep(progress,0,1);
     flower.scale.set(size,size**.76,size);
    }
   }
   if(!reduced)for(const child of o.children)if(child.name.startsWith("Growth"))child.rotation.y=.035*Math.sin(now*.0016+i+Number(child.name.slice(-1)));
  });
  if(target!==previous){manual=-1;previous=target;}
  marker.visible=false;bud=-1;
  const ripe=target>=0&&placing<0&&slots[target].stage===5&&Date.parse(slots[target].ready)<=Date.now()+offset&&!animation;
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
   if(fill||animation==="water"){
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
   for(const node of pot.children){
    const level=["Growth0","Growth1","Growth2","Bloom"].indexOf(node.name);
    if(level<0)continue;
    if(slots[active].stage===3+Math.min(level,2)&&animation!=="move"){
     const v=t*(level===0?1:.24);
     node.visible=true;node.scale.setScalar(Math.max(.001,v));node.position.y=(.685+.38*Math.min(level,2))*(1-v);
    }
   }
   if(t>=1){animation="";sync();}
  }
  const s=slots[target],left=s?Math.max(0,Math.ceil((Date.parse(s.ready)-Date.now()-offset)/1000)):0;
  const label=now<until?notice:animation?"":placing>=0?valid?"Place here":"Choose clear floor":s&&bud>=0?"Pick bud "+(bud+1)+" · "+(8-s.picked.toString(2).replaceAll("0","").length)+" left":s?labels[s.stage]+(left?" · "+duration(left):""):"";
  const state={label,budding:bud>=0,placing:placing>=0,target:target>=0&&placing<0,free:!!model&&slots.some(s=>!s.stage)};
  const str=JSON.stringify(state);if(str!==last){last=str;hint(state);}
 }
 return {command,update,blocked:(x:number,z:number)=>slots.some(s=>s.stage&&Math.hypot(x-s.x/100,z-s.z/100)<.44),
 dispose(){disposed=true;clearInterval(poll);scene.remove(root);disposeMeshes(root);Object.values(maps).forEach(map=>map.dispose());shadow.material.map?.dispose();shadow.material.dispose();shadow.geometry.dispose();drops.dispose();water.dispose();dirt.dispose();}};
}
