"""Blender 4.3: blender -b -P scripts/waterfront-props.py
Local coordinates are metres, Z up, fronts face -Y. GLB conversion is Y up.
"""
import bpy as b, math, pathlib, random
from math import sin,cos,pi,tau
from mathutils import Vector, Matrix
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'public/art/waterfront'
studio=root.parents[1]/'Waterfront-Studio'
studio.mkdir(exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
b.context.preferences.filepaths.save_version=0
mats={}
def material(name,color,metal,rough,image=None):
 m=b.data.materials.new(name);m.use_nodes=True;mats[name]=m
 nodes=m.node_tree.nodes; links=m.node_tree.links
 bs=nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*color,1)
 bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 if image:
  t=nodes.new('ShaderNodeTexImage');t.location=(-650,240);t.image=b.data.images.load(str(out/(image+'.jpg')))
  links.new(t.outputs[0],bs.inputs['Base Color'])
 n=nodes.new('ShaderNodeTexNoise');n.location=(-630,-140)
 n.inputs['Scale'].default_value=135 if name!='Jute' else 56
 n.inputs['Detail'].default_value=4
 bump=nodes.new('ShaderNodeBump');bump.location=(-320,-150)
 bump.inputs['Strength'].default_value=.21;bump.inputs['Distance'].default_value=.0014
 links.new(n.outputs[0],bump.inputs['Height']);links.new(bump.outputs[0],bs.inputs['Normal'])
material('Bronze',(.46,.22,.059),.79,.31)
material('Nickel',(.49,.48,.42),.85,.25)
material('Graphite',(.048,.057,.06),.66,.35)
material('Enamel',(.014,.081,.064),.51,.27)
material('Tire',(.016,.017,.019),0,.68)
material('Tread',(.026,.025,.024),0,.72)
material('Ivory',(.64,.53,.36),0,.5)
material('Cord',(.28,.155,.059),0,.82)
for n,img,r,metal in [('Jute','jute',.88,0),('Crimson','oxblood',.4,.51),('Oil','oil',.45,.21),('Grease','grease',.43,.2)]:
 material(n,(1,1,1),metal,r,img)
groups={}
def obj(label):
 global name,parts
 name=label;parts={}
def grid(mat,rows,repeat=1,scale=1,reverse=False):
 vs,fs,uv=parts.setdefault(mat,([],[],[]));offset=len(vs);w=len(rows[0])
 for j,row in enumerate(rows):
  for i,v in enumerate(row):
   vs.append(v);uv.append((repeat*i/(w-1),scale*j/(len(rows)-1)))
   if i*j:
    a=offset+j*w+i;face=(a-w-1,a-w,a,a-1)
    fs.append(face[::-1] if reverse else face)
def lathe(mat,p,profile,n=40,axis='z',repeat=1,angle=0):
 def point(h,r,t):
  a=r*sin(t);d=-r*cos(t)
  v={'z':(a,d,h),'y':(a,h,-d),'x':(h,a,d)}[axis]
  return Vector(p)+Vector(v)
 grid(mat,[[point(h,r,tau*i/n+angle) for i in range(n+1)] for h,r in profile],repeat)
def disc(m,p,r,d,axis='z',n=24):
 lathe(m,p,[(-d/2,.00001),(-d/2,r*.92),(-d*.41,r),(d*.41,r),(d/2,r*.92),(d/2,.00001)],n,axis)
def tube(m,coords,r,n=7):
 pts=list(map(Vector,coords));rows=[];u=None
 for i,p in enumerate(pts):
  t=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
  if not u:u=t.orthogonal()
  u=(u-t.dot(u)*t).normalized();v=t.cross(u)
  rows.append([p+r*(u*cos(tau*j/n)+v*sin(tau*j/n)) for j in range(n+1)])
 grid(m,rows)
def hoop(m,p,r,t,axis='y',n=56):
 lathe(m,p,[(t*sin(tau*i/8),r+t*cos(tau*i/8)) for i in range(9)],n,axis)
def finish():
 items=[]
 for m,(verts,faces,coords) in parts.items():
  geo=b.data.meshes.new(name+' • '+m);geo.from_pydata(verts,[],faces);geo.update()
  ob=b.data.objects.new(geo.name,geo);sc.collection.objects.link(ob);geo.materials.append(mats[m])
  uv=geo.uv_layers.new()
  for i,l in enumerate(geo.loops):uv.data[i].uv=coords[l.vertex_index]
  # Retain UV seams while welding concentric rings.
  import bmesh
  bm=bmesh.new();bm.from_mesh(geo);bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.000003);bm.to_mesh(geo);bm.free()
  for f in geo.polygons:f.use_smooth=True
  items.append(ob)
 groups[name]=items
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
lathe('Tire',p,[(-.086,.199),(-.101,.234),(-.104,.291),(-.095,.338),(-.084,.364),(-.06,.376),(.06,.376),(.084,.364),(.095,.338),(.104,.291),(.101,.234),(.086,.199),(-.086,.199)],80,'y')
for s in [-1,1]:
 for r in [.218,.246,.30,.32,.334]:hoop('Tread',(0,s*(.104 if r<.31 else .099),.391),r,.0025)
for i in range(60):
 for j in range(4):
  rows=[]
  for v in range(3):
   y=(j-1.5)*.043+(v-1)*.019
   row=[]
   for dt,r in [(-.046,.364),(-.041,.383),(-.032,.39),(.03,.39),(.039,.383),(.044,.364)]:
    a=tau*i/60+dt+abs(y)*.77
    row.append((r*sin(a),y,.391+r*cos(a)))
   rows.append(row)
  grid('Tread',rows)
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
