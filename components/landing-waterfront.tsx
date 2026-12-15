"use client";

import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {GameIcon} from "./game-icon";
import {BetaCountdown} from "./beta-countdown";

const views=[
 ["The Waterfront","harbor.webp"],
 ["Downtown","command-city.jpg"],
 ["The Exchange","exchange.webp"],
];

function Rain({paused}:{paused:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas?.getContext("2d");
  if(!canvas||!ctx||paused)return;
  const drops=Array.from({length:canvas.clientWidth<700?160:560},()=>[Math.random(),Math.random(),Math.random()]);
  let frame=0,last=0;
  const resize=new ResizeObserver(()=>{
   canvas.width=Math.min(3840,Math.round(canvas.clientWidth*devicePixelRatio));
   canvas.height=Math.round(canvas.clientHeight*canvas.width/Math.max(1,canvas.clientWidth));
  });
  resize.observe(canvas);
  function paint(time:number){
   if(!ctx||!canvas)return;
   frame=requestAnimationFrame(paint);
   if(time-last<32)return;
   last=time;
   const {width:w,height:h}=canvas;
   ctx.clearRect(0,0,w,h);
   ctx.lineWidth=Math.max(.65,w/3000);
   for(const [x,y,d] of drops){
    const t=time*(.00035+d*.00042),a=((x-t*.06)%1+1)%1*w,b=(y+t)%1*h,length=(.006+.012*d)*h;
    ctx.strokeStyle="rgba(225,234,242,"+(.03+d*.12)+")";
    ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a-length*.13,b+length);ctx.stroke();
   }
  }
  const visible=new IntersectionObserver(([entry])=>{
   cancelAnimationFrame(frame);
   if(entry.isIntersecting)frame=requestAnimationFrame(paint);
  });
  visible.observe(canvas);
  return ()=>{visible.disconnect();resize.disconnect();cancelAnimationFrame(frame);ctx.clearRect(0,0,canvas.width,canvas.height)};
 },[paused]);
 return <canvas aria-hidden="true" ref={ref}/>;
}

export function Waterfront({startsAt,serverTime}:{startsAt:string;serverTime:string}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(true);
 useEffect(()=>{
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>setPaused(motion.matches);
  sync();motion.addEventListener("change",sync);
  return ()=>motion.removeEventListener("change",sync);
 },[]);
 return <section className="bw-hero">
  <picture className="bw-art"><img alt="" src={"/art/"+views[index][1]} fetchPriority="high"/></picture>
  {index!==2&&<Rain paused={paused}/>}
  <div className="hero-vignette"/>
  <div className="bw-hero-content">
   <div className="bw-hero-copy">
    <p className="eyebrow"><span className="gold-line"/> A PLAYER-DRIVEN CRIME ECONOMY</p>
    <h1>Every fortune<br/>has a <em>dark side.</em></h1>
    <p className="bw-hero-lede">Build your empire on the Blackwater docks.<br className="desktop-break"/> Trade with other players. Set your own price.</p>
   </div>
   <div className="bw-hero-countdown"><BetaCountdown startsAt={startsAt} serverTime={serverTime}/></div>
   <div className="bw-hero-cta"><div className="bw-hero-actions">
    <Link className="button" href="/signup">Play now <GameIcon name="arrow" size={22}/></Link>
    <p className="bw-entry-note">PLAY IN YOUR BROWSER<br/>NO DOWNLOAD REQUIRED</p>
   </div></div>
  </div>
  <div className="bw-hero-bottom">
   <div className="waterfront-discover">
    {index!==2&&<button aria-label={paused?"Resume rain":"Pause rain"} onClick={()=>setPaused(!paused)}>{paused?"▶":"Ⅱ"}</button>}
    <a href="#economy">Discover the economy ↓</a>
   </div>
   <div className="waterfront-scenes">
    <span aria-live="polite"><small>0{index+1} / 03</small>{views[index][0]}</span>
    <button aria-label="Previous scene" onClick={()=>setIndex((index+views.length-1)%views.length)}><GameIcon name="arrow" size={18}/></button>
    <button aria-label="Next scene" onClick={()=>setIndex((index+1)%views.length)}><GameIcon name="arrow" size={18}/></button>
   </div>
  </div>
 </section>;
}
