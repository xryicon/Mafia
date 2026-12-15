import {money} from "./game";

export type Actor={id:string;name:string;cash:number;stock:Record<string,number>;gang:string};
export type Invite={from:string;to:string;gang:string};
export type Lot={seller:string;item:string;qty:number;price:number;bidder:string;step:number;fee:number};
export type World={players:Actor[];lot:Lot|null;invites:Invite[];messages:{from:string;to:string;text:string}[];events:string[]};
export function startWorld(good:string):World{
 return {players:[
  {id:"a",name:"Ada Vale",cash:25000,stock:{[good]:40},gang:"Harbour Club"},
  {id:"b",name:"Felix Ward",cash:12000,stock:{[good]:10},gang:""}
 ],lot:null,invites:[],messages:[],events:[]};
}
export function log(world:World,text:string){
 world.events=[text,...world.events].slice(0,60);
}
export function integer(n:number,min=1,max=100000000){
 if(!Number.isSafeInteger(n)||n<min||n>max)throw Error("Enter a whole number from "+min+" to "+max.toLocaleString("en-US")+".");
 return n;
}
export function player(w:World,id:string){
 const p=w.players.find(a=>a.id===id);
 if(!p)throw Error("Select a test player.");
 return p;
}
export function participant(w:World,id:string){
 return w.lot?.seller===id||w.lot?.bidder===id;
}
function debit(p:Actor,n:number){
 if(p.cash<n)throw Error(p.name+" needs "+money(n-p.cash)+" more.");
 p.cash-=n;
}
function take(p:Actor,id:string,n:number){
 if((p.stock[id]||0)<n)throw Error(p.name+" has only "+(p.stock[id]||0)+" available.");
 p.stock[id]-=n;
}
export function interact(w:World,actor:string,target:string,action:string,good:string,name:string,n:number,price:number,text:string,fee:number,step:number){
 const a=player(w,actor);
 if(action==="auction"){
  if(w.lot)throw Error("Finish the current auction first.");
  integer(n,1,1000);integer(price);take(a,good,n);
  w.lot={seller:a.id,item:good,qty:n,price,bidder:"",step,fee};
  log(w,a.name+" listed "+n+" × "+name+" at "+money(price)+".");return;
 }
 if(action==="bid"||action==="finish"){
  const l=w.lot;
  if(!l)throw Error("Start an auction first.");
  const seller=player(w,l.seller);
  if(action==="bid"){
   if(a.id===seller.id)throw Error("Switch to a different player to bid.");
   const min=l.price+(l.bidder?l.step:0);

   integer(price,min);
   debit(a,price-(l.bidder===a.id?l.price:0));
   if(l.bidder&&l.bidder!==a.id)player(w,l.bidder).cash+=l.price;
   l.bidder=a.id;l.price=price;log(w,a.name+" bid "+money(price)+".");return;
  }
  const recipient=l.bidder?player(w,l.bidder):seller;
  recipient.stock[l.item]=(recipient.stock[l.item]||0)+l.qty;
  const charge=Math.ceil(l.price*l.fee/100);
  if(l.bidder)seller.cash+=l.price-charge;
  log(w,l.bidder?recipient.name+" won "+l.qty+" × "+name+". "+seller.name+" received "+money(l.price-charge)+" after "+money(charge)+" in fees.":"No bids. Stock returned to "+seller.name+".");
  w.lot=null;return;
 }
 const b=player(w,target);
 if(a.id===b.id)throw Error("Choose two different players.");
 if(action==="trade"){
  integer(n,1,1000);integer(price);
  const gross=n*price,charge=Math.ceil(gross*fee/100);
  take(a,good,n);debit(b,gross);
  b.stock[good]=(b.stock[good]||0)+n;a.cash+=gross-charge;
  log(w,a.name+" sold "+n+" × "+name+" to "+b.name+" for "+money(gross)+". Fee "+money(charge)+".");
 }else if(action==="cash"){
  debit(a,integer(price));b.cash+=price;
  log(w,a.name+" sent "+money(price)+" to "+b.name+".");
 }else if(action==="message"){
  if(!text.trim())throw Error("Enter a message.");
  w.messages=[{from:a.id,to:b.id,text:text.trim().slice(0,500)},...w.messages].slice(0,60);
  log(w,a.name+" sent a test telegram to "+b.name+".");
 }else if(action==="invite"){
  if(!a.gang||b.gang)throw Error("Choose a sender with a gang and a recipient without one.");
  if(w.invites.some(i=>i.from===actor&&i.to===target))throw Error("An invitation is already pending.");
  w.invites.push({from:actor,to:target,gang:a.gang});log(w,a.name+" invited "+b.name+" to "+a.gang+".");
 }else if(action==="accept"||action==="decline"){
  const invite=w.invites.find(i=>i.to===actor&&i.from===target);
  if(!invite||invite.gang!==b.gang||a.gang)throw Error("This invitation is no longer available.");
  if(action==="accept")a.gang=invite.gang;
  w.invites=w.invites.filter(i=>i.to!==actor||(action==="decline"&&i.from!==target));
  log(w,a.name+(action==="accept"?" joined ":" declined ")+invite.gang+".");
 }
}
