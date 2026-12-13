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
  if(store.building_type==="garage"){
   const result=await(await createClient()).rpc("street_vehicle_state");
   const vehicles:import("@/lib/street-operations").StoredVehicle[]|undefined=result.data?.vehicles;
   const parked=vehicles?.filter(v=>v.building_id===store.id);
   return <WarehouseRoom store={store} vehicle={parked?.[0]?.name} count={parked?.length}/>;
  }
  return <WarehouseRoom store={store}/>;
 }
 return <WarehouseOverview initial={data}/>;
}
