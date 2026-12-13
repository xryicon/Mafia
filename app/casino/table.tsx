'use client';
import Link from 'next/link';
import {useState} from 'react';
import {deal,play,board,category,names,suit,rank,wager} from '@/lib/poker';
import {PokerRoom} from '@/components/poker-room';
import './casino.css';

function Cards({cards,hidden=false}:{cards:number[],hidden?:boolean}){
 return <div className="poker-cards">{cards.map((c,i)=>hidden?
 <span className="back" key={i}>BW</span>:
 <span key={i} style={{color:suit(c)<2?'#aa2930':'#132324'}}>{'23456789TJQKA'[rank(c)-2].replace('T','10')}<b>{'♥♦♠♣'[suit(c)]}</b></span>)}</div>
}
export default function Casino(){
 const [hand,set]=useState<ReturnType<typeof deal>|null>(null);
 const h=hand??{you:500,rival:500,pot:0,street:0,deck:[],end:'',show:false,note:'Take a seat to deal your first hand.',due:0};
 const shared=board(h),own=h.deck.slice(0,2),enemy=h.deck.slice(2,4);
 const over=!h.you||!h.rival;
 return <div className="casino">
 <Link href="/dashboard">← Dashboard</Link>
 <header><h1>Casino</h1><span>THE WATERFRONT　 /　 TABLE 01</span></header>
 <section aria-label="Poker table">
 <PokerRoom chips={[h.you,h.rival,h.pot]}/>
 <div className="seat"><strong>Vinnie · CPU　 🟡 {h.rival}</strong>
 <Cards cards={hand?enemy:[0,1]} hidden={!h.show}/>
 {h.show&&<small>{names[category(enemy.concat(shared))]}</small>}</div>
 <div className="community"><strong>{hand?['Pre-flop','Flop','Turn','River'][h.street]:'Texas Hold’em'}　·　Pot {h.pot}</strong>
 {shared.length?<Cards cards={shared}/>:<h2>♠ BLACKWATER ♠</h2>}</div>
 <div className="seat player">{hand&&<Cards cards={own}/>}
 <strong>You　 🟡 {h.you}</strong>
 {shared.length>0&&<small>{names[category(own.concat(shared))]}</small>}</div>
 </section>
 <footer><p role="status">{h.end||h.note}</p>
 {!hand||h.end?<button onClick={()=>set(deal(!hand||over?500:h.you))}>{!hand?'Deal me in':over?'New match':'Next hand'}</button>:
 <><button onClick={()=>set(play(h,'fold'))}>Fold</button>
 <button onClick={()=>set(play(h,'match'))}>{h.due?'Call '+h.due:'Check'}</button>
 {!h.due&&<button disabled={!wager(h)} onClick={()=>set(play(h,'bet'))}>Bet {wager(h)}</button>}</>}
 </footer>
 <p>Practice chips only. Each player starts with 500. Leaving the room resets the match.</p>
 <details><summary>How to play</summary><p>Both post 10 each hand. You act first. Check or bet 20 before and after the flop, then 40 on the turn and river. One bet per round. Call to match Vinnie’s bet or fold to concede. The best five cards from your two and the five shared cards win. Ties split the pot. Empty your opponent’s stack to win the match.</p></details>
 </div>
}
