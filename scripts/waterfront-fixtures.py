"""Blender 4.3: blender -b -P scripts/waterfront-fixtures.py. Metres, Z up."""
import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from waterfront_tools import *
import waterfront_tools as tools
random.seed(1941)
for name,file,rough,metal in [('Walnut','bench',.49,0),('Foundry','patina',.44,.45),('Pine','pine',.72,0),('Manifest','freight',.81,0)]:
 material(name,(1,1,1),metal,rough,file)
material('Shade',(.018,.021,.022),.15,.84)
material('Linen',(.69,.53,.31),0,.76)
material('Lamp',(.9,.6,.3),0,.37)
bs=mats['Lamp'].node_tree.nodes.get('Principled BSDF')
bs.inputs['Emission Color'].default_value=(1,.56,.18,1);bs.inputs['Emission Strength'].default_value=3
def plank(m,x,y,z,w,d,h,edge=.005,a=0):
 v,f,t=tools.parts.setdefault(m+"Board",([],[],[]))
 mats[m+"Board"]=mats[m]
 base=len(v)
 for k in [-1,1]:
  for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
   v.append((x+i*w*.5*cos(a)-k*h*.5*sin(a),y+j*d*.5,z+i*w*.5*sin(a)+k*h*.5*cos(a)))
 f.extend(tuple(base+i for i in q) for q in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
 t.extend([(0,0)]*8)
def close():
 finish()
 for ob in groups[tools.name]:
  if not ob.name.endswith("Board"):continue
  geo=ob.data
  uv=geo.uv_layers.active
  for face in geo.polygons:
   face.use_smooth=False
   pts=[geo.vertices[i].co for i in face.vertices]
   u=(pts[1]-pts[0]).length;v=(pts[2]-pts[1]).length
   scale=1 if ob.active_material.name in ['Manifest','Foundry'] else max(1.25,u,v)
   off=random.random()*.42 if ob.active_material.name in ['Walnut','Pine'] else 0
   for idx,p in zip(face.loop_indices,[(0,0),(1,0),(1,1),(0,1)]):
    uv.data[idx].uv=p if ob.active_material.name in ['Manifest','Foundry'] else (p[0]*u/scale,p[1]*v/scale+off)
  mod=ob.modifiers.new('Rounded edges','BEVEL');mod.width=.004;mod.segments=2;mod.harden_normals=True
  ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
def bolt(x,y,z,r=.012):
 disc('Nickel',(x,y,z),r,.012,'y',6)
def pull(x,y,z,w=.16):
 for s in [-1,1]:
  disc('Bronze',(x+s*w/2,y,z),.021,.019,'y',12)
 tube('Bronze',[(x-w/2,y,z),(x-w/2,y-.029,z-.018),(x-w*.38,y-.049,z-.023),(x+w*.38,y-.049,z-.023),(x+w/2,y-.029,z-.018),(x+w/2,y,z)],.009,10)
def index(x,y,z):
 plank('Bronze',x,y,z,.135,.009,.054)
 plank('Linen',x,y-.006,z,.103,.005,.033)
 for j in range(6):plank('Graphite',x-.039+j*.014,y-.009,z,.004,.002,.013+.006*(j%2))
obj('Spare')
tread((0,0,.391))
# Centre the open casing at the origin; lay on the sidewall.
for points,_,_ in tools.parts.values():
 for i,(x,y,z) in enumerate(points):points[i]=(x,.391-z,y+.107)
for j in range(40):
 a=tau*j/40
 tube('Tread',[(r*cos(a+.05*k),r*sin(a+.05*k),.207) for k,r in enumerate([.304,.32])],.002,5)
close()
obj('Joiner')
# Two drawer pedestals, inset runners and thick laminated top.
for side in [-1,1]:
 x=side*.862
 plank('Shade',x,0,.502,.748,1.016,.87)
 plank('Graphite',x,0,.055,.724,1,.11)
 for s in [-1,1]:
  plank('Foundry',x+s*.364,0,.499,.058,1.108,.905)
  for y in [-.54,.54]:
   plank('Graphite',x+s*.364,y,.054,.084,.085,.108)
   for h in [.106,.874]:bolt(x+s*.364,-.564,h)
 for j,(z,h) in enumerate([(.219,.236),(.448,.205),(.648,.18),(.805,.12)]):
  plank('Walnut',x,-.531,z,.661,.068,h)
  plank('Foundry',x,-.571,z,.615,.024,h-.024)
  pull(x,-.594,z,.202)
  index(x+.218,-.589,z+.007)
  for s in [-1,1]:bolt(x+s*.283,-.59,z-h*.27,.007)
 plank('Bronze',x,-.564,.905,.753,.043,.018)
for i in range(8):plank('Walnut',0,-.525+i*.15,1,2.658,.149,.12)
for side in [-1,1]:
 x=1.294*side
 plank('Graphite',x,0,1.002,.08,1.218,.124)
 for j in range(5):disc('Nickel',(x,-.5+j*.25,1.066),.011,.009,'z',6)
plank('Walnut',0,.345,.19,.99,.42,.074)
plank('Foundry',0,.529,.516,1.15,.037,.66)
# Paper ledger, leather cover, ruled pages, brass spine and pencil.
plank('Enamel',.127,-.11,1.073,.606,.406,.025)
for s in [-1,1]:
 for j in range(4):plank('Linen',.127+s*.144,-.11,1.088+j*.006,.282,.38,.0055)
 for j in range(15):plank('Graphite',.127+s*.143,-.266+j*.022,1.1105,.227,.002,.001)
 for j in range(10):
  plank('Shade',.127+s*.143-.037,-.258+j*.022,1.111,.036+.071*random.random(),.004,.001)
  plank('Shade',.127+s*.143+.078,-.258+j*.022,1.111,.024,.004,.001)
disc('Bronze',(.127,-.11,1.109),.006,.372,'y')
disc('Crimson',(.441,-.165,1.069),.006,.175,'y',6)
# Articulated lamp with a spun enamel hood, bright reflector and cable.
lathe('Graphite',(.914,.093,1.06),[(0,.001),(0,.148),(.013,.158),(.028,.155),(.036,.131),(.045,.126),(.058,.073),(.069,.032),(.07,.001)])
hoop('Bronze',(.914,.093,1.097),.13,.004,'z')
for y in [.071,.115]:
 for a,c in [((.914,y,1.128),(1.095,y,1.57)),((1.095,y,1.57),(.765,y,1.79))]:
  tube('Bronze',[a,c],.01,10)
for x,z in [(.914,1.128),(1.095,1.57),(.765,1.79)]:
 disc('Graphite',(x,.093,z),.037,.084,'y')
 bolt(x,.046,z,.015)
tube('Tire',[(.92,.17,1.09),(1.1,.17,1.49),(1.12,.17,1.59),(.95,.17,1.71),(.75,.13,1.81),(.74,.09,1.73)],.006)
lathe('Enamel',(.765,.093,1.564),[(0,.183),(.008,.188),(.018,.185),(.061,.144),(.088,.115),(.112,.067),(.13,.05),(.201,.048),(.21,.001)],48)
hoop('Bronze',(.765,.093,1.57),.185,.006,'z')
disc('Lamp',(.765,.093,1.565),.178,.009)
# Rear tool rail, parts drawers and individual ring spanners.
plank('Walnut',0,.553,1.373,2.48,.065,.626)
plank('Bronze',-.53,.498,1.598,1.203,.024,.021)
for i in range(8):
 x=-1.024+i*.143;h=.203+i*.031
 for z,r in [(1.566,.03),(1.566-h,.046)]:
  hoop('Nickel',(x,.456,z),r,.009,'y',16)
 tube('Nickel',[(x,.456,1.54),(x,.456,1.604-h)],.012)
 disc('Bronze',(x,.46,1.594),.008,.124,'y',8)
for i in range(3):
 for j in range(3):
  x=.19+.145*i;z=1.13+j*.138
  plank('Foundry',x,.386,z,.142,.252,.135)
  plank('Walnut',x,.254,z,.126,.012,.116)
  disc('Bronze',(x,.233,z),.018,.032,'y',10)
close()
obj('Vise')
lathe('Graphite',(0,0,0),[(0,.001),(0,.177),(.027,.183),(.049,.16),(.056,.138),(.077,.134),(.083,.001)])
for j in range(6):disc('Nickel',(.151*cos(j*tau/6),.151*sin(j*tau/6),.048),.016,.026,'z',6)
plank('Crimson',0,0,.133,.237,.251,.129)
plank('Graphite',0,-.118,.158,.15,.327,.072)
for y in [.086,-.184]:
 plank('Crimson',0,y,.211,.247,.111,.169)
 plank('Crimson',0,y,.27,.325,.104,.081)
 plank('Nickel',0,y,.319,.342,.099,.034)
 for j in range(11):plank('Graphite',-.147+j*.029,y,.336,.002,.094,.001)
disc('Nickel',(0,-.24,.146),.034,.254,'y')
disc('Graphite',(0,-.354,.146),.049,.059,'y')
disc('Nickel',(0,-.356,.151),.011,.291)
for z in [.015,.29]:disc('Bronze',(0,-.356,z),.024,.029)
close()
obj('Shipping')
for j in range(5):plank('Pine',0,0,.079+j*.142,.92,.72,.139)
for s in [-1,1]:
 for z in [.063,.667]:
  plank('Walnut',0,s*.38,z,.956,.046,.09)
  plank('Walnut',s*.477,0,z,.041,.753,.09)
 for x in [-.338,.338]:
  plank('Graphite',x,s*.408,.367,.043,.012,.73)
  for z in [.062,.668]:bolt(x,s*.419,z,.009)
 plank('Manifest',s*.462,0,.381,.012,.266,.266)
 for z in [.006,.729]:plank('Graphite',s*.338,0,z,.043,.817,.012)
plank('Manifest',-.074,-.365,.355,.318,.01,.318)
for j in range(2):
 x=.172+j*.081
 plank('Shade',x,-.366,.388,.013,.01,.107)
 for s in [-1,1]:plank('Shade',x+.014*s,-.366,.433,.043,.01,.013,a=-s*.85)
close()
obj('Dispatch')
plank('Foundry',0,0,.162,.838,.478,.303)
plank('Graphite',0,0,.318,.862,.491,.024)
plank('Crimson',0,0,.383,.865,.499,.113)
for s in [-1,1]:
 x=.279*s
 plank('Bronze',x,-.25,.303,.082,.022,.132)
 plank('Graphite',x,-.271,.308,.038,.019,.083)
 bolt(x,-.283,.308)
 for k in [-1,1]:plank('Nickel',s*.391,k*.219,.058,.079,.062,.098)
pull(0,-.249,.217,.254);index(0,-.244,.113)
tube('Graphite',[(-.139,0,.441),(-.123,0,.504),(-.1,0,.517),(.1,0,.517),(.123,0,.504),(.139,0,.441)],.016)
close()
for garage in [True,False]:
 obj('Lockup' if garage else 'Racking')
 span,depth,pitch,base=(1.2,.89,.86,.16) if garage else (2.25,1.77,1.25,.12)
 count=3 if garage else 4
 high=base+pitch*count
 for i in range(5):
  x=span*(i-2)
  for s in [-1,1]:
   y=s*(depth/2-.04)
   plank('Foundry',x,y,high/2,.095,.091,high)
   plank('Graphite',x,y,.046,.171,.143,.092)
   for j in range(count):
    z=base+pitch*j
    plank('Graphite',x,y,z,.114,.103,.188)
    for k in range(3):bolt(x,y-.058,z+.062*k-.062,.013)
  for j in range(count):
   z=base+pitch*j
   plank('Walnut',x,0,z,.087,depth,.078)
   if i in [0,4]:
    tube('Graphite',[(x,-depth/2+.065,z+.082),(x,depth/2-.065,z+pitch-.082)],.021)
    tube('Graphite',[(x,depth/2-.065,z+.082),(x,-depth/2+.065,z+pitch-.082)],.021)
 for j in range(count+1):
  z=base+pitch*j
  for i in range(4):
   x=span*(i-1.5)
   for k in range(5):
    plank('Walnut',x,depth*((k+.5)/5-.5),z+.025,span-.09,depth/5-.004,.052)
   for s in [-1,1]:
    plank('Foundry',x,s*depth/2,z-.015,span-.085,.042,.101)
    plank('Bronze',x,s*depth/2,z+.045,span-.074,.056,.013)
   if j<count:
    for offset in ([0] if garage else [-.55,.55]):index(x+offset,-depth/2-.028,z-.017)
   if j<count and (i+j)%3==0:
    plank('Graphite',x,depth/2,z+pitch/2,math.hypot(span-.12,pitch-.15),.041,.055,a=(-1)**i*math.atan2(pitch-.15,span-.12))
 close()
obj('Skid')
for x in [-.68,0,.68]:plank('Pine',x,0,.065,.114,1.41,.13)
for j in range(7):plank('Walnut',0,-.6+j*.2,.147,1.82,.188,.034)
close()
parents={}
for label,objects in groups.items():
 parent=b.data.objects.new(label,None);sc.collection.objects.link(parent);parents[label]=parent
 for ob in objects:ob.parent=parent
b.ops.export_scene.gltf(filepath=str(out/'fixtures.glb'),export_apply=True,export_format='GLB')
def put(label,xyz,yaw=0,scale=1,copy=False):
 p=parents[label]
 if copy:
  old=p;p=p.copy();sc.collection.objects.link(p)
  for ob in groups[label]:
   dup=ob.copy();sc.collection.objects.link(dup);dup.parent=p
 p.location=xyz;p.rotation_euler.z=yaw;p.scale=(scale,)*3
put('Joiner',(0,0,0));put('Vise',(-.837,-.38,1.06))
put('Lockup',(0,3.8,0));put('Racking',(0,9,0))
for i in range(4):put('Spare',(-1.85+.023*sin(i),-.11, .214*i),.43*i,1,i>0)
for i in range(4):
 for j in range(2+i%3):put('Skid',((i-1.5)*2.25,9,5.174+.165*j),0,1,i+j>0)
for i,(x,j) in enumerate([(0,0),(2,0),(1,1),(3,1),(2,2),(0,2)]):
 put('Shipping',((x-1.5)*1.2,3.8,.212+j*.86),0,.92,i>0)
for i,(x,j) in enumerate([(1,0),(3,0),(0,1),(2,1),(1,2),(3,2)]):
 put('Dispatch',((x-1.5)*1.2,3.7,.212+j*.86),0,1,i>0)
for i in range(8):
 for j in range(4):
  put('Shipping' if (i+j)%3 else 'Dispatch',((i-3.5)*1.12,8.85,.172+j*1.25),0,1,True)
b.ops.mesh.primitive_plane_add(size=200)
ground=b.context.object;ground.name="Slate";ground.data.materials.append(mats['Graphite'])
sc.world=b.data.worlds.new('Dock studio');sc.world.color=(.055,.084,.121)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for loc,color,size,power in [((-2,-2.5,3.8),(1,.76,.53),2.6,340),((1.1,2.4,3.1),(.48,.73,1),2,540),((3,-2,1.6),(1,.55,.3),1.25,145),((-2,5.4,4),(.85,.77,.56),3,650),((3,6,5),(1,.64,.41),3,500)]:
 b.ops.object.light_add(type='AREA',location=loc)
 o=b.context.object;o.data.color=color;o.data.energy=power;o.data.shape='DISK';o.data.size=size;aim(o,(0,0 if loc[1]<4 else 9,.65))
b.ops.object.camera_add(location=(-2.63,-5.24,2.88));cam=b.context.object;sc.camera=cam;cam.data.lens=48;aim(cam,(-.37,0,.87))
sc.render.engine='CYCLES';sc.cycles.samples=14;sc.cycles.use_denoising=True
sc.render.resolution_percentage=100;sc.render.resolution_x=1500;sc.render.resolution_y=920
sc.render.filepath=str(studio/'Joiner.png')
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=str(studio/'Workshop-Fixtures.blend'))
b.ops.render.render(write_still=True)
cam.location=(1.6,-2.43,2.22);cam.data.lens=42;aim(cam,(0,3.8,1.3))
for o in sc.objects:
 if o.parent and o.parent.location.y<2:o.hide_render=True
sc.render.filepath=str(studio/'Lockup.png')
b.ops.render.render(write_still=True)
cam.location=(-5.6,-3.3,4.83);cam.data.lens=40;aim(cam,(0,9,2.53))
for o in sc.objects:
 if o.parent and o.parent.location.y<6:o.hide_render=True
sc.render.filepath=str(studio/'Racking.png')
b.ops.render.render(write_still=True)
