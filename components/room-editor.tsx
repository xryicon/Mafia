import {useEffect,useRef,useState} from "react";
import {original,offsets,type RoomLayout} from "@/lib/room-layout";

export function RoomEditor({garage,plan,save,close}:{garage:boolean;plan:RoomLayout;save:(value:RoomLayout)=>void;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [draft,setDraft]=useState(plan);
 const [error,setError]=useState(false);
 const {side,bench,rack}=offsets(draft,garage);
 useEffect(()=>{ref.current?.showModal()},[]);
 return <dialog ref={ref} aria-label="Arrange room" className="wh-sheet wh-editor" onCancel={e=>{e.preventDefault();close()}}>
  <div className="wh-title"><div><small>{garage?"Garage":"Warehouse"} · Floor plan</small>Arrange room</div><button onClick={close}>Cancel</button></div>
  <div className="wh-design">
   <div className="wh-map" aria-label="Layout preview">
    <span className="wh-rack" style={{left:(garage?50:50-side*37.5)+"%",top:(garage?7+12.5*rack:50+100*rack/24)+"%",width:garage?"86%":"19%",height:garage?"11%":"40%"}}>Storage</span>
    <span className="wh-table" style={{left:(50+side*(garage?36:33))+"%",top:(garage?50+12.5*(bench-.38):50+100*(bench+2.9)/24)+"%",height:garage?"32%":"17%"}}>Craft</span>
    <b>↑<br/>Entry</b>
   </div>
   <div className="wh-controls">
    <fieldset><legend>Crafting station</legend>
     {["Left wall","Right wall"].map((label,i)=><button key={label} aria-pressed={draft.left===(i===0)} onClick={()=>setDraft({...draft,left:i===0})}>{label}</button>)}
    </fieldset>
    {(["bench","rack"] as const).map(key=><label key={key}>{key==="bench"?"Station position":"Storage position"}
      <input type="range" min={garage?0:-4} max={4} step="1" value={draft[key]} onChange={e=>setDraft({...draft,[key]:Number(e.target.value)})}/>
      <span>Back wall <i>Entrance</i></span>
    </label>)}
    <p>Saved on this device for this property. Applying a layout returns you to the entrance.</p>
    {error&&<p role="alert">Couldn’t save. Check browser storage and try again.</p>}
    <div><button onClick={()=>setDraft(original)}>Reset</button><button className="wh-save" onClick={()=>{try{save(draft)}catch{setError(true)}}}>Save layout</button></div>
   </div>
  </div>
 </dialog>
}