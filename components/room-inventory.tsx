import {useEffect,useRef,useState} from "react";
import {categoryNames,kg,type InventoryState} from "@/lib/inventory";
import type {Piece} from "@/lib/room-layout";
import {CommodityArtwork} from "./commodity-artwork";
import {GameIcon} from "./game-icon";
import "./room-inventory.css";

type Item={key:string;name:string;detail:string;good?:string;count?:number;piece?:Piece;weight?:number};
const empty=()=>Array<string>(6).fill("");
export function RoomInventory({data,open,hidden,show,close,move,stale}:{data:InventoryState;open:boolean;hidden:boolean;show:()=>void;close:()=>void;move:(p:Piece)=>void;stale:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 const [slots,setSlots]=useState(empty),[selected,select]=useState(""),[query,search]=useState(""),[error,setError]=useState(false);
 const [drag,dragging]=useState("");
 const key="blackwater.hotbar.v1."+data.player_id+"."+data.season.id;
 useEffect(()=>{
  try{
   const saved=JSON.parse(localStorage.getItem(key)||"[]");
   if(Array.isArray(saved)&&saved.length===6&&saved.every(k=>typeof k==="string"))setSlots(saved);
  }catch{setError(true)}
 },[key]);
 const carried:Item[]=[];
 for(const row of [...data.carried,...data.gear.filter(g=>g.location==="carried")]){
  const g=data.goods.find(v=>v.id===row.good_id);
  if(!g||row.quantity<=0)continue;
  const condition="condition" in row&&typeof row.condition==="number"?" · "+row.condition+"% condition":"";
  carried.push({key:"id" in row?"gear:"+row.id:"good:"+g.id,good:g.id,name:g.name,detail:(categoryNames[g.category]||g.category)+condition,count:row.quantity,weight:g.weight_grams*row.quantity});
 }
 const furniture:Item[]=[
  {key:"room:bench",piece:"bench",name:"Crafting station",detail:"Move the existing station"},
  {key:"room:rack",piece:"rack",name:"Storage rack",detail:"Move the existing rack"}
 ];
 const items=[...carried,...furniture];
 const lookup=(id:string)=>items.find(i=>i.key===id);
 const item=lookup(selected);
 const matches=carried.filter(i=>i.name.toLowerCase().includes(query.trim().toLowerCase()));
 function save(next:string[]){
  setSlots(next);
  try{localStorage.setItem(key,JSON.stringify(next));setError(false)}catch{setError(true)}
 }
 function assign(index:number,id:string){
  if(!lookup(id))return;
  const next=slots.slice(),from=next.indexOf(id);
  if(from!==-1)next[from]=next[index];
  next[index]=id;
  save(next);select(id);
 }
 function choose(index:number){
  const entry=lookup(slots[index]);
  if(open){
   if(item)assign(index,item.key);
   else if(entry)select(entry.key);
   else if(slots[index])save(slots.map((v,i)=>i===index?"":v));
   return;
  }
  if(entry?.piece){select("");move(entry.piece);return}
  select(entry?.key??"");show();
 }
 useEffect(()=>{
  if(!open)return;
  const dialog=ref.current!;
  dialog.showModal();
  return ()=>{dialog.close();search("");select("");dragging("")};
 },[open]);
 useEffect(()=>{
  function press(e:KeyboardEvent){
   if(hidden||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||e.target instanceof HTMLInputElement)return;
   if(!open&&document.querySelector("dialog[open]"))return;
   if(e.code==="KeyI"){e.preventDefault();if(open)close();else show()}
   if(/^Digit[1-6]$/.test(e.code)){e.preventDefault();choose(Number(e.code.slice(-1))-1)}
  }
  window.addEventListener("keydown",press);
  return ()=>window.removeEventListener("keydown",press);
 });
 function icon(i:Item,size:number){
  return i.good?<CommodityArtwork goodId={i.good} size={size}/>:<GameIcon name={i.piece==="bench"?"tools":"inventory"} size={size*.65}/>;
 }
 function dragProps(id:string){
  return {draggable:true,onDragStart:(e:React.DragEvent)=>{e.dataTransfer.setData("text/plain",id);dragging(id)},onDragEnd:()=>dragging("")};
 }
 function bar(){
  return <div className="ri-bar" role="group" aria-label="Hotbar">
   {slots.map((id,index)=>{
    const entry=lookup(id),name=entry?.name||(id?"Unavailable":"Empty");
    return <button key={index} aria-label={"Slot "+(index+1)+" · "+name} title={name} data-active={!!entry&&selected===id}
     {...(open&&entry?dragProps(id):{})}
     onClick={()=>choose(index)} onDragOver={e=>{if(drag)e.preventDefault()}}
     onDrop={e=>{e.preventDefault();if(drag)assign(index,drag);dragging("")}}
     onContextMenu={e=>{e.preventDefault();if(open)save(slots.map((k,i)=>i===index?"":k))}}>
      <kbd>{index+1}</kbd>{entry?icon(entry,43):<span>{id?"–":"+"}</span>}
      {entry?.count!==undefined&&<b>{entry.count.toLocaleString()}</b>}
    </button>
   })}
  </div>
 }
 function card(i:Item){
  return <button key={i.key} aria-pressed={i.key===selected} {...dragProps(i.key)} onClick={()=>select(i.key===selected?"":i.key)}>
   {icon(i,54)}<span>{i.name}<small>{i.detail}</small></span>{i.count!==undefined&&<b>×{i.count.toLocaleString()}</b>}
  </button>
 }
 const c=data.capacity;
 if(hidden)return null;
 if(!open)return <div className="ri-dock">
   <button className="ri-bag" aria-label="Inventory" title="Inventory (I)" onClick={show}><GameIcon name="inventory" size={23}/><kbd>I</kbd></button>{bar()}
 </div>;
 return <dialog className="wh-sheet ri-sheet" ref={ref} aria-label="Inventory" onCancel={e=>{e.preventDefault();close()}}>
  <div className="wh-title"><div><small>Personal effects</small>Inventory</div><button onClick={close}>Back to room ×</button></div>
  <div className="ri-body">
   <div className="ri-stats"><span>{c.used_slots} / {c.slots} slots</span><span>{kg(c.used_grams)} / {kg(c.weight_grams)}</span></div>
   <progress value={c.used_grams} max={Math.max(1,c.weight_grams)} aria-label="Carried weight"/>
   {stale&&<span role="alert">Couldn’t refresh quantities. Showing the last inventory.</span>}
   <input type="search" aria-label="Search inventory" placeholder="Search carried items" value={query} onChange={e=>search(e.target.value)}/>
   <div className="ri-grid">{matches.length?matches.map(card):<span>{query?"No matching items":"Nothing carried"}</span>}</div>
   <h3>Room furniture</h3>
   <div className="ri-grid">{furniture.map(card)}</div>
  </div>
  <div className="ri-bottom">
   <div className="ri-info">
    <strong>{item?item.name+(item.weight!==undefined?" · "+kg(item.weight):""):"Hotbar"}</strong>
    {item&&slots.includes(item.key)&&<button onClick={()=>save(slots.map(k=>k===item.key?"":k))}>Unpin</button>}
    {item&&<button onClick={()=>select("")}>Deselect</button>}
   </div>
   <span>{error?"Hotbar changes could not be saved.":item?"Choose a slot or press 1–6 to assign.":"Drag an item here or select it and tap a slot."}</span>
   {bar()}
  </div>
 </dialog>
}
