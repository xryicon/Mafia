"use client";
import {createContext,useContext,useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import Link from "next/link";
const Closed=createContext<Record<string,string>>({});
export const useClosures=()=>useContext(Closed);
export function ClosedNotice({note}:{note:string}){
 return <section className="control-layout"><h2>Temporarily closed</h2><p>{note||"Please check back later."}</p><Link href="/dashboard">Back to dashboard</Link></section>
}
export function FeatureGate({path,children}:{path:string;children:React.ReactNode}){
 const [closed,set]=useState<Record<string,string>>({});
 useEffect(()=>{
  let alive=true;
  async function check(){
   const {data,error}=await createClient().rpc("closed_features");
   if(alive&&!error&&data)set(data);
  }
  void check();
  const id=setInterval(check,20000);
  window.addEventListener("focus",check);
  return ()=>{alive=false;clearInterval(id);window.removeEventListener("focus",check)}
 },[path]);
 const key=path.split("/")[1];
 return <Closed.Provider value={closed}>{key!=="warehouses"&&Object.hasOwn(closed,key)?<ClosedNotice note={closed[key]}/>:children}</Closed.Provider>
}
export function RoomGate({kind,children}:{kind:string;children:React.ReactNode}){
 const closed=useClosures(),key=kind+"s";
 return key in closed?<ClosedNotice note={closed[key]}/>:children;
}