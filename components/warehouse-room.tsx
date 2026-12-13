"use client";
import {useEffect,useRef,useState} from "react";
import type {Store} from "@/lib/inventory";
import "./warehouse-room.css";

export function WarehouseRoom({store}:{store:Store}){
 const ref=useRef<HTMLCanvasElement>(null);
 const [message,setMessage]=useState("Opening the loading doors…");
 const [near,setNear]=useState("");
 const keys=useRef(new Set<string>());
 useEffect(()=>{
  let disposed=false,stop:(()=>void)|undefined;
  const input=keys.current;
  import("./warehouse-scene").then(({startRoom})=>{
   if(disposed||!ref.current)return;
   stop=startRoom(ref.current,store,input,setNear);
   setMessage("");
  }).catch(()=>{if(!disposed)setMessage("3D unavailable. You can still manage this warehouse below.");});
  const check=()=>{
   if(store.lease&&Date.parse(store.lease.ends_at)<=Date.now())location.replace("/warehouses");
  };
  const timer=setInterval(check,1000);
  const restore=(event:PageTransitionEvent)=>{if(event.persisted)location.reload();};
  window.addEventListener("pageshow",restore);
  return ()=>{disposed=true;clearInterval(timer);window.removeEventListener("pageshow",restore);stop?.();input.clear();};
 },[store]);
 const storage="/inventory?building="+store.id,craft="/crafting?building="+store.id;
 return <main className="wh-room">
  <canvas ref={ref} aria-label="Warehouse interior. Drag to look and use WASD or arrow keys to walk."/>
  <header><div><small>{store.district} · {store.lease?"Leased":"Owned"}</small><h1>{store.name} · {store.code}</h1></div><a href="/warehouses">Exit ↗</a></header>
  {message&&<p role="status">{message}</p>}
  {near&&<a className="wh-use" href={near==="Workbench"?craft:near==="Exit"?"/warehouses":storage}>{near} →</a>}
  <aside>{[["w","↑","Forward"],["a","←","Left"],["s","↓","Back"],["d","→","Right"]].map(([key,label,name])=>
   <button key={key} aria-label={name} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(key);}} onLostPointerCapture={()=>keys.current.delete(key)}>{label}</button>)}</aside>
  <footer><small>Drag to look · WASD to walk</small><a href={storage}>Storage · {store.used} / {store.capacity}</a>
   {!!store.station_space&&<a href={craft}>Crafting station</a>}
   <a href={"/districts/"+store.district_slug+"?plot="+store.plot_id}>Property</a>
  </footer>
 </main>;
}
