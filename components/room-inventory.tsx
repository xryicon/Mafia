import {useIconDrag} from "./use-icon-drag";
import {useEffect,useRef,useState} from "react";
import {categoryNames,kg,type InventoryState} from "@/lib/inventory";

import {CommodityArtwork} from "./commodity-artwork";

import "./room-inventory.css";

function Satchel(){
 return <svg className="ri-satchel" viewBox="0 0 64 58" width="38" height="35" aria-hidden="true">
  <defs>
   <linearGradient id="ri-hide" x2="0" y2="1"><stop stopColor="#ab6a36"/><stop offset="1" stopColor="#402419"/></linearGradient>
   <linearGradient id="ri-flap" x2=".2" y2="1"><stop stopColor="#efb875"/><stop offset=".18" stopColor="#bc7740"/><stop offset="1" stopColor="#754325"/></linearGradient>
  </defs>
  <g strokeLinejoin="round" strokeLinecap="round">
   <path d="M21 15V9Q21 5 26 5H38Q43 5 43 9V15" fill="none" stroke="#e0b176" strokeWidth="5"/>
   <path d="M21 15V9Q21 5 26 5H38Q43 5 43 9V15" fill="none" stroke="#663921" strokeWidth="3"/>
   <path d="M7 16Q8 12 13 12H51Q56 12 57 16L60 48Q60 53 54 53H10Q4 53 4 48Z" fill="url(#ri-hide)" stroke="#d3a26b" strokeWidth="1.7"/>
   <path d="M9 29L8 48H56L55 29" fill="none" stroke="#d4a36a" strokeDasharray="2 3"/>
   <path d="M6 17Q6 12 12 12H52Q58 12 58 17V28Q32 43 6 28Z" fill="url(#ri-flap)" stroke="#efbe7c" strokeWidth="1.6"/>
   <path d="M9 20V26Q32 39 55 26V20" fill="none" stroke="#ecc087" strokeDasharray="2 3"/>
   {[15,43].map(x=><g key={x}><rect x={x} y="13" width="6" height="32" rx="2" fill="#502d1e" stroke="#c28c51"/><rect x={x-1} y="29" width="8" height="8" rx="1" fill="#422919" stroke="#ffda8b" strokeWidth="2"/><path d={`M${x+3} 30v4`} stroke="#ffda8b" strokeWidth="2"/></g>)}
  </g>
 </svg>
}

