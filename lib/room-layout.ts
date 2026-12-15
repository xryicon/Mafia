export type RoomLayout={left:boolean;bench:number;rack:number;flush?:boolean;flushRack?:boolean;turned?:boolean;placed?:Partial<Record<Piece,Spot>>};
export const original:RoomLayout={left:false,bench:0,rack:0};
export function readLayout(key:string):RoomLayout{
 try{
  const v=JSON.parse(localStorage.getItem(key)||"null");
  if(typeof v?.left==="boolean"&&Number.isInteger(v.bench)&&Math.abs(v.bench)<=4&&Number.isInteger(v.rack)&&Math.abs(v.rack)<=4)return {placed:{...(validSpot(v.placed?.bench)?{bench:v.placed.bench}:{}),...(validSpot(v.placed?.rack)?{rack:v.placed.rack}:{})},left:v.left,bench:v.bench,rack:v.rack,flush:v.flush===true,flushRack:v.flushRack===true,turned:v.turned===true&&!v.left};
 }catch{}
 return original;
}
export function offsets(plan:RoomLayout,garage:boolean){
 return {turned:garage&&!!plan.turned,push:plan.flush?(garage ? .07 : 2.04):0,slide:plan.flushRack&&!garage ? .94 : 0,side:plan.left?-1:1,bench:(garage?Math.max(0,plan.bench):plan.bench)*(garage ? .25 : 1),rack:(garage?Math.max(0,plan.rack):plan.rack)*(garage ? .09 : .5)};
}
export type Piece="bench"|"rack";
export type Spot={x:number;z:number;r:number};
export type Placement={piece:Piece;spot:Spot;reason:string};
export type PlacementControl={target:Placement|null;rotation:number;status:(s:string)=>void};
export type Rect={x:number;z:number;w:number;d:number};
export function validSpot(p:Spot){
 return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<8&&Math.abs(p.z)<12&&Number.isInteger(p.r)&&p.r>=0&&p.r<4;
}
export function centers(layout:RoomLayout,garage:boolean){
 const {side,turned,bench,rack,push,slide}=offsets(layout,garage);
 return {
  bench:turned?{x:.61+bench,z:-3.26-push,r:0}:{x:side*((garage?2.18:5.21)+push),z:(garage?-.38:2.9)+bench,r:side===1?3:1},
  rack:garage?(turned?{x:-2.45+rack,z:-1.08,r:1}:{x:0,z:-3.44+rack,r:0}):{x:side*(-6-slide),z:rack,r:side===1?1:3}
 };
}
export function positions(layout:RoomLayout,garage:boolean){
 const items={...centers(layout,garage),...layout.placed};
 for(const piece of ["bench","rack"] as const){
  const p=items[piece],limit=limits(piece,p,garage);
  items[piece]={...p,x:Math.max(-limit.x,Math.min(limit.x,p.x)),z:Math.max(-limit.z,Math.min(limit.z,p.z))};
 }
 return items;
}
export function footprint(piece:Piece,p:Spot,garage:boolean):Rect{
 const w=piece==="bench"?1.34:garage?2.49:4.59;
 const d=piece==="bench" ? .66 : garage ? .49 : .93;
 return {x:p.x,z:p.z,w:p.r%2?d:w,d:p.r%2?w:d};
}
export function distance(box:Rect,x:number,z:number){
 return Math.hypot(Math.max(0,Math.abs(box.x-x)-box.w),Math.max(0,Math.abs(box.z-z)-box.d));
}
export function overlap(a:Rect,b:Rect,gap=.04){
 return Math.abs(a.x-b.x)<a.w+b.w+gap&&Math.abs(a.z-b.z)<a.d+b.d+gap;
}
export function obstacles(layout:RoomLayout,garage:boolean){
 const {rack,slide,side}=offsets(layout,garage);
 if(garage)return [];
 return [[-4.19-slide,2.52+rack,.57,.53],[-4.4-slide,3.74+rack,.59,.54],[-5-slide,5.26+rack,1.43,.60],[-5.15-slide,-6+rack,1.36,.74],[4.86,-6.42,1.44,1.6]]
 .map(([x,z,w,d])=>({x:x*side,z,w,d}));
}
// Loose garage props can rest along either wall, keeping the entrance clear.
export function garageProps(layout:RoomLayout,items:Rect[]){
 const {side,rack,turned}=offsets(layout,true);
 const sign=turned?1:-side;
 for(const x of [sign,-sign]){
  const boxes=[{x:x*2.39,z:-1.84+rack,w:.48,d:.7},{x:x*2.46,z:.28,w:.43,d:.67}];
  if(boxes.every(b=>items.every(a=>!overlap(a,b,0))))return {sign:x,boxes,rear:false};
 }
 const rear=[{x:1.14-rack,z:-3.39,w:.7,d:.48},{x:-.98,z:-3.46,w:.67,d:.43}];
 const fits=rear.every(b=>items.every(a=>!overlap(a,b,0)));
 return {sign:-1,boxes:fits?rear:[],rear:true};
}

// Inner face of the oak sill plus a small gap for trim and rounding.
export function limits(piece:Piece,p:Spot,garage:boolean){
 const b=footprint(piece,p,garage);
 return {x:(garage?2.62:7.42)-b.w,z:(garage?3.92:11.92)-b.d};
}
