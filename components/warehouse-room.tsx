"use client";
import {useEffect,useRef,useState} from "react";
import {RoomInventory} from "./room-inventory";
import type {InventoryState,Store} from "@/lib/inventory";
import "./warehouse-room.css";
import {createClient} from "@/lib/supabase/client";
import {useRouter} from "next/navigation";
import dynamic from "next/dynamic";
import type {PotControls,PotHint} from "./garden-scene";
const RoomPanel=dynamic(()=>import("./warehouse-panel"),{loading:()=> <div role="status" className="wh-opening">Opening…</div>});
import {GameIcon} from "./game-icon";
import {money} from "@/lib/game";
import type {DistrictState} from "@/lib/districts";

import {RoomEditor} from "./room-editor";
import {original,readLayout,type PlacementControl,type RoomLayout} from "@/lib/room-layout";
export function WarehouseRoom({store,initial}:{store:Store;initial:InventoryState}){
 const player=initial.player_id;
 const [bag,setBag]=useState(initial),[stale,setStale]=useState(false);
 const request=useRef(0);
 async function refreshBag(){
  const id=++request.current;
  try{
   const r=await createClient().rpc("inventory_state",{p_offset:0});
   if(id!==request.current)return;
   if(r.error||!r.data)throw Error();
   setBag(r.data);setStale(false);
  }catch{if(id===request.current)setStale(true)}
 }
 const layoutKey="blackwater.room.v1."+player+"."+store.id;
 const [plan,setPlan]=useState<RoomLayout|null>(null);
 const live=useRef(original),resume=useRef(false);
 const [status,setStatus]=useState("Aim at the floor");
 const control=useRef<PlacementControl>({target:null,rotation:0,status:setStatus});
 const [moving,setMoving]=useState("");
 useEffect(()=>{live.current=readLayout(layoutKey);setPlan(live.current)},[layoutKey]);
 const stock=useRef<((used:number,capacity:number)=>void)|null>(null);
 const [used,setUsed]=useState(store.used);
 useEffect(()=>setUsed(store.used),[store.id,store.used]);
 const [menu,setMenu]=useState(false);
 const garage=store.building_type==="garage";
 const ref=useRef<HTMLCanvasElement>(null);
 const [progress,setProgress]=useState(0);
 useEffect(()=>{if(progress===1)stock.current?.(used,store.capacity)},[used,store.capacity,progress]);
 const [failed,setFailed]=useState(false);
 const pots=useRef<PotControls|null>(null);
 const [pot,setPot]=useState<PotHint>({label:"",placing:false,target:false,free:false});
 const [near,setNear]=useState("");
 const roomName=garage?"Garage":"Warehouse";
 const prompt=near==="Storage"?["inventory","Open Storage",used+" / "+store.capacity+" units"]:
  near==="Exit"?["arrow","Exit "+roomName.toLowerCase(),"Back to properties"]:
  near==="Install station"?["tools","Install station","Crafting unavailable"]:
  ["tools","Craft items","Crafting station"];
 const pose=useRef({x:0,z:garage?2.73:8.55,yaw:0,pitch:0});
 const [panel,setPanel]=useState(""),[locked,setLocked]=useState(false);
 const router=useRouter();
 const keys=useRef(new Set<string>());
 function resumeLook(){
  const canvas=ref.current;
  if(!canvas)return;
  canvas.focus({preventScroll:true});
  if(document.pointerLockElement||!canvas.requestPointerLock)return;
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{/* A canvas click can retry after a browser lock restriction. */}
 }
 function closePanel(){
  if(panel!=="Inventory")void refreshBag();
  setPanel("");
  if(resume.current)resumeLook();
  else ref.current?.focus({preventScroll:true});
  resume.current=false;
  if(panel==="Craft items")router.refresh();
 }
 function placementAction(key:string){
  const c=control.current;
  if(key==="KeyR"||key==="KeyM"){
   c.rotation=key==="KeyM"?0:(c.rotation+1)%4;
   c.target=null;
   if(key==="KeyM")setMoving(moving==="rack"?"bench":"rack");
   return;
  }
  if(key!=="Escape"){
   const target=c.target;
   if(!target||target.piece!==moving||target.reason)return;
   const next={...live.current,placed:{...live.current.placed,[target.piece]:target.spot}};
   try{localStorage.setItem(layoutKey,JSON.stringify(next))}
   catch{setStatus("Couldn’t save layout");return}
   live.current=next;
  }
  keys.current.clear();c.target=null;setMoving("");ref.current?.focus({preventScroll:true});
 }
 function move(){
  control.current.target=null;control.current.rotation=0;setStatus("Aim at the floor");
  const canvas=ref.current;
  if(canvas&&!document.pointerLockElement&&matchMedia("(pointer:fine)").matches){
   try{canvas.requestPointerLock()?.catch(()=>{})}catch{/* Touch controls remain available. */}
  }
  keys.current.clear();setMenu(false);setMoving(near==="Storage"?"rack":"bench");
 }
 function useObject(name:string){
  resume.current=!!ref.current&&document.pointerLockElement===ref.current;
  setMenu(false);
  keys.current.clear();
  if(ref.current&&document.pointerLockElement===ref.current)document.exitPointerLock();
  if(name==="Exit"){location.assign("/warehouses");return;}
  if(name==="Install station"){document.querySelector<HTMLButtonElement>(".wh-room .wh-install")?.click();return;}
  setPanel(name);
 }
 useEffect(()=>{
  const sync=()=>{const active=document.pointerLockElement===ref.current;setLocked(active);if(active)setMenu(false);};
  const action=(e:KeyboardEvent)=>{
   if(moving)return;
   if(e.key==="Escape")setMenu(false);
   if(!e.defaultPrevented&&progress===1&&!failed&&!panel&&!menu&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!document.querySelector("dialog[open]")&&
    (e.code==="KeyP"||e.code==="KeyL"&&pot.lamp&&pot.target||e.code==="KeyR"&&(pot.rackFree||pot.placing)||e.code==="KeyG"&&pot.pickup||e.code==="KeyB"&&pot.budding||e.code==="KeyM"&&pot.target||e.code==="Escape"&&pot.placing||e.code==="KeyE"&&(pot.placing||pot.target||pot.label))){
    e.preventDefault();pots.current?.command(e.code);return;
   }
   if(!pot.placing&&e.code==="KeyM"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!panel&&progress===1&&!failed&&!document.querySelector("dialog[open]")){
    e.preventDefault();move();return;
   }
   if(e.defaultPrevented||menu||progress<1||failed||e.code!=="KeyE"||e.repeat||!near||panel||e.ctrlKey||e.altKey||e.metaKey||document.querySelector("dialog[open]"))return;
   e.preventDefault();useObject(near);
  };
  document.addEventListener("pointerlockchange",sync);window.addEventListener("keydown",action);
  return ()=>{document.removeEventListener("pointerlockchange",sync);window.removeEventListener("keydown",action);};
 },[near,pot,panel,menu,progress,failed,moving]);
 useEffect(()=>{
  if(!plan)return;
  let disposed=false,stop:(()=>void)|undefined;
  const input=keys.current;
  const report=(value:number)=>{if(!disposed)setProgress(value);};
  setNear("");setProgress(0);setFailed(false);
  import("./warehouse-scene").then(async ({startRoom,loadInterior})=>{
   const building=await loadInterior(store,report,live.current);
   if(disposed||!ref.current)return;
   stock.current=building.setStock;
   stop=startRoom(ref.current,store,input,setNear,pose.current,building,report,live,control.current,pots,setPot,refreshBag);
  }).catch(()=>{if(!disposed)setFailed(true);});
  return ()=>{disposed=true;stock.current=null;stop?.();input.clear();};
 },[store.id,store.building_type,store.station_space,plan]);
 useEffect(()=>{
  const check=()=>{
   if(store.lease&&Date.parse(store.lease.ends_at)<=Date.now())location.replace("/warehouses");
  };
  const timer=setInterval(check,1000);
  const restore=(event:PageTransitionEvent)=>{if(event.persisted)location.reload();};
  window.addEventListener("pageshow",restore);
  return ()=>{clearInterval(timer);window.removeEventListener("pageshow",restore);};
 },[store.lease?.ends_at]);

 return <><main className={"wh-room"+(garage?" wh-garage":"")}>
  <canvas onContextMenu={e=>e.preventDefault()} data-moving={moving||undefined} tabIndex={0} onPointerDownCapture={e=>{
    if(moving&&e.pointerType==="mouse"&&document.pointerLockElement===e.currentTarget){
     e.stopPropagation();e.preventDefault();
     if(e.button===0)placementAction("Enter");
     if(e.button===2)placementAction("Escape");
     return;
    }
    if(pot.placing&&e.pointerType==="mouse"&&!panel&&!menu&&(e.button===0||e.button===2)){
     e.stopPropagation();e.preventDefault();pots.current?.command(e.button===2?"Escape":"KeyE");return;
    }
    if(e.button===0&&document.pointerLockElement===e.currentTarget&&(pot.label||pot.target)&&!moving&&!panel&&!menu&&progress===1){e.stopPropagation();pots.current?.command("KeyE");return;}
    if(e.button===0&&document.pointerLockElement===e.currentTarget&&near&&!moving&&!panel&&!menu&&progress===1){
     e.stopPropagation();useObject(near);
    }
   }} onPointerDown={e=>{e.currentTarget.focus();setMenu(false);}} ref={ref} aria-label={(garage?"Garage":"Warehouse")+" interior. Click to capture the mouse or drag on touchscreens to look. Press E or tap the nearby action. Use WASD or arrow keys to walk, Shift to run, Space to jump, Ctrl or C to crouch."}/>
  <button className="wh-toggle" hidden={locked||!!moving} aria-label="Room menu" aria-expanded={menu} aria-controls="wh-actions wh-links" onClick={()=>{if(menu)ref.current?.focus();if(pot.placing)pots.current?.command("Escape");keys.current.clear();setMenu(!menu);}}>
   <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 5h16M2 10h16M2 15h16" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>
  </button>
  <div id="wh-actions" data-open={menu}>
  <header><button className="wh-sound" aria-label="Room sound">Sound on</button><a href="/warehouses">Exit ↗</a></header>
  </div>
  {progress<1&&!failed&&<section className="wh-arrival" role="status" aria-label="Loading property">
   <div className="wh-arrival-body">
    <svg viewBox="0 0 240 72" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
     <path d="M0 36h76m88 0h76M30 41h40m100 0h40M85 36l35-35 35 35-35 35z"/>
     <circle cx="120" cy="36" r="24"/><circle cx="120" cy="24" r="3.5"/>
     <path strokeWidth="2" d="M120 28v23m-9-19h18m-24 6q1 10 15 13 14-3 15-13m-33 6 3-6 6 4m18 0 6-4 3 6"/>
    </svg>
    <div className="wh-arrival-mark">Blackwater Mafia</div>
    <div className="wh-arrival-place">{garage?"Garage":"Warehouse"} <span>·</span> {store.code}</div>
    <div className="wh-arrival-district">{store.district}</div>
    <div className="wh-meter"><i style={{transform:"scaleX("+progress+")"}}/></div>
    <div className="wh-stage"><span>{progress<.75?"Loading waterfront":progress<.98?"Lighting the room":"Opening doors"}</span><span>{Math.round(progress*100)}%</span></div>
   </div>
   <a href="/warehouses">Back to properties</a>
  </section>}
  {failed&&<p role="alert">Couldn’t open this room. <button onClick={()=>location.reload()}>Retry</button></p>}
  {!moving&&!menu&&!panel&&progress>=1&&<>
   {pot.label&&<button className="wh-use" onClick={()=>pots.current?.command("KeyE")}><kbd>E</kbd>{pot.label}</button>}
   {(!locked||pot.placing||pot.target)&&<div className="wh-pots">
    {pot.placing&&<button onClick={()=>pots.current?.command("KeyR")}>Rotate · R</button>}
    {pot.lamp&&pot.target&&<button onClick={()=>pots.current?.command("KeyL")}>Dim lamp · L</button>}
    {pot.placing?<button onClick={()=>pots.current?.command("Escape")}>Cancel placement</button>:<>
     {pot.budding&&<button onClick={()=>pots.current?.command("KeyB")}>Next bud · B</button>}
     {pot.target&&<button onClick={()=>pots.current?.command("KeyM")}>Move {pot.lamp?"lamp":pot.rack?"rack":"pot"} · M</button>}
     {pot.pickup&&<button onClick={()=>pots.current?.command("KeyG")}>Pick up {pot.lamp?"lamp":pot.rack?"rack":"pot"} · G</button>}
     {pot.rackFree&&<button onClick={()=>pots.current?.command("KeyR")}>Place drying rack · R</button>}
     {pot.free&&<button onClick={()=>pots.current?.command("KeyP")}>Place pot · P</button>}
    </>}
   </div>}
  </>}
  {!pot.label&&!pot.target&&!pot.placing&&near&&!moving&&!menu&&!panel&&progress===1&&!failed&&<button className="wh-use" key={near} aria-keyshortcuts="E" onClick={()=>useObject(near)}>
   <kbd aria-hidden="true">E</kbd><GameIcon name={prompt[0]} size={23}/>
   <span><strong>{prompt[1]}</strong><small>{prompt[2]}</small></span>
   <span className="wh-tap" aria-hidden="true">Tap</span>
  </button>}
  {!pot.label&&!pot.target&&!pot.placing&&near&&near!=="Exit"&&!moving&&!menu&&!panel&&progress===1&&<button className="wh-grab" onClick={()=>move()}><kbd>M</kbd>Move {near==="Storage"?"storage":"station"}</button>}
  {(locked||moving)&&<span className="wh-reticle" aria-hidden="true"/>}
  <aside>{[["w","↑","Forward"],["a","←","Left"],["s","↓","Back"],["d","→","Right"]].map(([key,label,name])=>
   <button key={key} aria-label={name} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(key);}} onLostPointerCapture={()=>keys.current.delete(key)}>{label}</button>)}</aside>
  <footer id="wh-links" data-open={menu}><button className="wh-install-storage" onClick={()=>useObject("Storage")}>Storage · {used} / {store.capacity}</button>
   {store.station_space?<button className="wh-craft-button" onClick={()=>useObject("Craft items")}>Craft items</button>:<StationInstall store={{...store,used}}/>}
   <button disabled={progress<1||pot.placing} onClick={()=>move()}>Arrange room</button>
   {progress>=1&&!pot.placing&&<>
    <button onClick={()=>{setMenu(false);pots.current?.command("pack");}}>Pack 8 sealed packets</button>
    <button onClick={()=>{setMenu(false);pots.current?.command("unpack");}}>Unpack large bag</button>
   </>}
   <a href={"/districts/"+store.district_slug+"?tab=Plots&plot="+store.plot_id}>Property</a>
  </footer>
  {moving&&<RoomEditor storage={moving==="rack"} status={status} act={placementAction}/>}
 </main>
 <RoomInventory useSupply={id=>{if(panel==="Inventory")closePanel();pots.current?.command(id)}} data={bag} stale={stale} open={panel==="Inventory"} hidden={!!moving||menu||progress<1||failed||!!panel&&panel!=="Inventory"} show={()=>{if(pot.placing)pots.current?.command("Escape");useObject("Inventory");void refreshBag()}} close={closePanel} resumeLook={resumeLook}/>
 {panel&&panel!=="Inventory"&&<RoomPanel code={store.code} garage={garage} building={store.id} name={panel} onUsage={setUsed} close={closePanel}/>}</>;
}

