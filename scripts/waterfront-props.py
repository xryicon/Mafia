"""Blender 4.3: blender -b -P scripts/waterfront-props.py
Local coordinates are metres, Z up, fronts face -Y. GLB conversion is Y up.
"""
import sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from waterfront_tools import *
obj('Zephyr')
lathe('Enamel',(0,0,0),[(0,.001),(0,.121),(.007,.129),(.016,.128),(.021,.116),(.033,.111),(.04,.087),(.071,.058),(.11,.041),(.17,.032),(.19,.044),(.205,.039),(.212,.001)])
for h,r in [(.014,.129),(.037,.095),(.175,.036)]:hoop('Bronze',(0,0,h),r,.003,'z')
disc('Nickel',(0,0,.207),.043,.136,'x')
tube('Enamel',[(-.156,.03,.403),(-.156,.03,.31),(-.126,.03,.26),(0,.03,.202),(.126,.03,.26),(.156,.03,.31),(.156,.03,.403)],.016,12)
lathe('Enamel',(0,0,.403),[(-.052,.01),(-.051,.095),(.06,.099),(.102,.088),(.133,.046),(.134,.001)],48,'y')
for j in range(3):hoop('Bronze',(0,.05+j*.012,.403),.098-j*.002,.0028)
for side in [-1,1]:disc('Bronze',(side*.16,.03,.403),.025,.021,'x')
for k in range(4):
 rows=[]
 for j in range(21):
  t=j/20;r=.023+.187*t;half=(.13+.45*sin(pi*t)**.52)*(1-t**18)**.5
  row=[]
  for i in range(9):
   v=i/4-1;a=k*pi/2+.63*t+v*half
   row.append((r*cos(a),-.069+.032*v*sin(pi*t)**.6-.009*v*v,.403+r*sin(a)))
  rows.append(row)
 grid('Bronze',rows,reverse=True)
for y,r in [(-.137,.061),(-.124,.126),(-.103,.187),(-.069,.224),(-.018,.229),(.005,.213)]:hoop('Graphite' if r<.2 else 'Bronze',(0,y,.403),r,.0032)
for i in range(28):
 a=i*tau/28
 tube('Graphite',[(r*cos(a),y,.403+r*sin(a)) for y,r in [(-.142,.038),(-.125,.129),(-.103,.187),(-.069,.224),(-.045,.23),(-.018,.229),(.005,.213),(.01,.098)]],.0018,6)
disc('Enamel',(0,-.139,.403),.049,.012,'y')
hoop('Bronze',(0,-.146,.403),.046,.003)
disc('Bronze',(0,-.15,.403),.013,.018,'y')
for i in range(7):
 a=i*tau/7;disc('Nickel',(.034*cos(a),-.147,.403+.034*sin(a)),.0025,.005,'y',8)
tube('Tire',[(0,.06,.025),(.04,.15,.008),(.15,.16,.006),(.24,.1,.006),(.265,.04,.006),(.31,.015,.006)],.005)
disc('Tire',(.338,.015,.017),.018,.066,'x')
for dy in [-.008,.008]:disc('Bronze',(.383,.015+dy,.017),.0025,.026,'x')
finish()
obj('Roadmaster')
p=(0,0,.391)
tread(p)
lathe('Nickel',p,[(-.104,.206),(-.111,.199),(-.108,.185),(-.053,.174),(-.05,.14),(-.086,.12),(-.09,.09),(-.058,.01),(.09,.01),(.093,.20),(-.104,.206)],64,'y')
for i in range(12):
 a=tau*i/12
 disc('Graphite',(.157*cos(a),-.058,.391+.157*sin(a)),.016,.009,'y',16)
 if i%2==0:disc('Bronze',(.105*cos(a),-.095,.391+.105*sin(a)),.012,.024,'y',6)
lathe('Nickel',p,[(-.135,.001),(-.132,.035),(-.121,.064),(-.099,.08),(-.085,.08)],36,'y')
finish()
for m in ['Oil','Grease']:
 obj(m)
 h=.285 if m=='Oil' else .19
 lathe(m,(0,0,0),[(.006,.105),(h,.105)],48,'z',2,-pi/2)
 for y in [.006,h]:hoop('Nickel',(0,0,y),.105,.005,'z',36)
 disc('Graphite',(0,0,h),.102,.006)
 hoop('Nickel',(0,0,h+.004),.082,.002,'z',32)
 disc('Bronze',(.05,0,h+.014),.028,.022)
 for j in range(20):disc('Graphite',(.05+.027*cos(j*tau/20),.027*sin(j*tau/20),h+.014),.0014,.014,'z',6)
 finish()
