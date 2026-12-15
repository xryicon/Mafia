import {useEffect,useRef,useState} from "react";

export function useIconDrag<T>(drop:(index:number,item:T)=>void){
 const pointer=useRef<{id:number;x:number;y:number;active:boolean;source:HTMLButtonElement}|null>(null);
 const ghost=useRef<HTMLDivElement>(null);
 const suppress=useRef(false);
 const [over,setOver]=useState(-1);
 const [drag,dragging]=useState<T|null>(null);
 function stop(){
  const p=pointer.current;
  pointer.current=null;
  if(p){
   delete p.source.dataset.lifted;
   if(p.source.hasPointerCapture(p.id))p.source.releasePointerCapture(p.id);
  }
  ghost.current?.replaceChildren();
  dragging(null);setOver(-1);
 }
 useEffect(()=>{
  function escape(e:KeyboardEvent){
   if(pointer.current?.active&&e.key==="Escape"){e.preventDefault();e.stopPropagation();suppress.current=true;stop()}
  }
  window.addEventListener("keydown",escape,true);
  window.addEventListener("blur",stop);
  return ()=>{window.removeEventListener("blur",stop);window.removeEventListener("keydown",escape,true)};
 },[]);
 function slotAt(e:React.PointerEvent){
  const button=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>("[data-ri-slot]");
  return button&&ghost.current?.closest("dialog")?.contains(button)?Number(button.dataset.riSlot):-1;
 }
 function dragProps(id:T){
  return {
   draggable:false,
   onPointerDown(e:React.PointerEvent<HTMLButtonElement>){
    if(!e.isPrimary||e.button!==0||pointer.current)return;
    suppress.current=false;
    const source=e.currentTarget;
    source.setPointerCapture(e.pointerId);
    pointer.current={source,x:e.clientX,y:e.clientY,id:e.pointerId,active:false};
   },
   onPointerMove(e:React.PointerEvent<HTMLButtonElement>){
    const p=pointer.current,g=ghost.current;
    if(!p||e.pointerId!==p.id||!g)return;
    if(!p.active){
     if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<6)return;
     const art=p.source.querySelector("picture,svg");
     if(!art)return;
     g.replaceChildren(art.cloneNode(true));
     p.source.dataset.lifted="true";p.active=true;dragging(id);
    }
    const lift=e.pointerType==="touch"?44:0;
    g.style.transform="translate3d("+e.clientX+"px,"+(e.clientY-lift)+"px,0) translate(-50%,-50%)";
    setOver(slotAt(e));
   },
   onPointerUp(e:React.PointerEvent<HTMLButtonElement>){
    const p=pointer.current;
    if(!p||p.id!==e.pointerId)return;
    if(p.active){
     suppress.current=true;
     const index=slotAt(e);
     if(index>=0)drop(index,id);
    }
    stop();
   },
   onLostPointerCapture(e:React.PointerEvent){if(pointer.current?.id===e.pointerId)stop()},
   onPointerCancel(e:React.PointerEvent){if(pointer.current?.id===e.pointerId)stop()},
  };
 }

 const surface={
  onPointerDownCapture:()=>{suppress.current=false},
  onClickCapture:(e:React.MouseEvent)=>{
   if(suppress.current&&e.detail){suppress.current=false;e.stopPropagation();e.preventDefault()}
  }
 };
 return {ghost,drag,over,stop,dragProps,surface};
}
