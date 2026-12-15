"use client";
import {useEffect,useRef,useState} from "react";
import type {Store} from "@/lib/inventory";
import "./warehouse-room.css";
import {createClient} from "@/lib/supabase/client";
import {useRouter} from "next/navigation";
import dynamic from "next/dynamic";
import type {PotControls,PotHint} from "./garden-scene";
const RoomPanel=dynamic(()=>import("./warehouse-panel"));
import {money} from "@/lib/game";
import type {DistrictState} from "@/lib/districts";

export function WarehouseRoom({store}:{store:Store}){
 const [used,setUsed]=useState(store.used);
 useEffect(()=>setUsed(store.used),[store.id,store.used]);
 const [menu,setMenu]=useState(false);
 const garage=store.building_type==="garage";
 const ref=useRef<HTMLCanvasElement>(null);
 const [progress,setProgress]=useState(0);
 const [failed,setFailed]=useState(false);
 const pots=useRef<PotControls|null>(null);
 const [pot,setPot]=useState<PotHint>({label:"",placing:false,target:false,free:false});
 const [near,setNear]=useState("");
 const pose=useRef({x:0,z:garage?2.73:8.55,yaw:0,pitch:0});
 const [panel,setPanel]=useState(""),[locked,setLocked]=useState(false);
 const router=useRouter();
 const keys=useRef(new Set<string>());
 function useObject(name:string){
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
   if(e.key==="Escape")setMenu(false);
   if(!panel&&!menu&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!document.querySelector("dialog[open]")&&
    (e.code==="KeyP"||e.code==="KeyB"&&pot.budding||e.code==="KeyM"&&pot.target||e.code==="Escape"&&pot.placing||e.code==="KeyE"&&(pot.placing||pot.target||pot.label))){
    e.preventDefault();pots.current?.command(e.code);return;
   }
   if(e.code!=="KeyE"||e.repeat||!near||panel||e.ctrlKey||e.altKey||e.metaKey||document.querySelector("dialog[open]"))return;
   e.preventDefault();useObject(near);
  };
  document.addEventListener("pointerlockchange",sync);window.addEventListener("keydown",action);
  return ()=>{document.removeEventListener("pointerlockchange",sync);window.removeEventListener("keydown",action);};
 },[near,panel,pot,menu]);
 useEffect(()=>{
  let disposed=false,stop:(()=>void)|undefined;
  const input=keys.current;
  const report=(value:number)=>{if(!disposed)setProgress(value);};
  setProgress(0);setFailed(false);
  import("./warehouse-scene").then(async ({startRoom,loadInterior})=>{
   const building=await loadInterior(store,report);
   if(disposed||!ref.current)return;
   stop=startRoom(ref.current,store,input,setNear,pose.current,building,report,pots,setPot);
  }).catch(()=>{if(!disposed)setFailed(true);});
  return ()=>{disposed=true;stop?.();input.clear();};
 },[store.id,store.building_type,store.station_space]);
 useEffect(()=>{
  const check=()=>{
   if(store.lease&&Date.parse(store.lease.ends_at)<=Date.now())location.replace("/warehouses");
  };
  const timer=setInterval(check,1000);
  const restore=(event:PageTransitionEvent)=>{if(event.persisted)location.reload();};
  window.addEventListener("pageshow",restore);
  return ()=>{clearInterval(timer);window.removeEventListener("pageshow",restore);};
 },[store.lease?.ends_at]);
 const craft="/crafting?building="+store.id;
 return <><main className={"wh-room"+(garage?" wh-garage":"")}>
  <canvas tabIndex={0} onPointerDown={e=>{e.currentTarget.focus();setMenu(false);}} ref={ref} aria-label={(garage?"Garage":"Warehouse")+" interior. Click to capture the mouse or drag on touchscreens to look. Use WASD or arrow keys to walk, Shift to run, Space to jump, Ctrl or C to crouch."}/>
  <button className="wh-toggle" hidden={locked} aria-label="Room menu" aria-expanded={menu} aria-controls="wh-actions wh-links" onClick={()=>{if(menu)ref.current?.focus();setMenu(!menu);}}>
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
  {!menu&&!panel&&progress>=1&&<>
   {pot.label&&<button className="wh-use" onClick={()=>pots.current?.command("KeyE")}><kbd>E</kbd>{pot.label}</button>}
   {(!locked||pot.placing||pot.target)&&<div className="wh-pots">
    {pot.placing?<button onClick={()=>pots.current?.command("Escape")}>Cancel placement</button>:<>
     {pot.budding&&<button onClick={()=>pots.current?.command("KeyB")}>Next bud · B</button>}
     {pot.target&&<button onClick={()=>pots.current?.command("KeyM")}>Move pot · M</button>}
     {pot.free&&<button onClick={()=>pots.current?.command("KeyP")}>Place pot · P</button>}
    </>}
   </div>}
  </>}
  {near&&!pot.label&&!pot.target&&!pot.placing&&!menu&&!panel&&<button className="wh-use" onClick={()=>useObject(near)}><kbd>E</kbd> {near}</button>}
  {locked&&<span className="wh-reticle" aria-hidden="true"/>}
  <aside>{[["w","↑","Forward"],["a","←","Left"],["s","↓","Back"],["d","→","Right"]].map(([key,label,name])=>
   <button key={key} aria-label={name} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(key);}} onLostPointerCapture={()=>keys.current.delete(key)}>{label}</button>)}</aside>
  <footer id="wh-links" data-open={menu}><button className="wh-install-storage" onClick={()=>useObject("Storage")}>Storage · {used} / {store.capacity}</button>

   {progress>=1&&<>
    <button onClick={()=>{setMenu(false);pots.current?.command("scissors");}}>Buy scissors · $50</button>
    <button onClick={()=>{setMenu(false);pots.current?.command("white-bag");}}>Buy 10 white bags · $10</button>
    <button onClick={()=>{setMenu(false);pots.current?.command("large-bag");}}>Buy large bag · $30</button>
    <button onClick={()=>{setMenu(false);pots.current?.command("pack");}}>Pack 8 sealed packets</button>
    <button onClick={()=>{setMenu(false);pots.current?.command("unpack");}}>Unpack large bag</button>
   </>}
   {store.station_space?<a href={craft}>Workbench</a>:<StationInstall store={{...store,used}}/>}
   <a href={"/districts/"+store.district_slug+"?tab=Plots&plot="+store.plot_id}>Property</a>
  </footer>
 </main>{panel&&<RoomPanel garage={garage} building={store.id} name={panel} onUsage={setUsed} close={()=>{setPanel("");if(panel==="Workbench")router.refresh();ref.current?.focus({preventScroll:true});}}/>}</>;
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
 return <><button className="wh-install" onClick={open} title="Install crafting station">Workbench</button>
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
