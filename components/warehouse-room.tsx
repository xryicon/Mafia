"use client";
import {useEffect,useRef,useState} from "react";
import type {Store} from "@/lib/inventory";
import "./warehouse-room.css";
import {createClient} from "@/lib/supabase/client";
import {useRouter} from "next/navigation";
import dynamic from "next/dynamic";
const RoomPanel=dynamic(()=>import("./warehouse-panel"));
import {money} from "@/lib/game";
import type {DistrictState} from "@/lib/districts";

export function WarehouseRoom({store}:{store:Store}){
 const [walking,setWalking]=useState(false);
 const garage=store.building_type==="garage";
 const ref=useRef<HTMLCanvasElement>(null);
 const [message,setMessage]=useState("Opening the loading doors…");
 const [near,setNear]=useState("");
 const pose=useRef({x:0,z:garage?2.45:7,yaw:0,pitch:0});
 const [panel,setPanel]=useState(""),[locked,setLocked]=useState(false);
 const router=useRouter();
 const keys=useRef(new Set<string>());
 function useObject(name:string){
  keys.current.clear();
  if(ref.current&&document.pointerLockElement===ref.current)document.exitPointerLock();
  if(name==="Exit"){location.assign("/warehouses");return;}
  if(name==="Install station"){document.querySelector<HTMLButtonElement>(".wh-room .wh-install")?.click();return;}
  setPanel(name);
 }
 useEffect(()=>{
  if(!walking)return;
  const sync=()=>setLocked(document.pointerLockElement===ref.current);
  const action=(e:KeyboardEvent)=>{
   if(e.code!=="KeyE"||e.repeat||!near||panel||e.ctrlKey||e.altKey||e.metaKey||document.querySelector("dialog[open]"))return;
   e.preventDefault();useObject(near);
  };
  document.addEventListener("pointerlockchange",sync);window.addEventListener("keydown",action);
  return ()=>{document.removeEventListener("pointerlockchange",sync);window.removeEventListener("keydown",action);};
 },[near,panel,walking]);
 useEffect(()=>{
  let disposed=false,stop:(()=>void)|undefined;
  const input=keys.current;
  if(walking)import("./warehouse-scene").then(({startRoom})=>{
   if(disposed||!ref.current)return;
   stop=startRoom(ref.current,store,input,setNear,pose.current);
   setMessage("");
  }).catch(()=>{if(!disposed)setMessage("3D unavailable. You can still manage this property below.");});
  const check=()=>{
   if(store.lease&&Date.parse(store.lease.ends_at)<=Date.now())location.replace("/warehouses");
  };
  const timer=setInterval(check,1000);
  const restore=(event:PageTransitionEvent)=>{if(event.persisted)location.reload();};
  window.addEventListener("pageshow",restore);
  return ()=>{disposed=true;clearInterval(timer);window.removeEventListener("pageshow",restore);stop?.();input.clear();};
 },[store,walking]);
 const storage="/inventory?building="+store.id,craft="/crafting?building="+store.id;
 return <><main className={"wh-room"+(garage?" wh-garage":"")+(walking?"":" wh-still")}>
  {walking?<canvas ref={ref} aria-label={(garage?"Garage":"Warehouse")+" interior. Click to capture the mouse or drag on touchscreens to look. Use WASD or arrow keys to walk."}/>:<div className="wh-art">
   <button aria-label="Open storage" onClick={()=>useObject("Storage")}/>
   <button aria-label="Use workbench" onClick={()=>useObject(store.station_space?"Workbench":"Install station")}/>
   {!garage&&<button aria-label="Exit warehouse" onClick={()=>useObject("Exit")}/>}
  </div>}
  <header><div><small>{store.district} · {store.lease?"Leased":"Owned"}</small><h1>{garage?"Garage storage":store.name} · {store.code}</h1></div><a href="/warehouses">Exit ↗</a></header>
  {walking&&message&&<p role="status">{message}</p>}
  {near&&<button className="wh-use" onClick={()=>useObject(near)}><kbd>E</kbd> {near}</button>}
  {locked&&<span className="wh-reticle" aria-hidden="true"/>}
  {walking&&<aside>{[["w","↑","Forward"],["a","←","Left"],["s","↓","Back"],["d","→","Right"]].map(([key,label,name])=>
   <button key={key} aria-label={name} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(key);}} onLostPointerCapture={()=>keys.current.delete(key)}>{label}</button>)}</aside>}
  <footer><button className="wh-mode" onClick={()=>{
   setNear("");setLocked(false);setMessage("Opening the loading doors…");setWalking(!walking);
  }}>{walking?"Overview":"Walk in 3D"}</button>{walking&&<small>{locked?"WASD to walk · E to interact · Esc releases mouse":"Click scene to capture mouse · WASD to walk"}</small>}<a href={storage}>Storage · {store.used} / {store.capacity}</a>
   {store.station_space?<a href={craft}>Workbench</a>:<StationInstall store={store}/>}
   <a href={"/districts/"+store.district_slug+"?tab=Plots&plot="+store.plot_id}>Property</a>
  </footer>
 </main>{panel&&<RoomPanel garage={garage} building={store.id} name={panel} close={()=>{setPanel("");router.refresh();}}/>}</>;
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