type Item={key:string;name:string;detail:string;good:string;count:number;weight:number};
const supplyActions:Record<string,string>={"palermo-lamp":"Hang lamp","plant-pot":"Place pot","drying-rack":"Place drying rack",soil:"Add soil","blackwater-seed":"Plant seed"};
const empty=()=>Array<string>(6).fill("");
export function RoomInventory({useSupply,data,open,hidden,show,close,stale,resumeLook}:{useSupply:(id:string)=>void;data:InventoryState;open:boolean;hidden:boolean;show:()=>void;close:()=>void;resumeLook:()=>void;stale:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 const [slots,setSlots]=useState(empty),[selected,select]=useState(""),[query,search]=useState(""),[error,setError]=useState(false);
 const wheelDelta=useRef(0);
 const indexRef=useRef(-1);
 const [active,activate]=useState(-1);
 const [sort,order]=useState("name");
 const {drag,dragProps,ghost,over,stop,surface}=useIconDrag<string>(assign);
 const key="blackwater.hotbar.v1."+data.player_id+"."+data.season.id;
 useEffect(()=>{
  try{
   const saved=JSON.parse(localStorage.getItem(key)||"[]");
   if(Array.isArray(saved)&&saved.length===6&&saved.every(k=>typeof k==="string")){
    const goods=saved.map(k=>k.startsWith("room:")?"":k);
    setSlots(goods);
    if(goods.some((k,i)=>saved[i]!==k))localStorage.setItem(key,JSON.stringify(goods));
   }
  }catch{setError(true)}
 },[key]);
 const carried:Item[]=[];
 for(const row of [...data.carried,...data.gear.filter(g=>g.location==="carried")]){
  const g=data.goods.find(v=>v.id===row.good_id);
  if(!g||row.quantity<=0)continue;
  const condition="condition" in row&&typeof row.condition==="number"?" · "+row.condition+"% condition":"";
  carried.push({key:"id" in row?"gear:"+row.id:"good:"+g.id,good:g.id,name:g.name,detail:(categoryNames[g.category]||g.category)+condition,count:row.quantity,weight:g.weight_grams*row.quantity});
 }
 const lookup=(id:string)=>carried.find(i=>i.key===id);
 const item=lookup(selected),held=lookup(slots[active]),moving=lookup(drag??"");
 function inspect(){select(held?.key??"");show()}
 const matches=carried.filter(i=>(i.name+" "+i.detail).toLowerCase().includes(query.trim().toLowerCase()))
  .sort((a,b)=>sort==="weight"?(b.weight??0)-(a.weight??0):sort==="count"?(b.count??0)-(a.count??0):a.name.localeCompare(b.name));
 function save(next:string[]){
  if(next.some((v,i)=>v&&v!==slots[i]))window.dispatchEvent(new Event("blackwater:placed"));
  setSlots(next);
  try{localStorage.setItem(key,JSON.stringify(next));setError(false)}catch{setError(true)}
 }
 function assign(index:number,id:string){
  if(!lookup(id))return;
  const next=slots.slice(),from=next.indexOf(id);
  if(from!==-1)next[from]=next[index];
  next[index]=id;
  save(next);select(id);indexRef.current=index;activate(index);
 }
 function choose(index:number,mouse=matchMedia("(pointer:fine)").matches){
  const entry=lookup(slots[index]);
  if(open){
   if(item)assign(index,item.key);
   else if(entry)select(entry.key);
   else if(slots[index])save(slots.map((v,i)=>i===index?"":v));
   return;
  }
  indexRef.current=index;activate(index);
  window.dispatchEvent(new CustomEvent("blackwater:cue",{detail:"slot"}));
  useSupply("hold:"+(entry?.good??""));
  if(mouse)resumeLook();
 }
 useEffect(()=>{
  if(!open)return;
  const dialog=ref.current!;
  dialog.showModal();
  return ()=>{stop();dialog.close();search("");select("")};
 },[open]);
 useEffect(()=>{
  function press(e:KeyboardEvent){
   if(hidden||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
   if(!open&&document.querySelector("dialog[open]"))return;
   if(drag)return;
   if(!open&&active>=0&&e.code==="KeyF"){e.preventDefault();inspect();return}
   if(e.code==="KeyI"){e.preventDefault();if(open)close();else inspect()}
   if(/^(Digit|Numpad)[1-6]$/.test(e.code)){e.preventDefault();choose(Number(e.code.slice(-1))-1)}
  }
  function wheel(e:WheelEvent){
   if(open||hidden||drag||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||!e.deltaY||document.querySelector("dialog[open]"))return;
   if(!document.pointerLockElement&&!(e.target instanceof Element&&e.target.closest(".wh-room,.ri-dock")))return;
   e.preventDefault();
   const step=Math.sign(e.deltaY);
   if(Math.sign(wheelDelta.current)!==step)wheelDelta.current=0;
   wheelDelta.current+=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?100:1);
   if(Math.abs(wheelDelta.current)<32)return;
   wheelDelta.current=0;
   const index=indexRef.current;
   choose(index<0?(step>0?0:slots.length-1):(index+step+slots.length)%slots.length,false);
  }
  window.addEventListener("wheel",wheel,{passive:false});
  window.addEventListener("keydown",press);
  return ()=>{window.removeEventListener("keydown",press);window.removeEventListener("wheel",wheel);};
 });
 function icon(i:Item,size:number){
  return <CommodityArtwork goodId={i.good} size={size}/>;
 }
 function bar(){
  return <div className="ri-bar" role="group" aria-label="Hotbar">
   {slots.map((id,index)=>{
    const entry=lookup(id),name=entry?.name||(id?"Unavailable":"Empty");
    return <button key={index} aria-label={"Slot "+(index+1)+" · "+name} title={name} data-ri-slot={index} data-drop={over===index} aria-pressed={open?!!entry&&selected===id:active===index} data-active={open?!!entry&&selected===id:active===index}
     {...(open&&entry?dragProps(id):{})}
     onClick={e=>choose(index,(e.nativeEvent as PointerEvent).pointerType==="mouse"||(!e.detail&&matchMedia("(pointer:fine)").matches))}
     onContextMenu={e=>{e.preventDefault();if(open)save(slots.map((k,i)=>i===index?"":k))}}>
      <kbd>{index+1}</kbd>{entry?icon(entry,43):<span>{id?"–":"+"}</span>}
      {entry?.count!==undefined&&<b>{entry.count.toLocaleString()}</b>}
    </button>
   })}
  </div>
 }
 function card(i:Item){
  return <button key={i.key} aria-pressed={i.key===selected} {...dragProps(i.key)} onClick={()=>select(i.key===selected?"":i.key)}>
   <span className="ri-art">{icon(i,64)}</span><span>{i.name}<small>{i.detail}{i.weight!==undefined?" · "+kg(i.weight):""}</small></span>
   {slots.includes(i.key)&&<em aria-label="Pinned">#{slots.indexOf(i.key)+1}</em>}{i.count!==undefined&&<b>×{i.count.toLocaleString()}</b>}
  </button>
 }
 const c=data.capacity;
 if(hidden)return null;
 if(!open)return <div className="ri-dock">
   {active>=0&&<button className="ri-held" onClick={inspect}><kbd>F</kbd>{held?.name??("Slot "+(active+1))} · {held?"Inspect":"Assign"}</button>}
   <button className="ri-bag" aria-label="Inventory" title="Inventory (I)" onClick={show}><Satchel/><kbd>I</kbd></button>{bar()}
 </div>;
 return <dialog className="wh-sheet ri-sheet" ref={ref} data-drag={!!drag} {...surface} aria-label="Inventory" onCancel={e=>{e.preventDefault();close()}}>
  <div className="wh-title"><Satchel/><div><small>Personal effects</small>Inventory</div><button onClick={close}>Back to room ×</button></div>
  <div className="ri-body">
   <div className="ri-stats"><span>{c.used_slots} / {c.slots} slots</span><span>{kg(c.used_grams)} / {kg(c.weight_grams)}</span></div>
   <progress value={c.used_grams} max={Math.max(1,c.weight_grams)} aria-label="Carried weight"/>
   {stale&&<span role="alert">Couldn’t refresh quantities. Showing the last inventory.</span>}
   <div className="ri-tools"><input type="search" aria-label="Search inventory" placeholder="Search carried items" value={query} onChange={e=>search(e.target.value)}/>
    <select aria-label="Sort items" value={sort} onChange={e=>order(e.target.value)}>
     <option value="name">Name</option><option value="count">Quantity</option><option value="weight">Weight</option>
    </select></div>
   <div className="ri-grid ri-goods">{matches.length?matches.map(card):<span>{query?"No matching items":"Nothing carried"}</span>}</div>
  </div>
  <div className="ri-bottom">
   <div className="ri-info">
    <strong>{moving?moving.name:item?item.name+(item.weight!==undefined?" · "+kg(item.weight):""):"Hotbar"}</strong>
    {item&&supplyActions[item.good]&&<button className="ri-use" disabled={stale} onClick={()=>useSupply(item.good)}>{supplyActions[item.good]}</button>}
    {item&&slots.includes(item.key)&&<button onClick={()=>save(slots.map(k=>k===item.key?"":k))}>Unpin</button>}
    {item&&<button onClick={()=>select("")}>Deselect</button>}
   </div>
   <span aria-live="polite">{moving?(over<0?"Drop on a numbered slot":(slots[over]&&slots[over]!==drag?(drag&&slots.includes(drag)?"Swap with ":"Replace ")+(lookup(slots[over])?.name??"shortcut"):"Pin to slot "+(over+1))):error?"Hotbar changes could not be saved.":item?"Choose a slot or press 1–6 to assign.":"Drag an item here or select it and tap a slot."}</span>
   {bar()}
  </div>
  <div ref={ghost} className="ri-ghost" aria-hidden="true"/>
 </dialog>
}
