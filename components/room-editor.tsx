import {useEffect,useState} from "react";
import {original,type RoomLayout} from "@/lib/room-layout";

export function RoomEditor({garage,initial,storage,switchPiece,preview,finish}:{garage:boolean;initial:RoomLayout;storage:boolean;switchPiece:()=>void;preview:(v:RoomLayout)=>void;finish:(save:boolean)=>void}){
 const rack=storage;
 const [draft,setDraft]=useState(initial);
 const [error,setError]=useState(false);
 const key=rack?"rack":"bench";
 function change(next:RoomLayout){setDraft(next);preview(next)}
 function action(code:string){
  switch(code){
   case "KeyM":switchPiece();break;
   case "ArrowUp":case "ArrowDown":{
    const n=Math.max(garage?0:-4,Math.min(4,draft[key]+(code==="ArrowUp"?-1:1)));
    if(n!==draft[key])change({...draft,[key]:n});
    break;
   }
   case "ArrowLeft":case "ArrowRight":{
    const left=code==="ArrowLeft";
    if(garage&&rack)change({...draft,turned:left,left:false});
    else change({...draft,turned:false,left:rack?!left:left});
    break;
   }
   case "KeyF":
    if(garage)change({...draft,turned:rack,left:!rack,flush:true,...(rack?{rack:0}:{})});
    else change({...draft,[rack?"flushRack":"flush"]:true});
    break;
   case "KeyR":change(original);break;
   case "Escape":finish(false);break;
   case "Enter":try{finish(true)}catch{setError(true)}break;
   default:return false;
  }
  return true;
 }
 useEffect(()=>{
  const handle=(e:KeyboardEvent)=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   if(e.repeat&&!e.code.startsWith("Arrow"))return;
   if(action(e.code)){e.preventDefault();e.stopPropagation()}
  };
  window.addEventListener("keydown",handle,true);
  return ()=>window.removeEventListener("keydown",handle,true);
 });
 return <div className="wh-move" role="group" aria-label="Move furniture">
  <button onClick={()=>action("KeyM")}><kbd>M</kbd>{rack?"Storage":"Station"} ⇄</button>
  {(["Left","Up","Down","Right"] as const).map((dir,i)=><button key={dir} aria-label={"Move "+dir.toLowerCase()} onClick={()=>action("Arrow"+dir)}>{["←","↑","↓","→"][i]}</button>)}
  <button onClick={()=>action("KeyF")}><kbd>F</kbd>Window</button>
  <button onClick={()=>action("KeyR")}><kbd>R</kbd>Reset</button>
  <button onClick={()=>action("Escape")}><kbd>Esc</kbd>Cancel</button>
  <button className="wh-save" onClick={()=>action("Enter")}><kbd>Enter</kbd>Place</button>
  {error&&<span role="alert">Couldn’t save. Check browser storage.</span>}
 </div>
}
