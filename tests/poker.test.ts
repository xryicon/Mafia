import test from 'node:test';
import assert from 'node:assert/strict';
import {deal,play,score,category} from '../lib/poker';
test('wheel, flush and full house ranking',()=>{
 assert.equal(category([12,0,1,2,16]),4);
 assert.ok(score([12,0,1,2,16])<score([0,1,2,3,17]));
 assert.equal(category([0,13,26,1,14,27,9]),6);
 assert.equal(category([12,11,10,9,8,2,5]),8);
});
test('shared royal flush splits all chips',()=>{
 const h=play({...deal(),street:3,deck:[13,14,15,16,8,9,10,11,12]},'match',1);
 assert.equal(h.you,500);assert.equal(h.rival,500);
});
test('bets, calls and short stacks conserve chips',()=>{
 for(let i=10;i<=990;i+=10){
  let h=deal(i);
  for(let j=0;j<9&&!h.end;j++){
   h=play(h,h.due||j%2?'match':'bet',j%2?0:1);
   assert.equal(h.you+h.rival+h.pot,1000);
   assert.ok(Math.min(h.you,h.rival)>=0);
  }
  assert.ok(h.end);
 }
});
