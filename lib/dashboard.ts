import type {CityState} from "./city";
import type {GameState} from "./game";
import type {DistrictState, Point} from "./districts";
import type {SeasonState} from "./seasons";
import type {TelegramState, TelegramOffice} from "./telegrams";

export type DashboardMailbox={unread:number;office:Pick<TelegramOffice,"name"|"status"|"available"|"fee"|"district_name"|"district_slug"|"plot_id">};
export type DashboardData={vitals:import("./vitals").PlayerVitals|null;game:GameState;city:CityState|null;district:DistrictState|null;season:SeasonState|null;mailbox:DashboardMailbox|null};
export function mailboxSummary(data:TelegramState):DashboardMailbox {
 const o=data.office;
 return {unread:data.unread,office:{name:o.name,status:o.status,available:o.available,fee:o.fee,district_name:o.district_name,district_slug:o.district_slug,plot_id:o.plot_id}};
}
export function respectProgress(xp:number,settings:Record<string,number>){
 const ranks=[{name:"Soldier",value:settings.rank_soldier},{name:"Caporegime",value:settings.rank_caporegime},{name:"Underboss",value:settings.rank_underboss}].filter(r=>Number.isFinite(r.value)).sort((a,b)=>a.value-b.value);
 const next=ranks.find(r=>r.value>xp),previous=[...ranks].reverse().find(r=>r.value<=xp);
 return {next,percent:next?Math.max(0,Math.min(100,(xp-(previous?.value??0))/(next.value-(previous?.value??0))*100)):100};
}
export function since(value:string,now:number){
 const minutes=Math.max(0,Math.floor((now-Date.parse(value))/60000));
 return minutes<1?"Now":minutes<60?minutes+"m":minutes<1440?Math.floor(minutes/60)+"h":Math.floor(minutes/1440)+"d";
}
export function until(value:string,now:number){
 const minutes=Math.max(0,Math.ceil((Date.parse(value)-now)/60000));
 return minutes===0?"Ready":minutes<60?minutes+"m":minutes<1440?Math.floor(minutes/60)+"h "+minutes%60+"m":Math.ceil(minutes/1440)+"d";
}
// Presentation coordinates for this illustration, not ownership or gameplay settings.
export const atlasAreas:{slug:string;name:string;subtitle:string;icon:string;color:string;label:Point;polygon:Point[]}[]=[
 {slug:"mines-and-quarries",name:"Mines & Quarries",subtitle:"Raw materials",icon:"pickaxe",color:"#a6926b",label:[180,135],polygon:[[45,187],[67,105],[147,56],[224,45],[310,96],[346,143],[270,201],[176,220],[88,213]]},
 {slug:"old-town",name:"Old Town",subtitle:"Bars · Smuggling · Influence",icon:"businesses",color:"#bd7059",label:[274,274],polygon:[[129,296],[198,248],[276,224],[299,179],[308,220],[400,196],[447,242],[370,317],[300,332],[192,330]]},
 {slug:"downtown",name:"Downtown",subtitle:"Banking · Commerce · Power",icon:"bank",color:"#d0ab63",label:[610,267],polygon:[[446,329],[477,243],[526,211],[550,151],[576,154],[606,63],[629,112],[647,146],[666,134],[693,185],[720,171],[755,256],[787,296],[745,338],[628,350],[484,344]]},
 {slug:"the-waterfront",name:"The Waterfront",subtitle:"Shipping · Exports · Player trade",icon:"anchor",color:"#74a587",label:[371,424],polygon:[[124,423],[155,365],[206,339],[366,346],[465,351],[605,356],[649,395],[680,457],[609,508],[539,509],[527,573],[394,565],[338,547],[240,498],[155,515],[169,476],[126,465]]},
 {slug:"industrial-quarter",name:"Industrial Quarter",subtitle:"Factories · Production · Jobs",icon:"production",color:"#7e9daa",label:[997,321],polygon:[[824,288],[858,224],[911,246],[939,210],[974,238],[1026,216],[1062,260],[1109,242],[1159,303],[1170,326],[1117,377],[1000,383],[897,382],[833,346]]},
 {slug:"blackwater-island",name:"Blackwater Island",subtitle:"City prison · Maximum security",icon:"bank",color:"#b1a786",label:[808,148],polygon:[[714,163],[718,119],[788,102],[883,135],[919,176],[869,202],[733,193]]},
 {slug:"drilling-shore",name:"Drilling Shore",subtitle:"Oil · Fuel · Strategic",icon:"rig",color:"#b89a65",label:[1018,505],polygon:[[833,551],[898,439],[959,454],[1003,394],[1040,427],[1090,351],[1139,455],[1039,513],[948,559],[891,578]]}
];
