// Six individually faded 400 ms samples in one mono file.
export function woodSteps(){
 let index=0;
 return (context:AudioContext,output:AudioNode,buffer:AudioBuffer)=>{
  const source=context.createBufferSource(),gain=context.createGain();
  source.buffer=buffer;
  source.playbackRate.value=.95+Math.random()*.06;
  gain.gain.value=.78;
  source.connect(gain);gain.connect(output);
  source.start(0,index*.4,.4);
  index=(index+(Math.random()<.8?1:3))%6;
 };
}
