import {useEffect} from "react";
export function RoomEditor({storage,status,act}:{storage:boolean;status:string;act:(key:string)=>void}){
 useEffect(()=>{
  const handle=(e:KeyboardEvent)=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||!["KeyM","KeyR","Escape","Enter","KeyE"].includes(e.code))return;
   e.preventDefault();e.stopPropagation();
   if(!e.repeat)act(e.code);
  };
  window.addEventListener("keydown",handle,true);
  return ()=>window.removeEventListener("keydown",handle,true);
 });
 return <div className="wh-move" role="group" aria-label="Move furniture" data-ready={status==="Ready"}>
  <span role="status">{status==="Ready"?"Ready to place":status}</span>
  <button onClick={()=>act("KeyM")}><kbd>M</kbd>{storage?"Storage":"Station"} ⇄</button>
  <button onClick={()=>act("KeyR")}><kbd>R</kbd>Rotate</button>
  <button onClick={()=>act("Escape")}><kbd>Esc</kbd>Cancel</button>
  <button className="wh-save" disabled={status!=="Ready"} onClick={()=>act("Enter")}><kbd>Click</kbd>Place</button>
 </div>
}
