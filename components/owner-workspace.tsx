"use client";
import {useEffect,useState} from "react";
import {OwnerControls} from "./owner-controls";
import {TestPlayers} from "./test-players";
import {GameIcon} from "./game-icon";
import "./owner-office.css";
import Link from "next/link";
import {RobberyOwner} from "./robbery-owner";
import {SkillsOwner} from "./skills-owner";
import {PrisonOwner} from "./prison-owner";
import {BetaOwner} from "./beta-owner";
import {RangeOwner} from "@/components/range-owner";
import {CraftingOwner} from "@/components/crafting-owner";
import {InventoryOwner} from "@/components/inventory-owner";
import {StaffPanel,type StaffState} from "@/components/staff-panel";
import {TelegramAdmin} from "@/components/telegram-admin";
import {DistrictOwner} from "@/components/district-owner";
import {RefineryOwner} from "@/components/refinery-owner";
import {BinDivingOwner} from "@/components/bin-diving-owner";
import {MiningOwner} from "@/components/mining-owner";
import {SeasonPanel} from "@/components/season-panel";
import type {SeasonState} from "@/lib/seasons";
export const ownerSections=[["overview","Control room"],["switches","Feature switches"],["activity","Item activity"],["testing","Test players"],["launch","Closed beta launch"],["moderation","Player moderation"],["prison","Blackwater Island Prison"],["roles","Roles & permissions"],["districts","Districts & properties"],["mines","Mines & Quarries"],["bin-diving","Bin diving & loot"],["robberies","Mugging"],["refineries","Refineries & refining"],["telegrams","Telegram Office"],["inventory","Inventory & storage"],["crafting","Crafting & blueprints"],["skills","Skills & progression"],["shooting-range","Shooting range"],["economy","Economy & production"],["adjustments","Money & assets"],["seasons","Seasons & leaderboards"],["tickets","Support tickets"],["evidence","Sanctions & evidence"],["chat","Chat moderation"],["audit","Audit history"]];
export function OwnerWorkspace({owner,staff,seasons,initialSection="overview"}:{owner:string;staff:StaffState;seasons:SeasonState;initialSection?:string}){
 const [section,setSection]=useState(ownerSections.some(([id])=>id===initialSection)?initialSection:"overview"),[staffData,setStaff]=useState(staff),[seasonData,setSeasons]=useState(seasons);
 useEffect(()=>{setSection(ownerSections.some(([id])=>id===initialSection)?initialSection:"overview");},[initialSection]);
 const [query,search]=useState(""),[player,choose]=useState(""),[filter,find]=useState("");
 const groups=[
  ["Workspace","overview","switches","activity","testing","audit"],
  ["People","moderation","adjustments","roles","tickets","chat","evidence","prison","telegrams"],
  ["City & economy","economy","districts","inventory","crafting","refineries","mines","bin-diving"],
  ["Progression","skills","robberies","shooting-range"],
  ["Operations","launch","seasons"]
 ];
 const icons:Record<string,string>={overview:"home",switches:"lock",activity:"inventory",testing:"people",launch:"clock",moderation:"shield",prison:"lock",roles:"gear",districts:"map",mines:"mountain","bin-diving":"bin",robberies:"operations",refineries:"flame",telegrams:"mail",inventory:"inventory",crafting:"tools",skills:"bolt","shooting-range":"target",economy:"production",adjustments:"coins",seasons:"trophy",tickets:"briefcase",evidence:"shield",chat:"bell",audit:"ledger"};
 const hints:Record<string,string>={switches:"close disable garages warehouses maintenance",activity:"fast suspicious gains items logs",testing:"sandbox simulate trade bid auction invite test account bot",moderation:"warn mute kick ban username rename",adjustments:"grant cash spawn give items goods",districts:"plots buildings leases garage warehouse influence",economy:"fee cooldown rewards jobs business production",audit:"log changes",prison:"jail release",crafting:"recipes",inventory:"capacity storage",skills:"xp levels",tickets:"support reports",launch:"countdown schedule"};
 const title=(key:string)=>ownerSections.find(([id])=>id===key)?.[1]??key;
 const term=query.trim().toLowerCase();
 const filtered=groups.map(([group,...keys])=>[group,...keys.filter(k=>(group+" "+title(k)+" "+(hints[k]??"")).toLowerCase().includes(term))]).filter(g=>g.length>1);
 const live=["moderation","roles","adjustments"].includes(section);
 const matches=staffData.players.filter(p=>String(p.handle).toLowerCase().includes(filter.toLowerCase()));
 function go(next:string){
  const url=new URL(location.href);
  url.searchParams.delete("mine");
  if(next==="overview")url.searchParams.delete("section");else url.searchParams.set("section",next);
  if(next!==section)history.pushState(null,"",url);
  setSection(next);search("");window.scrollTo(0,0);
 }
 useEffect(()=>{
  const back=()=>{const id=new URL(location.href).searchParams.get("section");setSection(ownerSections.some(([k])=>k===id)?id!:"overview");search("")};
  const key=(e:KeyboardEvent)=>{
   if(e.key==="/"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!(e.target as HTMLElement)?.closest?.("input,textarea,select,[contenteditable=true]")&&!document.querySelector("dialog[open]")){
    e.preventDefault();document.getElementById("office-find")?.focus()
   }
  };
  window.addEventListener("popstate",back);window.addEventListener("keydown",key);
  return ()=>{window.removeEventListener("popstate",back);window.removeEventListener("keydown",key)}
 },[]);
 if(!staffData.permissions.includes("roles.manage"))return <div className="control-layout"><h1>Owner access required</h1><Link href="/dashboard">Return to empire</Link></div>;
 const season=seasonData.season;
 const pending=staffData.cases.filter(c=>!c.deleted_at&&!["resolved","closed"].includes(String(c.status))).length;
 return <div className="owner-workspace op">
  <aside className="owner-sidebar">
   <div className="op-mobile"><div className="op-search"><GameIcon name="search" size={17}/><input id="office-find" type="search" placeholder="Find controls" aria-label="Find controls" value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==="Escape")search("");if(e.key==="Enter"&&filtered.length)go(filtered[0][1])}}/><kbd>/</kbd></div>
    <select className="op-nav-jump" aria-label="Go to section" value={section} onChange={e=>go(e.target.value)}>
     {groups.map(([group,...keys])=><optgroup key={group} label={group}>{keys.map(k=><option key={k} value={k}>{title(k)}</option>)}</optgroup>)}
    </select></div>
   <nav aria-label="Owner navigation" data-search={!!term}>
    {filtered.map(([group,...keys])=><div key={group}><small>{group}</small>
     {keys.map(id=><button key={id} aria-current={section===id?"page":undefined} onClick={()=>go(id)}><GameIcon name={icons[id]} size={16}/>{title(id)}</button>)}
    </div>)}
    {!filtered.length&&<p>No controls found.</p>}
   </nav>
   <Link href="/dashboard">← Return to game</Link>
  </aside>
  <div className="owner-main">
   <header className="op-header"><div><small>Blackwater Mafia / Administration</small><h1>Owner panel</h1></div>
    <div><span className={section==="testing"?"op-local":""}>{section==="testing"?"Local simulation":season.name+" · "+season.status}</span><Link href="/dashboard">Open game ↗</Link></div>
   </header>
   {live&&<div className="op-target"><div><strong>Live player controls</strong><small>Choosing a player fills the forms below.</small></div>
    <input type="search" placeholder="Find username" aria-label="Find live player" value={filter} onChange={e=>{find(e.target.value);choose("")}}/>
    <select aria-label="Current live player" value={player} onChange={e=>{choose(e.target.value);find("")}}>
    <option value="">Select a player</option>
    {staffData.players.filter(p=>matches.includes(p)||p.id===player).map(p=><option key={String(p.id)} value={String(p.id)}>{p.handle} · {p.role_id}</option>)}</select>
   </div>}
   {section==="overview"?<>
    <section className="op-hero"><small>Private testing</small><h2>Test player interactions</h2><p>Set up both sides of a trade, bid against another player or check how invitations work.</p><button className="op-gold" onClick={()=>go("testing")}>Open test players <GameIcon name="arrow" size={17}/></button></section>
    <div className="op-metrics">{[["moderation","Players listed",staffData.players.length],["tickets","Open cases",pending],["inventory","Item types",staffData.goods.length],["audit","Recent records",staffData.audit.length]].map(([k,label,value])=><button key={k} onClick={()=>go(String(k))}><GameIcon name={icons[String(k)]}/><strong>{value}</strong>{label}</button>)}</div>
    <div className="op-title"><h2>Live controls</h2><span>Changes affect the game</span></div>
    <div className="op-links">{[["adjustments","Grant cash or items"],["districts","Manage plots and leases"],["economy","Set fees, rewards and timers"],["skills","Tune skill progression"],["crafting","Edit recipes and materials"],["seasons","Review season status"]].map(([id,label])=><button key={id} onClick={()=>go(id)}><GameIcon name={icons[id]}/><span><strong>{title(id)}</strong>{label}</span><GameIcon name="arrow" size={15}/></button>)}</div>
    <div className="op-title"><h2>Open a game page</h2></div>
    <div className="op-pages">{["dashboard","players","market","warehouses","inventory","properties","crafting","gangs","telegrams","bank","skills","casino","support"].map(id=><a key={id} href={"/"+id} target="_blank" rel="noopener">{id} ↗</a>)}</div>
   </>:section==="switches"||section==="activity"?<OwnerControls key={section} activity={section==="activity"}/>:section==="testing"?<TestPlayers owner={owner} staff={staffData}/>:section==="launch"?<BetaOwner value={Number(staffData.settings.find(item=>item.key==="closed_beta_starts_at_unix")?.value??0)} onSaved={value=>setStaff(current=>({...current,settings:current.settings.map(item=>item.key==="closed_beta_starts_at_unix"?{...item,value}:item)}))}/>:section==="prison"?<PrisonOwner players={staffData.players}/>:section==="telegrams"?<TelegramAdmin/>:section==="districts"?<DistrictOwner/>:section==="mines"?<MiningOwner/>:section==="bin-diving"?<BinDivingOwner/>:section==="robberies"?<RobberyOwner/>:section==="refineries"?<RefineryOwner/>:section==="skills"?<SkillsOwner/>:section==="shooting-range"?<RangeOwner/>:section==="crafting"?<CraftingOwner/>:section==="inventory"?<InventoryOwner/>:section==="seasons"?<SeasonPanel initial={seasonData} management embedded onChange={setSeasons}/>:<StaffPanel key={section+player} playerId={player} initial={staffData} section={section} embedded onChange={setStaff}/>}
 </div></div>;
}
