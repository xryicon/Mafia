import {useEffect,useState} from "react";
import {money} from "@/lib/game";
import {integer,interact,log,participant,player,startWorld,type World} from "@/lib/owner-simulation";
import type {StaffState} from "./staff-panel";
import {CommodityArtwork} from "./commodity-artwork";
import {GameIcon} from "./game-icon";

const modes=[["trade","Trade"],["auction","Auction"],["cash","Cash"],["message","Telegram"],["invite","Gang invite"]];
export function TestPlayers({staff,owner}:{staff:StaffState;owner:string}){
 const goods=staff.goods.map(g=>({id:String(g.id),name:String(g.name)})).sort((a,b)=>a.name.localeCompare(b.name));
 const initial=goods.find(g=>g.id==="whiskey")?.id||goods[0]?.id||"";
 const label=(id:string)=>goods.find(g=>g.id===id)?.name||id;
 const setting=(key:string,fallback:number)=>Number(staff.settings.find(s=>s.key===key)?.value??fallback);
 const fee=setting("market_fee_percent",0),step=setting("auction_min_increment",10);
 const key="blackwater.owner.tests.v1."+owner;
 const [w,set]=useState(()=>startWorld(initial)),[history,remember]=useState<World[]>([]);
 const [actor,pick]=useState("a"),[target,pair]=useState("b"),[mode,tab]=useState("trade");
 const [good,select]=useState(initial),[qty,quantity]=useState("2"),[price,amount]=useState("100"),[text,write]=useState("");
 const [editor,edit]=useState(""),[error,fail]=useState(""),[warning,warn]=useState(false);
 const [ready,load]=useState(false);
 useEffect(()=>{
  try{
   const json=localStorage.getItem(key);
   if(json){
    const value=JSON.parse(json);
    if(value.players?.length>=2&&Array.isArray(value.events)&&Array.isArray(value.messages)&&Array.isArray(value.invites))set(value);
   }
  }catch{warn(true)}
  load(true);
 },[key]);
 const a=w.players.find(p=>p.id===actor)??w.players[0];
 const b=w.players.find(p=>p.id===target&&p!==a)??w.players.find(p=>p!==a)!;
 const who=(id:string)=>w.players.find(p=>p.id===id)?.name||"Removed player";
 const lot=w.lot;
 function store(next:World){
  set(next);fail("");edit("");
  try{localStorage.setItem(key,JSON.stringify(next));warn(false)}catch{warn(true)}
 }
 function change(fn:(next:World)=>void){
  try{
   const next=structuredClone(w);
   fn(next);
   remember([...history.slice(-19),w]);store(next);return true;
  }catch(e){fail(e instanceof Error?e.message:"Could not run simulation.");return false}
 }
 function run(action:string){
  const id=action==="finish"&&lot?lot.item:good;
  if(change(next=>interact(next,a.id,b.id,action,id,label(id),Number(qty),Number(price),text,fee,step))){
   if(action==="message")write("");
   if(action==="bid")amount(String(Number(price)+(lot?.step??step)));
  }
 }
 function swap(){pick(b.id);pair(a.id);edit("");fail("")}
 function actorCard(p:typeof a,first:boolean){
  return <div className="op-person"><label>{first?"Acting as":"Other player"}
   <select value={p.id} onChange={e=>{if(e.target.value===(first?b:a).id)swap();else{(first?pick:pair)(e.target.value);edit("");fail("")}}}>
    {w.players.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}
   </select></label>
   <div className="op-balance">{money(p.cash)}<span>{p.gang||"No gang"}</span></div>
   <div className="op-stock">{Object.entries(p.stock).filter(([,n])=>n>0).map(([id,n])=><button key={id} onClick={()=>select(id)} title={label(id)}><CommodityArtwork goodId={id} size={29}/>{label(id)} × {n}</button>)}
   {!Object.values(p.stock).some(n=>n>0)&&<small>Empty inventory</small>}</div>
   <button className="op-link" onClick={()=>{edit(p.id);fail("")}}>Edit player</button>
  </div>
 }
 if(!ready)return <p>Loading test players…</p>;
 const current=w.players.find(p=>p.id===editor);
 const invitation=w.invites.find(i=>i.from===b.id&&i.to===a.id);
 const options=goods.map(g=><option key={g.id} value={g.id}>{g.name}</option>);
 const openLot=mode==="auction"&&lot;
 const gross=Number(qty)*Number(price);
 return <section className="op-lab">
  <div className="op-title"><div><h2>Test players</h2><p>Private simulation saved in this browser. No real accounts, messages or balances change.</p></div>
   <button className="op-gold" onClick={()=>{edit("new");fail("")}}>+ Add player</button></div>
  {warning&&<p role="alert">Browser storage unavailable. Changes may be lost on reload.</p>}
  {editor&&<form key={editor} className="op-card op-editor" onSubmit={e=>{
   e.preventDefault();const fields=new FormData(e.currentTarget);
   const name=String(fields.get("name")).trim(),gang=String(fields.get("gang")).trim(),item=String(fields.get("good"));
   const id=current?.id??crypto.randomUUID();
   if(change(next=>{
    if(!name||next.players.some(p=>p.id!==id&&p.name.toLowerCase()===name.toLowerCase()))throw Error("Enter a unique test name.");
    const p=current?player(next,id):{id,name,cash:0,stock:{} as Record<string,number>,gang};
    if(!current)next.players.push(p);
    if(p.gang!==gang)next.invites=next.invites.filter(i=>i.from!==id&&i.to!==id);
    p.name=name;p.gang=gang;p.cash=integer(Number(fields.get("cash")),0);
    if(item&&fields.get("units")!=="")p.stock[item]=integer(Number(fields.get("units")),0,100000);
    log(next,(current?"Updated ":"Added ")+name+".");
   })&&!current){pair(a.id);pick(id)}
  }}>
   <h3>{current?"Edit "+current.name:"New test player"}</h3>
   <div className="op-fields"><label>Player name<input name="name" required maxLength={32} defaultValue={current?.name}/></label>
   <label>Cash balance<input name="cash" type="number" min="0" max="100000000" required defaultValue={current?.cash??10000}/></label>
   <label>Gang name<input name="gang" maxLength={32} placeholder="Unaffiliated" defaultValue={current?.gang}/></label>
   <label>Inventory item<select name="good" defaultValue={good}>{options}</select></label>
   <label>Set quantity<input type="number" name="units" min="0" max="100000" placeholder="Keep current" defaultValue={current?"":10}/></label></div>
   <div className="op-row"><button className="op-gold">Save test player</button><button type="button" onClick={()=>{edit("");fail("")}}>Cancel</button>
   {current&&w.players.length>2&&<button type="button" onClick={()=>{
    if(participant(w,current.id)){fail("Finish this player’s auction first.");return}
    if(confirm("Remove "+current.name+" from this simulation?"))change(next=>{
     next.players=next.players.filter(p=>p.id!==current.id);
     next.invites=next.invites.filter(i=>i.from!==current.id&&i.to!==current.id);
     next.messages=next.messages.filter(i=>i.from!==current.id&&i.to!==current.id);log(next,"Removed "+current.name+".");
    })
   }}>Remove player</button>}</div>
  </form>}
  {error&&<p className="op-error" role="alert">{error}</p>}
  <div className="op-pair">{actorCard(a,true)}<button aria-label="Switch players" className="op-swap" onClick={swap}>⇄</button>{actorCard(b,false)}</div>
  <div className="op-card">
   <div className="op-tabs">{modes.map(([id,title])=><button key={id} aria-pressed={mode===id} onClick={()=>{tab(id);fail("");edit("");if(id==="auction"&&lot)amount(String(lot.price+(lot.bidder?lot.step:0)))}}>{title}</button>)}</div>
   {openLot&&<p>{who(openLot.seller)} listed {openLot.qty} × {label(openLot.item)}. {openLot.bidder?who(openLot.bidder)+" leads at "+money(openLot.price)+".":"No bids yet."} Minimum bid {money(openLot.price+(openLot.bidder?openLot.step:0))}.</p>}
   <div className="op-fields">
    {(mode==="trade"||mode==="auction"&&!lot)&&<><label>Goods<select value={good} onChange={e=>select(e.target.value)}>{options}</select></label>
    <label>Units<input type="number" min="1" max="1000" value={qty} onChange={e=>quantity(e.target.value)}/></label></>}
    {["trade","cash","auction"].includes(mode)&&<label>{mode==="trade"?"Unit price":mode==="cash"?"Amount":lot?"Bid amount":"Starting bid"}<input type="number" min="1" value={price} onChange={e=>amount(e.target.value)}/></label>}
    {mode==="message"&&<label>Message to {b.name}<input maxLength={500} placeholder="Write a test telegram" value={text} onChange={e=>write(e.target.value)}/></label>}
   </div>
   {mode==="trade"&&<p>{b.name} pays {money(gross)}. {a.name} receives {money(gross-Math.ceil(gross*fee/100))} after the {fee}% market fee.</p>}
   {mode==="invite"&&<p>{invitation?b.name+" invited "+a.name+" to "+invitation.gang+".":a.gang?"Invite "+b.name+" to "+a.gang+", then switch players to respond.":"Edit the acting player to set a gang name or switch players."}</p>}
   <div className="op-row">{openLot?<><button className="op-gold" onClick={()=>run("bid")}>Place bid</button><button onClick={()=>run("finish")}>Finish auction</button></>:mode==="invite"&&invitation?<><button className="op-gold" onClick={()=>run("accept")}>Accept invitation</button><button onClick={()=>run("decline")}>Decline</button></>:<button className="op-gold" onClick={()=>run(mode)}>{{trade:"Run trade",cash:"Send test cash",auction:"Start auction",message:"Send test telegram",invite:"Invite to gang"}[mode]}</button>}
   <button disabled={!history.length} onClick={()=>{store(history[history.length-1]);remember(history.slice(0,-1))}}>Undo</button></div>
   {mode==="message"&&w.messages.filter(m=>[a.id,b.id].includes(m.from)&&[a.id,b.id].includes(m.to)).map((m,i)=><p key={i}><strong>{who(m.from)} → {who(m.to)}</strong> {m.text}</p>)}
  </div>
  <Examples good={good} name={label(good)} fee={fee} step={step}/>
  <div className="op-card"><div className="op-title"><h3>Simulation history</h3><button onClick={()=>{if(confirm("Replace all local test players and history with the starting pair?")){remember([]);pick("a");pair("b");store(startWorld(initial))}}}>Reset simulation</button></div>
   <div className="op-events" aria-live="polite">{w.events.map((v,i)=><p key={i}><GameIcon name="clock" size={15}/>{v}</p>)}{!w.events.length&&<p>Run a test to see changes here.</p>}</div>
  </div>
 </section>
}

