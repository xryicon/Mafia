import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// World units are metres. Origin is the ceiling anchor between the two chains.
export async function createPalermo({base='./',models,listener,range=2.5}={}){
 const loader=new GLTFLoader()
 const scenes=await Promise.all(['near','mid','far'].map(async (key,i)=>
   (await (models?loader.parseAsync(models[i],''):loader.loadAsync(base+key+'.glb'))).scene))
 const root=new T.Group(), swing=new T.Group(), lod=new T.LOD()
 root.name='Palermo';root.add(swing);swing.add(lod);lod.position.y=-.864
 const lamps=new Set(), knobs=[]
 scenes.forEach((s,i)=>{
   lod.addLevel(s,[0,4,10][i],.08)
   knobs.push(s.getObjectByName('Dimmer'))
   s.traverse(o=>{if(o.isMesh && ['Warm','Daylight','Crimson','Indicator'].includes(o.material.name))lamps.add(o.material)})
 })
 const light=new T.SpotLight(0xffbb79,0,5,1.05,.72,2)
 light.position.y=-.95;light.target.position.y=-2;swing.add(light,light.target)
 const colliders=[],mat=new T.MeshBasicMaterial({color:0x9cf7c4,wireframe:true})
 function box(x,y,z,w,h,d){
   const b=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
   b.position.set(x,y,z);b.visible=false;b.name='PalermoCollider';swing.add(b)
   b.geometry.computeBoundingBox();colliders.push(b)
 }
 box(0,-.76,0,1.14,.216,.56)
 for(const x of [-.33,0,.33])box(x,-.892,0,.19,.064,.19)
 for(const x of [-.36,.36])box(x,-.31,0,.04,.65,.04)
 box(.342,-.803,.286,.082,.084,.026)
 const local=new T.Box3(),point=new T.Vector3(),inverse=new T.Matrix4(),ray=new T.Ray()
 function intersects(worldBox){
   swing.updateWorldMatrix(true,true)
   return colliders.some(b=>local.copy(b.geometry.boundingBox).applyMatrix4(b.matrixWorld).intersectsBox(worldBox))
 }
 function canUse(position,direction){
   swing.updateWorldMatrix(true,true)
   return colliders.some(b=>{
     ray.set(position,direction).applyMatrix4(inverse.copy(b.matrixWorld).invert())
     return ray.intersectBox(b.geometry.boundingBox,point) && point.applyMatrix4(b.matrixWorld).distanceTo(position)<=range
   })
 }
 let on=true,level=.72,angle=0,velocity=0,audio,osc=[],dead=false
 function sync(){
   const value=on?level:0
   for(const m of lamps)m.emissiveIntensity=value*3.2
   for(const k of knobs)k.rotation.z=2.3-4.6*level
   light.intensity=value*5;light.visible=value>0
   if(audio)audio.gain.gain.setTargetAtTime(value*.055,audio.context.currentTime,.025)
 }
 function enableSound(){
   if(!listener||dead)return
   const ctx=listener.context
   if(ctx.state==='suspended')ctx.resume()
   if(audio)return
   audio=new T.PositionalAudio(listener);audio.position.y=-.8;swing.add(audio)
   audio.setRefDistance(.85);audio.setMaxDistance(9);audio.setVolume(0)
   const mix=ctx.createGain();audio.setNodeSource(mix)
   for(const [hz,vol] of [[60,.6],[120,.25],[240,.075],[360,.025]]){
     const o=ctx.createOscillator(),gain=ctx.createGain()
     o.frequency.value=hz;gain.gain.value=vol;o.connect(gain).connect(mix);o.start();osc.push(o)
   }
   sync()
 }
 function setPower(v){on=!!v;sync()}
 function setBrightness(v){level=T.MathUtils.clamp(v,0,1);sync()}
 function nudge(amount=.19){velocity=T.MathUtils.clamp(velocity+amount,-.55,.55)}
 function interact(pos,dir){
   if(!canUse(pos,dir))return false
   enableSound();setPower(!on);nudge();return true
 }
 function update(dt){
   for(let left=Math.min(dt,.15);left>0;left-=1/120){
     const h=Math.min(left,1/120)
     velocity-=h*(12*Math.sin(angle)+1.16*velocity);angle+=velocity*h
   }
   swing.rotation.x=angle
 }
 function dispose(){
   if(dead)return
   dead=true;root.removeFromParent()
   for(const o of osc){o.stop();o.disconnect()}
   if(audio){audio.disconnect();audio.gain.disconnect()}
   const resources=new Set()
   root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);if(o.material.map)resources.add(o.material.map)}})
   resources.forEach(v=>v.dispose());light.dispose()
 }
 sync()
 return {root,lod,light,colliders,intersects,canUse,interact,nudge,update,enableSound,setPower,setBrightness,dispose,get on(){return on},get brightness(){return level}}
}
