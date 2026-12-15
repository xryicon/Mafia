import {useLayoutEffect,useMemo,useRef,useState} from "react";
import type {InventoryState} from "@/lib/inventory";

type Preview={key:string;position:number;version:number};

export function useSlotMotion(data:InventoryState){
 const grid=useRef<HTMLDivElement>(null);
 const [preview,setPreview]=useState<Preview|null>(null);
 const positions=useRef(new Map<string,{left:number;top:number}>());
 const slots=useMemo(()=>{
  const next=new Map(data.layout.map(x=>[x.position,x.item_key]));
  if(preview&&preview.version===data.version){
   const from=data.layout.find(x=>x.item_key===preview.key)?.position;
   if(from!==undefined){
    const displaced=next.get(preview.position);
    if(displaced)next.set(from,displaced);
    else next.delete(from);
    next.set(preview.position,preview.key);
   }
  }
  return next;
 },[data.layout,data.version,preview]);

 // Animate the cards between fixed slots so scrolling cannot change the path.
 useLayoutEffect(()=>{
  const items=grid.current?.querySelectorAll<HTMLElement>("[data-item-key]");
  const previous=positions.current;
  const current=new Map<string,{left:number;top:number}>();
  positions.current=current;
  if(!items)return;
  const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for(const item of items){
   const key=item.dataset.itemKey!;
   const cell=item.closest<HTMLElement>(".inv-slot")!;
   const rect={left:cell.offsetLeft,top:cell.offsetTop};
   const old=previous.get(key);
   current.set(key,rect);
   if(!old||reduce||!item.animate)continue;
   const dx=old.left-rect.left,dy=old.top-rect.top;
   if(!dx&&!dy)continue;
   item.animate([
    {transform:`translate(${dx}px,${dy}px) scale(.96)`,opacity:.74,zIndex:2},
    {transform:"translate(0,0) scale(1)",opacity:1,zIndex:2}
   ],{duration:195,easing:"cubic-bezier(.2,.8,.25,1)"});
  }
 },[slots]);
 return {grid,slots,setPreview};
}
