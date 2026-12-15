"use client";
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from "react";
import Link from "next/link";
import {PRISON_PATH,prisonAllowsPath,type PrisonState} from "@/lib/prison";
import {usePathname,useRouter} from "next/navigation";
import {FeatureGate} from "./feature-gate";
import {createClient} from "@/lib/supabase/client";
import {money} from "@/lib/game";
import type {CityState} from "@/lib/city";
import {PlayerAvatar} from "@/components/player-avatar";
import {Brand} from "@/components/brand";
import {GameIcon} from "@/components/game-icon";
import {UsernameForm} from "@/components/username-form";
import {LogoutButton} from "@/components/logout-button";
function UsernameGate(){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{dialog.current?.showModal();},[]);
 return <dialog className="username-gate" ref={dialog} onCancel={e=>e.preventDefault()} aria-labelledby="username-title"><p className="eyebrow">YOUR BLACKWATER IDENTITY</p><h2 id="username-title">Choose your username.</h2><p>Give your empire a name the city will remember.</p><UsernameForm onSaved={()=>window.location.reload()}/><LogoutButton/></dialog>;
}
export function CityChrome({children}:{children:React.ReactNode}){
 const router=useRouter();
 const [custody,setCustody]=useState<PrisonState|null>(null);
 const path=usePathname(),[data,setData]=useState<CityState|null>(null),[stale,setStale]=useState(false);
 const [summary,setSummary]=useState<{unread:number|null}|null>(null);
 const alive=useRef(false),reading=useRef(false),account=useRef<HTMLDetailsElement>(null);
 const refresh=useCallback(async()=>{
  if(reading.current||document.hidden)return;reading.current=true;
  try{
   const client=createClient();
   const [city,mail,prison]=await Promise.allSettled([client.rpc("city_status"),client.rpc("telegram_state"),client.rpc("prison_state")]);
   if(!alive.current)return;
   if(prison.status==="fulfilled"&&!prison.value.error&&prison.value.data)setCustody(prison.value.data);
   if(city.status==="fulfilled"&&!city.value.error&&city.value.data){setData(city.value.data);setStale(false);}else setStale(true);

   const unread=mail.status==="fulfilled"&&!mail.value.error?mail.value.data?.unread:null;
   setSummary({unread:typeof unread==="number"?unread:null});
  }
  catch{if(alive.current)setStale(true);}finally{reading.current=false;}
 },[]);
 useEffect(()=>{
  alive.current=true;void refresh();const timer=window.setInterval(()=>void refresh(),Math.max(15,data?.poll_seconds||30)*1000);
  const visible=()=>{if(!document.hidden)void refresh();};
  document.addEventListener("visibilitychange",visible);window.addEventListener("focus",visible);window.addEventListener("blackwater:identity",visible);window.addEventListener("blackwater:game",visible);
  return ()=>{alive.current=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",visible);window.removeEventListener("focus",visible);window.removeEventListener("blackwater:identity",visible);window.removeEventListener("blackwater:game",visible);};
 },[refresh,data?.poll_seconds]);
 useEffect(()=>{void refresh();},[path,refresh]);
 useLayoutEffect(()=>{if(account.current)account.current.open=false;},[path]);
 useEffect(()=>{
  const close=(e:PointerEvent)=>{if(account.current&&!account.current.contains(e.target as Node))account.current.open=false;};
  const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"){if(account.current?.open){account.current.open=false;account.current.querySelector("summary")?.focus();}}};
  document.addEventListener("pointerdown",close);document.addEventListener("keydown",escape);return()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("keydown",escape);};
 },[]);
 useEffect(()=>{if(custody?.jailed&&!prisonAllowsPath(path))router.replace(PRISON_PATH);},[custody,path,router]);
 useEffect(()=>{const updated=(event:Event)=>setCustody((event as CustomEvent<PrisonState>).detail);window.addEventListener("blackwater:custody",updated);return()=>window.removeEventListener("blackwater:custody",updated);},[]);
 const links=[["/dashboard","Dashboard","home"],["/market","Market","trade"],["/inventory","Inventory","inventory"],["/bank","Bank","bank"],["/gangs","Gangs","people"],["/telegrams","Telegrams","mail"],["/skills","Skills","respect"]];
 const blank=["/properties"].includes(path);
 useEffect(()=>{const update=(event:Event)=>setSummary((event as CustomEvent).detail);window.addEventListener("blackwater:dashboard",update);return()=>window.removeEventListener("blackwater:dashboard",update);},[]);
 const active=(href:string)=>path===href||path.startsWith(href+"/");
 return <div className={"estate-city fresh-city command-city"+(blank?" fresh-page":"")+(path==="/dashboard"?" command-dashboard-page":"")}>
  <header className="estate-header"><Brand href="/dashboard" className="estate-brand" statusHref="/players?online=1" status={<><span className={"presence-dot"+(stale?" offline":"")}/><span>{data&&!stale?data.online_count.toLocaleString("en-US"):"—"} online</span></>}/><span className="command-header-tagline">A PLAYER-DRIVEN CRIME ECONOMY</span><nav className="estate-nav" aria-label="Game navigation">{links.map(([href,name,icon])=><Link href={href} key={href} aria-current={active(href)?"page":undefined}><GameIcon name={icon} size={18}/><span>{name}</span>{href==="/telegrams"&&!!summary?.unread&&<b className="command-nav-badge" aria-hidden="true">{summary.unread}</b>}</Link>)}</nav>
  <div className="estate-player-tools"><div className="header-wallet" aria-label="Cash balance"><span className="wallet-label">CASH</span><strong className="header-cash">{data?money(data.player.cash):"—"}</strong></div>

  <Link className="command-header-bell" href="/telegrams" aria-label="Telegram notifications"><GameIcon name="bell" size={21}/>{!!summary?.unread&&<b aria-hidden="true">{summary.unread}</b>}</Link>
  <details className="estate-account-menu player-menu" ref={account}>
   <summary aria-label="Player menu" title="Player menu">
    <PlayerAvatar className="don-portrait" src={data?.avatar_url} size={36}/>
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m3 6 5 5 5-5"/></svg>
   </summary>
   <div className="player-popover" onClick={e=>{if((e.target as Element).closest("a")&&account.current)account.current.open=false;}}>
    <Link href="/profile"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="7" r="4"/><path d="M4 21v-1a8 6 0 0 1 16 0v1Z"/></svg>My profile</Link>
    {data?.permissions?.includes("roles.manage")&&<Link href="/owner"><GameIcon name="gear" size={19}/>Admin Panel</Link>}
    <Link href="/seasons?view=rankings"><GameIcon name="trophy" size={19}/>Leaderboards</Link>
    <Link href="/support"><GameIcon name="mail" size={19}/>Support</Link>
    <Link href="/account"><GameIcon name="shield" size={19}/>Account &amp; security</Link>
    <LogoutButton><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H4v16h6M10 12h11m-5-5 5 5-5 5"/></svg></LogoutButton>
   </div>
  </details></div></header>
  {stale&&<div className="estate-connection" role="status">Connection paused. <button onClick={()=>void refresh()}>Refresh city status</button></div>}
  <main id="main">{custody?.jailed&&!prisonAllowsPath(path)?<p className="control-layout">Transferring you to Blackwater Island Prison…</p>:<FeatureGate path={path}>{children}</FeatureGate>}</main>
  {!blank&&<footer className="estate-footer"><Brand href="/dashboard"/><p>A PLAYER-DRIVEN CRIME ECONOMY <span>│</span> AMBITION LIVES HERE.</p><nav aria-label="Game information"><Link href="/seasons">Seasons</Link><Link href="/players">Players</Link><Link href="/support">Help</Link></nav><small>SAME PLAYERS.<br/>A DIFFERENT TOMORROW.</small></footer>}
  {data&&!data.username_claimed&&<UsernameGate/>}
 </div>;
}