function Examples({good,name,fee,step}:{good:string;name:string;fee:number;step:number}){
 const [report,setReport]=useState<string[]>([]);
 function play(kind:string){
  const copy=startWorld(good);
  const [seller,buyer]=copy.players;
  const act=(from:string,to:string,type:string,price=100)=>interact(copy,from,to,type,good,name,2,price,"Test delivery",fee,step);
  try{
   if(kind==="auction"){
    copy.players.push({id:"c",name:"Nora Reed",cash:step+500,stock:{},gang:""});
    const balance=buyer.cash;
    act("a","b","auction");act("b","a","bid");act("c","a","bid",100+step);
    const refund=buyer.cash===balance;
    act("a","c","finish");
    log(copy,refund?"Felix was refunded in full.":"Refund mismatch. Check the bid ledger.");
   }else if(kind==="invite"){
    act("a","b","invite");act("b","a","accept");act("b","a","message");
   }else{
    buyer.cash=50;
    try{act("a","b","trade")}catch(e){
     if(!(e instanceof Error)||!e.message.includes("needs"))throw e;
     log(copy,"Trade declined. "+e.message);
    }
    act("a","b","cash",150);act("a","b","trade");
    log(copy,"Buyer balance "+money(buyer.cash)+" · Seller balance "+money(seller.cash));
   }
   setReport(copy.events.reverse());
  }catch(e){setReport([e instanceof Error?e.message:"Scenario failed."])}
 }
 return <details className="op-card op-examples"><summary>Try a sample scenario</summary>
  <p>Run a separate example with fresh players. Your saved test players stay unchanged.</p>
  <div className="op-row"><button onClick={()=>play("trade")}>Insufficient cash</button><button onClick={()=>play("auction")}>Outbid and refund</button><button onClick={()=>play("invite")}>Accept and reply</button></div>
  <ol aria-live="polite">{report.map((line,i)=><li key={i}>{line}</li>)}</ol>
 </details>
}
