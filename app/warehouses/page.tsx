import {RoomGate,ClosedNotice} from "@/components/feature-gate";
import {requireUser} from "@/lib/auth";
import {createClient} from "@/lib/supabase/server";
import {WarehouseOverview} from "@/components/warehouse-overview";
import {WarehouseRoom} from "@/components/warehouse-room";
import {notFound} from "next/navigation";
import type {InventoryState} from "@/lib/inventory";
export const dynamic="force-dynamic";
export const metadata={title:"Warehouses"};
export default async function Warehouses({searchParams}:{searchParams:Promise<{enter?:string}>}){
 await requireUser("/warehouses");
 const r=await(await createClient()).rpc("inventory_state",{p_offset:0});
 if(r.error||!r.data)throw new Error("Warehouses could not be loaded. Please refresh.");
 const data=r.data as InventoryState,{enter}=await searchParams;
 if(enter){
  const store=data.stores.find(s=>s.id===enter);
  if(!store||!["warehouse","garage"].includes(store.building_type)||store.locked||store.construction_status!=="ready"||
   (store.lease&&(!store.lease.active||!(Date.parse(store.lease.ends_at)>Date.now()))))notFound();
  const {data:closed}=await(await createClient()).rpc("closed_features");
  const key=store.building_type+"s";
  if(closed&&key in closed)return <ClosedNotice note={closed[key]}/>;
  return <RoomGate kind={store.building_type}><WarehouseRoom key={store.id} initial={data} store={store}/></RoomGate>;
 }
 return <WarehouseOverview initial={data}/>;
}
