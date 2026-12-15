import { STREET_AUDIO } from "@/lib/street-audio";

export function roomAudio(canvas: HTMLCanvasElement, garage: boolean) {
 const room = canvas.closest("main")!;
 const control = room.querySelector<HTMLButtonElement>(".wh-sound")!;
 let context: AudioContext | undefined;
 let steps: GainNode | undefined;
 let moving = 0;
 let muted = false;
 try { muted = localStorage.getItem("room-muted") === "1"; } catch {}
 const clips: HTMLAudioElement[] = [];
 function loop(ctx: AudioContext, url: string, volume: number) {
  const clip = new Audio(url);
  clips.push(clip);
  clip.loop = true;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  ctx.createMediaElementSource(clip).connect(gain);
  return gain;
 }
 function init() {
  const ctx = context = new AudioContext();
  const harbor = loop(ctx, STREET_AUDIO.ambience, garage ? .14 : .22);
  const wall = ctx.createBiquadFilter();
  wall.type = "lowpass";
  wall.frequency.value = garage ? 1050 : 2400;
  harbor.connect(wall).connect(ctx.destination);
  steps = loop(ctx, STREET_AUDIO.footsteps, 0);
  steps.connect(ctx.destination);
  const echo = ctx.createDelay(), decay = ctx.createGain();
  echo.delayTime.value = garage ? .038 : .128;
  decay.gain.value = garage ? .13 : .31;
  steps.connect(echo).connect(decay).connect(ctx.destination);
  decay.connect(echo);
 }
 function move(active: boolean,rate=1) {
  const level=active?rate:0;
  if (moving === level) return;
  moving = level;
  if(clips[1]&&active)clips[1].playbackRate=rate;
  if (steps && context) steps.gain.setTargetAtTime(level*.26, context.currentTime, .018);
 }
 function pause() {
  move(false);
  clips.forEach(clip => clip.pause());
  void context?.suspend().catch(()=>{});
 }
 function resume() {
  if (muted || document.hidden || !window.AudioContext) return;
  try {
   if (!context) init();
   if (context?.state !== "running") void context?.resume().catch(()=>{});
   for (const clip of clips) if (clip.paused) void clip.play().catch(()=>{});
  } catch { pause(); }
 }
 // A short padded thud with a lighter contact sound.
 function placed(){
  const ctx=context;
  if(muted||document.hidden||!ctx||ctx.state!=="running")return;
  const now=ctx.currentTime;
  const body=ctx.createOscillator(),level=ctx.createGain();
  body.frequency.setValueAtTime(175,now);
  body.frequency.exponentialRampToValueAtTime(74,now+.07);
  level.gain.setValueAtTime(0,now);
  level.gain.linearRampToValueAtTime(.085,now+.004);
  level.gain.exponentialRampToValueAtTime(.0001,now+.13);
  body.connect(level).connect(ctx.destination);
  body.start(now);body.stop(now+.14);
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.055),ctx.sampleRate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-6*i/samples.length)*.13;
  const tap=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
  tap.buffer=buffer;filter.type="bandpass";filter.frequency.value=1550;filter.Q.value=.75;
  tap.connect(filter).connect(ctx.destination);tap.start(now);
 }
 function label() {
  control.textContent = muted ? "Sound off" : "Sound on";
  control.setAttribute("aria-pressed", String(!muted));
 }
 function toggle() {
  muted = !muted;
  try { localStorage.setItem("room-muted", muted ? "1" : "0"); } catch {}
  label();
  if (muted) pause(); else resume();
 }
 const visibility = () => document.hidden ? pause() : resume();
 const gesture = (e: Event) => { if (e.target !== control) resume(); };
 label();
 control.addEventListener("click", toggle);
 window.addEventListener("pointerdown", gesture);
 window.addEventListener("blackwater:placed",placed);
 window.addEventListener("keydown", gesture);
 window.addEventListener("blur", pause);
 window.addEventListener("focus", resume);
 document.addEventListener("visibilitychange", visibility);
 if (navigator.userActivation?.hasBeenActive) resume();
 return {
  update: (active: boolean,rate=1) => move(active && !muted && !document.hidden,rate),
  dispose() {
   control.removeEventListener("click", toggle);
   window.removeEventListener("pointerdown", gesture);
   window.removeEventListener("blackwater:placed",placed);
   window.removeEventListener("keydown", gesture);
   window.removeEventListener("blur", pause);
   window.removeEventListener("focus", resume);
   document.removeEventListener("visibilitychange", visibility);
   for (const clip of clips) { clip.pause(); clip.removeAttribute("src"); clip.load(); }
   void context?.close().catch(()=>{});
  }
 };
}