function StationInstall({store}:{store:Store}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [quote,setQuote]=useState<{season_id:string;district_id:string;plot_id:string;cost:number;space:number;request_id:string}|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const lock=useRef(false);
 async function open(){
  dialog.current?.showModal();
  if(quote||lock.current)return;
  lock.current=true;setBusy(true);setError("");
  try{
   const r=await createClient().rpc("district_state",{p_slug:store.district_slug});
   const d=r.data as DistrictState;
   if(r.error||!d?.district||!d.property_settings)throw new Error("Unable to load installation terms. Close and try again.");
   const site=d.property_storage?.find(p=>p.building_id===store.id);
   if(site?.station){location.reload();return;}
   if(!site?.can_store||!site.enabled)throw new Error("Installation is unavailable at this property.");
   const {station_cost:cost,station_space:space}=d.property_settings;
   if(d.cash<cost)throw new Error("You need "+money(cost)+" in cash to install this station.");
   if(site.capacity-store.used<space)throw new Error("Free up space for the station. It requires "+space+" storage units.");
   setQuote({season_id:d.season.id,district_id:d.district.id,plot_id:store.plot_id,cost,space,request_id:crypto.randomUUID()});
  }catch(e){setError(e instanceof Error?e.message:"Unable to check installation.");}
  finally{lock.current=false;setBusy(false);}
 }
 async function install(){
  if(!quote||lock.current)return;
  lock.current=true;setBusy(true);setError("");
  try{
   const {data,error}=await createClient().rpc("property_action",{p_action:"install_station",p_payload:quote});
   if(error||!data)throw new Error();
   if(data.error){setQuote(null);setError(data.error);return;}
   location.reload();
  }catch{setError("Connection interrupted. Retry to check the same installation safely.");}
  finally{lock.current=false;setBusy(false);}
 }
 return <><button className="wh-install" onClick={open} title="Install crafting station">Install station</button>
  <dialog ref={dialog} onCancel={e=>{if(busy)e.preventDefault();}} aria-label="Crafting station">
   <small>Workshop · {store.code}</small><h2>Crafting station</h2>
   {quote&&<div>Install a workbench along the right wall for {money(quote.cost)}. It reserves {quote.space} storage units.
    {store.lease&&" The bench stays with this property when your lease ends."}</div>}
   {busy&&<div role="status">Checking with the property office…</div>}
   {error&&<div role="alert">{error}</div>}
   {quote&&<button disabled={busy} onClick={install}>{error?"Retry installation":"Confirm installation"}</button>}
   <button disabled={busy} onClick={()=>{if(!error)setQuote(null);dialog.current?.close();}}>Close</button>
  </dialog></>;
}
