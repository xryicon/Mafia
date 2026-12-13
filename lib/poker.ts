export const names=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
export const rank=(c:number)=>c%13+2;
export const suit=(c:number)=>Math.floor(c/13);

// Encode category followed by tie breakers in descending significance.
export function score(cards:number[]):number{
 if(cards.length>5)return Math.max(...cards.map((_,i)=>score(cards.filter((_,j)=>i!==j))));
 const ranks=cards.map(rank);
 const count=(r:number)=>ranks.filter(x=>x===r).length;
 const groups=[...new Set(ranks)].sort((a,b)=>count(b)-count(a)||b-a);
 const [a,b]=groups;
 const flush=cards.every(c=>suit(c)===suit(cards[0]));
 const straight=groups.length===5?(a-groups[4]===4?a:groups.join()==='14,5,4,3,2'?5:0):0;
 const kind=straight&&flush?8:count(a)===4?7:count(a)===3&&count(b)===2?6:flush?5:straight?4:count(a)===3?3:count(b)===2?2:count(a)===2?1:0;
 const keys=straight?[straight]:groups;
 let value=kind;
 for(let i=0;i<5;i++)value=value*15+(keys[i]??0);
 return value;
}
export const category=(cards:number[])=>Math.floor(score(cards)/15**5);
export function deal(chips=500):Hand{
 const deck=Array.from({length:52},(_,i)=>i);
 for(let i=51;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 const hand={you:chips-10,rival:990-chips,pot:20,deck:deck.slice(0,9),street:0,due:0,end:'',show:false,note:'Both players posted 10. You act first.'};
 return hand.you&&hand.rival?hand:play(hand,'match');
}
export type Hand={you:number;rival:number;pot:number;deck:number[];street:number;due:number;end:string;show:boolean;note:string};
export const board=(h:Hand)=>h.deck.slice(4,4+[0,3,4,5][h.street]);
export const wager=(h:Hand)=>Math.min(h.you,h.rival,h.street<2?20:40);
export function play(old:Hand,action:'fold'|'match'|'bet',roll=Math.random()){
 if(old.end)return old;
 const h={...old};
 function settle(winner:number,reason:string){
  const half=h.pot/2;
  h.you+=winner>0?h.pot:winner===0?half:0;
  h.rival+=winner<0?h.pot:winner===0?half:0;
  h.end=reason+' · '+(winner===0?'Split pot':winner>0?'You win ':'Vinnie wins ')+h.pot;
  h.pot=0;h.due=0;
  return h;
 }
 if(action==='fold')return settle(-1,'You folded');
 const enemy=h.deck.slice(2,4).concat(board(h));
 const strength=h.street?category(enemy):Number(rank(enemy[0])===rank(enemy[1]));
 const amount=wager(h);
 if(action==='bet'){
  if(!amount||h.due)return old;
  if(roll<(strength===0?.3:strength===1?.08:0))return settle(1,'Vinnie folded');
  h.you-=amount;h.rival-=amount;h.pot+=2*amount;h.note='Vinnie called '+amount+'.';
 }else if(h.due){
  h.you-=h.due;h.pot+=h.due;h.due=0;h.note='You called.';
 }else if(amount&&roll<Math.min(.85,.25+.2*strength)){
  h.rival-=amount;h.pot+=amount;h.due=amount;h.note='Vinnie bets '+amount+'.';
  return h;
 }else h.note='Both checked.';
 if(h.street===3||!h.you||!h.rival){
  h.street=3;h.show=true;
  const best=(i:number)=>score(h.deck.slice(i,i+2).concat(board(h)));
  return settle(best(0)-best(2),'Showdown');
 }
 h.street++;
 return h;
}
