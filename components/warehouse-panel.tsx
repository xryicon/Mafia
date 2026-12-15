"use client";
import {useIconDrag} from "./use-icon-drag";
import {useEffect,useRef,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import {kg,categoryNames} from "@/lib/inventory";
import {GameIcon} from "./game-icon";
import type {InventoryState,Stock,Gear} from "@/lib/inventory";
import type {CraftState} from "@/lib/crafting";
import {CraftingWorkspace} from "./crafting-workspace";
import {InventoryTransfer as Transfer,type Move} from "./inventory-workspace";
import {useInventory} from "./use-inventory";
import {CommodityArtwork} from "./commodity-artwork";

export default function RoomPanel({building,name,close,garage,onUsage,code}:{code:string;onUsage:(n:number)=>void;garage:boolean;building:string;name:string;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [craft,setCraft]=useState<CraftState>(),[bag,setBag]=useState<InventoryState>(),[error,setError]=useState(false);
 useEffect(()=>{
  let active=true;
  const dialog=ref.current!;
  dialog.showModal();
  const escape=(event:KeyboardEvent)=>{
   if(name==="Storage"&&event.key==="Escape"&&!event.defaultPrevented&&!dialog.querySelector("dialog[open]")){
    event.preventDefault();
    close();
   }
  };
  window.addEventListener("keydown",escape);
  void (async()=>{
   try{
    const db=createClient();
    if(name==="Craft items"){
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
  return ()=>{active=false;window.removeEventListener("keydown",escape);dialog.close();};
 },[building,name]);
 return <dialog className={name==="Storage"?"wh-sheet wh-vault":"wh-sheet wh-craft"} aria-label={name} ref={ref} onCancel={e=>{e.preventDefault();close();}}>
  <div className="wh-title"><div><small>{garage?"Garage":"Warehouse"} · {code}</small><strong>{name}</strong></div><button onClick={close}>Back to {garage?"garage":"warehouse"} ×</button></div>
  {error?<p role="alert">This workspace is unavailable. Close and try again.</p>:craft?<CraftingWorkspace initial={craft} inRoom/>:bag?<Shelves onUsage={onUsage} initial={bag} building={building}/>:<p role="status">Opening {name}…</p>}
 </dialog>;
}

function Shelves({initial,building,onUsage}:{onUsage:(n:number)=>void;initial:InventoryState;building:string}){
 const h=useInventory(initial,()=>window.dispatchEvent(new Event("blackwater:placed"))),d=h.data,store=d.stores.find(s=>s.id===building);
 const [move,setMove]=useState<Move>();
 const {ghost,drag,over,surface,dragProps}=useIconDrag<Move>((index,value)=>{
  if(h.busy||!d.playable||move||index!==(value.action==="store"?0:1))return;
  h.clear();setMove(value);
 });
 const target=drag?.action==="store"?0:1;
 const [query,setQuery]=useState("");
 useEffect(()=>{if(store)onUsage(store.used);},[store,onUsage]);
 if(!store||store.locked||store.lease&&!store.lease.active)return <p>Storage unavailable.</p>;
 function list(items:Stock[],action:Move["action"]){
  const gear=d.gear.filter(g=>action==="store"?g.location==="carried":g.location==="storage"&&g.building_id===building);
  const rows:{good_id:string;quantity:number;gear?:Gear}[]=[...items,...gear.map(g=>({...g,gear:g}))];
  const carried=action==="store";
  const used=carried?d.capacity.used_grams:store!.used;
  const max=carried?d.capacity.weight_grams:store!.capacity;
  const matches=rows.flatMap(x=>{
   const good=d.goods.find(g=>g.id===x.good_id);
   return good&&good.name.toLowerCase().includes(query.trim().toLowerCase())?[{...x,good}]:[];
  });
  return <section className="wh-stock" data-ri-slot={carried?1:0} data-target={!!drag&&target===(carried?1:0)} data-over={!!drag&&over===target&&target===(carried?1:0)}>
   <header>
    <h3><GameIcon name={carried?"inventory":"lock"} size={19}/>{drag&&target===(carried?1:0)?(carried?"Drop to retrieve":"Drop to store"):carried?"Carried inventory":"On the shelves"}</h3>
    <span>{carried?kg(used)+" / "+kg(max):used+" / "+max+" units"}</span>
    <meter min={0} max={Math.max(1,max)} value={used} aria-label={carried?"Carried weight":"Storage capacity"}/>
   </header>
   <div className="wh-cells">
    {!matches.length&&<div className="wh-empty"><GameIcon name="inventory" size={40}/><strong>{query.trim()?"No matches":carried?"Nothing carried":"Empty shelves"}</strong>{!query.trim()&&!carried&&<span>Drag an item here or select it to store it.</span>}</div>}
    {matches.map(({good,gear,quantity})=>
     <button key={gear?.id??good.id} {...dragProps({action,good,building,season:d.season.id,gear})} disabled={h.busy||!d.playable} onClick={()=>{h.clear();setMove({action,good,building,season:d.season.id,gear});}}>
      <span className="wh-art"><CommodityArtwork goodId={good.id} size={144}/><b>×{quantity.toLocaleString()}</b></span>
      <strong>{good.name}</strong>
      <small>{gear?.condition!=null?"Condition "+gear.condition:categoryNames[good.category]}</small>
      <span className="wh-transfer">{carried?"← Store":"Retrieve →"}</span>
     </button>)}
   </div>
  </section>;
 }
 return <div className="wh-shelves" {...surface} data-drag={!!drag}><div ref={ghost} className="ri-ghost" aria-hidden="true"/>
  <div className="wh-tools">
   <span>{store.district} <i>◆</i> {Math.max(0,store.capacity-store.used).toLocaleString()} units free</span>
   <input type="search" aria-label="Search both inventories" placeholder="Search items…" value={query} onChange={e=>setQuery(e.target.value)}/>
  </div>
  {h.notice&&!move&&<p role={h.failed?"alert":"status"}>{h.notice}{h.retry&&<button disabled={h.working} onClick={()=>void h.retryAction()}>Retry safely</button>}</p>}
  <div className="wh-pair">{list(store.contents,"retrieve")}{list(d.carried,"store")}</div>
  {move&&<Transfer move={move} fixedBuilding={building} h={h} close={()=>setMove(undefined)}/>}
 </div>;
}
