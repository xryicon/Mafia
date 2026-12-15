"use client";
import {useEffect,useRef,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import "./owner-controls.css";

type Controls={catalog:string[];closed:Record<string,string>;history:{id:number;handle:string;feature:string;closed:boolean;changed_at:string;note:string}[]};
type Gain={tree:string;harvest_gap:number|null;regrow_seconds:number;id:number;handle:string;name:string;player_id:string;created_at:string;delta:number;net:number;flagged:boolean;freq:number;amount:number;reason:string;source_rpc:string;location:string;prior_at:string;request_id:string;building_id:string;quantity_after:number;good_id:string;season_id:string};
const label=(s:string)=>s.replaceAll("-"," ").replace(/^./,c=>c.toUpperCase());
const date=(s:string)=>new Date(s).toISOString().replace("T"," ").replace("Z"," UTC");
const scopes:Record<string,string>={market:"Includes auctions",warehouses:"Rooms and storage",garages:"Rooms and storage",inventory:"Includes room transfers",casino:"Page only",players:"Page only",ledger:"Page only",skills:"Page only",seasons:"Page only",businesses:"Production and collection","bin-diving":"Includes scavenging",auctions:"Auction actions",streets:"Street movement"};
const defaults={seconds:10,hits:4,units:100,only:true,term:""};
export function OwnerControls({activity}:{activity:boolean}){
 const [state,set]=useState<Controls>(),[rows,show]=useState<Gain[]>([]),[busy,wait]=useState(false),[error,fail]=useState(""),[selected,select]=useState(""),[note,message]=useState(""),[filter,search]=useState(""),[query,edit]=useState(defaults),[applied,apply]=useState(defaults),[pages,page]=useState<number[]>([]),[updated,stamp]=useState("");
 const lock=useRef(false);
 async function load(change=false,params=applied,stack=pages){
  if(lock.current)return;
  lock.current=true;wait(true);fail("");
  try{
   const input=activity?{mode:"activity",...params,before:stack.at(-1)}:change?{mode:"switch",feature:selected,closed:!(selected in state!.closed),note}:{mode:"status"};
   const r=await createClient().rpc("owner_controls",{input});
   if(r.error||!r.data)throw Error(r.error?.message||"Unable to load controls.");
   if(activity){show(r.data);apply(params);page(stack)}else{set(r.data);select("");message("")}
   stamp(new Date().toLocaleTimeString());
  }catch(e){fail(e instanceof Error?e.message:"Refresh and try again.")}
  finally{lock.current=false;wait(false)}
 }
 useEffect(()=>{void load()},[]);
 useEffect(()=>{
  if(!activity||pages.length)return;
  const timer=setInterval(()=>{if(!document.hidden)void load()},30000);
  return ()=>clearInterval(timer);
 },[activity,applied,pages]);
 const closing=state&&!(selected in state.closed);
 return <section className="ops-live">
 <header><span>{busy?"Updating…":updated?"Updated "+updated:"Live controls"}{activity&&!pages.length?" · Every 30s":""}</span><button disabled={busy} onClick={()=>load()}>Refresh</button></header>
 {error&&<p role="alert">{error}</p>}
 {activity?<><h2>Item gains · Last 30 days</h2>
 <p>Review repeated gains of the same item by one player in a season. Either threshold or harvesting the same tree before regrowth triggers a flag. Flags are leads for review, never automatic bans.</p>
 <form onSubmit={e=>{e.preventDefault();void load(false,query,[])}}>
 <label>Find activity<input type="search" placeholder="Player, item, source or ID" value={query.term} onChange={e=>edit({...query,term:e.target.value})}/></label>
 {(["hits","units","seconds"] as const).map(k=><label key={k}>{{hits:"Gains ≥",units:"Units ≥",seconds:"Within seconds"}[k]}<input type="number" required min={k==="hits"?2:1} max={k==="seconds"?3600:k==="hits"?10000:1000000000} value={query[k]||""} onChange={e=>edit({...query,[k]:Number(e.target.value)})}/></label>)}
 <label><input type="checkbox" checked={query.only} onChange={e=>edit({...query,only:e.target.checked})}/> Flagged only</label><button disabled={busy}>Apply</button></form>
 <p>Filters apply to this view. New transfers are netted within each transaction. Known purchases and staff grants stay in the full history. Older entries rely on recorded reasons.</p>
 {updated&&!rows.length&&<p>No matching gains. Clear “Flagged only” and apply to see all entries.</p>}
 {rows.slice(0,50).map(r=><details key={r.id}><summary><strong>{r.handle} · +{r.delta} {r.name}</strong> <span>{date(r.created_at)}</span><br/>{r.reason} {r.harvest_gap!=null&&r.harvest_gap<r.regrow_seconds&&<b>{r.tree} · {r.harvest_gap.toFixed(2)}s between harvests · {r.regrow_seconds}s regrowth</b>} {r.flagged&&<b>Review · {r.freq} gains / {r.amount} units in {applied.seconds}s</b>}</summary>
 <p>{r.source_rpc||"Action unavailable"} · {r.location} · Balance {r.quantity_after} · Counted +{r.net}</p>
 <p>Previous counted gain {r.prior_at?date(r.prior_at)+" ("+((Date.parse(r.created_at)-Date.parse(r.prior_at))/1000)+"s earlier)":"unavailable"}</p>
 Player {r.player_id} · Item {r.good_id} · Entry #{r.id}<br/>Season {r.season_id} {r.building_id&&" · Building "+r.building_id} {r.request_id&&" · Request "+r.request_id}
 </details>)}
 <header><button disabled={busy||!pages.length} onClick={()=>load(false,applied,pages.slice(0,-1))}>Previous</button>Page {pages.length+1}<button disabled={busy||rows.length<=50} onClick={()=>load(false,applied,[...pages,rows[49].id])}>Next</button></header>
 </>:state&&<><h2>{Object.keys(state.closed).length} closed · {state.catalog.length} features</h2>
 <p>Changes affect all players. Pages refresh within 20 seconds. Action switches block new requests. Existing timers continue. Account, support and admin access stay available.</p>
 <input aria-label="Find feature" type="search" placeholder="Find a feature" value={filter} onChange={e=>search(e.target.value)}/>
 {selected&&<dialog ref={d=>{if(d&&!d.open)d.showModal()}} onCancel={()=>select("")}><h2>{closing?"Close":"Reopen"} {label(selected)}?</h2>
 <p>Applies to everyone immediately. {scopes[selected]}</p>
 {closing&&<input maxLength={120} placeholder="Optional public message" value={note} onChange={e=>message(e.target.value)}/>}
 {error&&<p role="alert">{error}</p>}
 <header><button disabled={busy} onClick={()=>select("")}>Cancel</button><button disabled={busy} onClick={()=>load(true)}>{closing?"Confirm closure":"Confirm reopening"}</button></header></dialog>}
 <div className="ops-grid">{state.catalog.filter(k=>label(k).toLowerCase().includes(filter.toLowerCase())).map(k=><button key={k} disabled={busy} onClick={()=>{select(k);message("");fail("")}}><strong>{label(k)}</strong>{k in state.closed?<b>Closed · Reopen</b>:<em>Open · Close</em>}<small>{state.closed[k]||scopes[k]||"Game actions"}</small></button>)}</div>
 <h2>Recent changes</h2>{!state.history.length&&<p>No changes yet.</p>}{state.history.map(h=><p key={h.id}>{date(h.changed_at)} · {h.handle} {h.closed?"closed":"reopened"} {label(h.feature)} {h.note}</p>)}</>}
 </section>
}