obj('Coffee')
rows=[]
for j in range(37):
 t=j/36;row=[]
 for i in range(49):
  a=tau*i/48
  r=.32*(.83+.18*sin(pi*t)-.72*max(0,(t-.71)/.2)**1.4) if t<.91 else .056+(t-.91)*.64
  r+=.017*sin(28*t+4*sin(3*a)+2*a)*(1-t)**2+.019*sin(11*a+2*sin(6*t))*sin(pi*t)**2
  r+=.009*cos(7*a+4*t)+.014*sin(3*a+t)+(.004+.022*t**4)*cos(14*a+.5*sin(18*t))
  row.append((r*sin(a)+.082*t*t,-.79*r*cos(a),.89*t+.022*cos(4*a)*t**3))
 rows.append(row)
grid('Jute',rows,5,3)
for i in range(5):hoop('Cord',(.07,0,.802+i*.009),.063,.006,'z',24)
for i in [12,36]:
 tube('Cord',[r[i] for r in rows],.005)
 for j in range(1,32,2):tube('Ivory',[rows[j][i-1],rows[j+1][i+1]],.002)
disc('Jute',(0,0,.005),.245,.01)
finish()
obj('Porter')
for s in [-1,1]:
 x=s*.252
 tube('Crimson',[(x,0,.04),(x,.16,1.22),(x,.165,1.26),(x,.2,1.296),(x,.25,1.31),(x,.47,1.31)],.026,12)
 rod=[(x,.29,1.31),(x,.5,1.31)]
 tube('Tire',rod,.034,12)
 for j in range(8):hoop('Tread',(x,.31+.024*j,1.31),.034,.002,'y',18)
 tube('Graphite',[(x,.01,.1),(x,.224,.164),(x,.05,.42)],.019,8)
 wheel=(s*.327,.208,.16)
 hoop('Tire',wheel,.121,.038,'x',36)
 disc('Crimson',wheel,.103,.059,'x')
 for j in range(6):
  a=tau*j/6
  disc('Graphite',(s*.358,.208+.067*cos(a),.16+.067*sin(a)),.016,.005,'x',10)
 disc('Nickel',(s*.37,.208,.16),.036,.04,'x',8)
for h in [.11,.43,.75,1.12]:
 disc('Crimson',(0,.13*h,h),.024,.51,'x')
for x in [-.127,0,.127]:tube('Graphite',[(x,.014,.1),(x,.15,1.13)],.012)
disc('Nickel',(0,.208,.16),.022,.78,'x')
plate=[(-.319,.02),(-.319,-.31),(-.292,-.365),(.292,-.365),(.319,-.31),(.319,.02),(-.319,.02)]
grid('Graphite',[[(x,y,h) for x,y in plate] for h in [.003,.021]])
for h in [.003,.021]:
 grid('Graphite',[[(x*f,(y+.16)*f-.16,h) for x,y in plate] for f in [1,.00001]],reverse=h<.01)
for j in range(9):tube('Nickel',[((j-4)*.067,-.023,.02),((j-4)*.067,-.326,.02)],.003)

finish()
# Keep the asset library editable. Export one lightweight scene with named parts.
layout={'Zephyr':(-.54,-.27,0),'Roadmaster':(-1.32,.1,0),'Coffee':(.56,.075,0),'Porter':(1.34,.27,0),'Oil':(-.07,-.38,0),'Grease':(.185,-.33,0)}
for label,objects in groups.items():
 parent=b.data.objects.new(label,None);sc.collection.objects.link(parent)
 for ob in objects:ob.parent=parent
b.ops.export_scene.gltf(filepath=str(out/'dock-props.glb'),export_format='GLB',export_image_format='AUTO')
for label,loc in layout.items():b.data.objects[label].location=loc
for label,angle in [('Porter',-.58),('Roadmaster',.59),('Zephyr',.24)]:b.data.objects[label].rotation_euler.z=angle
b.ops.mesh.primitive_plane_add(size=200)
ground=b.context.object;ground.name="Slate";ground.data.materials.append(mats['Graphite'])
sc.world=b.data.worlds.new('Dock studio');sc.world.color=(.075,.087,.11)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for loc,color,size,power in [((-2,-2.5,3.8),(1,.76,.53),2.6,390),((1.1,2.4,2.3),(.48,.73,1),2,540),((3,-2,1.6),(1,.55,.3),1.25,145)]:
 b.ops.object.light_add(type='AREA',location=loc)
 o=b.context.object;o.data.color=color;o.data.energy=power;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,.35))
b.ops.object.camera_add(location=(.76,-5.7,2.22));cam=b.context.object;sc.camera=cam;cam.data.lens=55;aim(cam,(0,0,.48))
sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=True
sc.render.resolution_percentage=100;sc.render.resolution_x=1800;sc.render.resolution_y=1024
sc.render.filepath=str(studio/'Collection.png')
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=str(studio/'Blackwater.blend'))
b.ops.render.render(write_still=True)
cam.location=(-.06,-2.42,.97);cam.data.lens=55;aim(cam,(-.247,-.27,.297))
sc.render.filepath=str(studio/'Workshop.png')
b.ops.render.render(write_still=True)
