export type RoomLayout={left:boolean;bench:number;rack:number;flush?:boolean;flushRack?:boolean;turned?:boolean};
export const original:RoomLayout={left:false,bench:0,rack:0};
export function readLayout(key:string):RoomLayout{
 try{
  const v=JSON.parse(localStorage.getItem(key)||"null");
  if(typeof v?.left==="boolean"&&Number.isInteger(v.bench)&&Math.abs(v.bench)<=4&&Number.isInteger(v.rack)&&Math.abs(v.rack)<=4)return {left:v.left,bench:v.bench,rack:v.rack,flush:v.flush===true,flushRack:v.flushRack===true,turned:v.turned===true&&!v.left};
 }catch{}
 return original;
}
export function offsets(plan:RoomLayout,garage:boolean){
 return {turned:garage&&!!plan.turned,push:plan.flush?(garage ? .07 : 2.04):0,slide:plan.flushRack&&!garage ? .94 : 0,side:plan.left?-1:1,bench:(garage?Math.max(0,plan.bench):plan.bench)*(garage ? .25 : 1),rack:(garage?Math.max(0,plan.rack):plan.rack)*(garage ? .09 : .5)};
}
