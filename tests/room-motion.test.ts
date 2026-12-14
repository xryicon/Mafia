import test from "node:test";
import assert from "node:assert/strict";
import {roomMotion} from "../lib/room-motion";

test("running and crouching change speed and crouching takes priority",()=>{
 const tick=roomMotion(),keys=new Set<string>();
 const normal=tick(keys,.05);
 keys.add("shift");
 assert.ok(tick(keys,.05).speed>normal.speed);
 keys.add("control");
 for(let i=0;i<15;i++)tick(keys,.05);
 const low=tick(keys,.05);
 assert.ok(low.speed<normal.speed&&low.eye<1.1&&low.rate<normal.rate);
 keys.clear();
 for(let i=0;i<15;i++)tick(keys,.05);
 assert.equal(tick(keys,.05).eye,normal.eye);
});
test("jump consumes one press, prevents midair jumps and lands at standing height",()=>{
 for(const fps of [20,60,120]){
  const tick=roomMotion(),keys=new Set(["jump"]);
  let peak=0;
  for(let i=0;i<fps;i++){
   if(i===fps/4)keys.add("jump");
   const state=tick(keys,1/fps);
   peak=Math.max(peak,state.eye);
   if((i+1)/fps<.69)assert.equal(state.grounded,false);
   if((i+1)/fps>.71)assert.equal(state.grounded,true);
  }
  assert.ok(peak>2.39&&peak<2.41);
  assert.equal(tick(keys,1/fps).eye,1.67);
 }
});
