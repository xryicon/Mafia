export function roomMotion(){
 let height=0,velocity=0,stance=1.67;
 return (keys:Set<string>,dt:number)=>{
  const low=keys.has("control")||keys.has("c");
  const running=keys.has("shift")&&!low;
  if(keys.delete("jump")&&height===0&&!low)velocity=4.2;
  height=Math.max(0,height+velocity*dt-6*dt*dt);
  velocity=height===0?0:velocity-12*dt;
  const target=low?1.06:1.67;
  stance+=(target-stance)*(1-Math.exp(-16*dt));
  if(Math.abs(target-stance)<.001)stance=target;
  return {eye:height+stance,grounded:height===0,speed:low?1.65:running?6.6:4,rate:low?.68:running?1.48:1};
 };
}
