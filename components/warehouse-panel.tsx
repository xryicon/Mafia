"use client";
import {useEffect,useRef,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import type {InventoryState,Stock,Gear} from "@/lib/inventory";
import type {CraftState} from "@/lib/crafting";
import {GarageVehicles} from "./garage-vehicles";
import {CraftingWorkspace} from "./crafting-workspace";
import {InventoryTransfer as Transfer,type Move} from "./inventory-workspace";
import {useInventory} from "./use-inventory";
import {CommodityArtwork} from "./commodity-artwork";

export default function RoomPanel({building,name,close,garage}:{garage:boolean;building:string;name:string;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [craft,setCraft]=useState<CraftState>(),[bag,setBag]=useState<InventoryState>(),[error,setError]=useState(false);
 useEffect(()=>{
  let active=true;
  const dialog=ref.current!;
  dialog.showModal();
  void (async()=>{
   try{
    if(name==="Vehicle bays")return;
    const db=createClient();
    if(name==="Workbench"){
     const r=await db.rpc("crafting_state",{p_building:building});
     if(r.error||r.data?.building_id!==building)throw Error();
     if(active)setCraft(r.data);
    }else{
     const r=await db.rpc("inventory_state",{p_offset:0});
     if(r.error||!r.data)throw Error();
     if(active)setBag(r.data);
    }
   }catch{if(active)setError(true);}
  })();
  return ()=>{active=false;dialog.close();};
 },[building,name]);
 return <dialog className="wh-sheet" aria-label={name} ref={ref} onCancel={e=>{e.preventDefault();close();}}>
  <div className="wh-title"><strong>{name}</strong><button onClick={close}>Back to {garage?"garage":"warehouse"} ×</button></div>
  {name==="Vehicle bays"?<GarageVehicles buildingId={building}/>:error?<p role="alert">This workspace is unavailable. Close and try again.</p>:craft?<CraftingWorkspace initial={craft}/>:bag?<Shelves initial={bag} building={building}/>:<p role="status">Opening {name}…</p>}
 </dialog>;
}

function Shelves({initial,building}:{initial:InventoryState;building:string}){
 const h=useInventory(initial),d=h.data,store=d.stores.find(s=>s.id===building);
 const [move,setMove]=useState<Move>();
 if(!store||store.locked||store.lease&&!store.lease.active)return <p>Storage unavailable.</p>;
 function list(items:Stock[],action:Move["action"]){
  const gear=d.gear.filter(g=>action==="store"?g.location==="carried":g.location==="storage"&&g.building_id===building);
  const rows:{good_id:string;quantity:number;gear?:Gear}[]=[...items,...gear.map(g=>({...g,gear:g}))];
  return <section><h3>{action==="store"?"Carried inventory":"On the shelves"}</h3>
   {!rows.length&&<p>No items here.</p>}
   {rows.map(x=>{
    const good=d.goods.find(g=>g.id===x.good_id);
    return good&&<button key={x.gear?.id??x.good_id} disabled={h.busy||!d.playable} onClick={()=>setMove({action,good,building,season:d.season.id,gear:x.gear})}>
     <CommodityArtwork goodId={good.id} size={44}/><span>{good.name} × {x.quantity}</span><b>{action==="store"?"Store":"Retrieve"}</b>
    </button>;
   })}
  </section>;
 }
 return <div className="wh-shelves"><p>{store.code} · {store.used} / {store.capacity} units</p>
  {h.notice&&<p role="status">{h.notice}</p>}
  {list(store.contents,"retrieve")}{list(d.carried,"store")}
  {move&&<Transfer move={move} fixedBuilding={building} h={h} close={()=>setMove(undefined)}/>}
 </div>;
}
