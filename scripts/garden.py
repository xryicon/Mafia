"""Blackwater prop set. Run Blender headless from the project root."""
import bpy as b, math, random, os
from math import sin,cos,pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(31)
def material(name,col,metal=0,rough=.65):
 m=b.data.materials.new(name);m.diffuse_color=(*col,1);m.metallic=metal;m.roughness=rough
 return m
clay=material('Kiln fired',(.48,.135,.054))
lip=material('Ochre',(.7,.235,.085))
gold=material('Aged brass',(.68,.35,.09),.72,.32)
iron=material('Enamel',(.035,.18,.16),.45,.29)
wood=material('Walnut',(.22,.073,.023))
soil=material('Earth',(.055,.023,.01))
sand=material('Jute',(.54,.34,.15))
leaves=[material('Jade'+str(i),c) for i,c in enumerate([(.022,.18,.045),(.07,.34,.055),(.16,.44,.066),(.035,.24,.082)])]
def mesh(v,f,m):
 d=b.data.meshes.new('surface');d.from_pydata(v,[],f);o=b.data.objects.new('part',d);b.context.collection.objects.link(o);o.data.materials.append(m)
 return o
def lathe(profile,m,x=0,y=0,n=64,aspect=1):
 v=[(x+r*cos(a*2*pi/n),y+aspect*r*sin(a*2*pi/n),z) for r,z in profile for a in range(n)]
 o=mesh(v,[(i,i-i%n+(i+1)%n,i-i%n+(i+1)%n+n,i+n) for i in range(len(v)-n)],m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def line(points,r,m):
 c=b.data.curves.new('bend','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=1;c.use_fill_caps=True
 s=c.splines.new('POLY');s.points.add(len(points)-1)
 for p,a in zip(s.points,points):p.co=(*a,1)
 o=b.data.objects.new('tube',c);b.context.collection.objects.link(o);o.data.materials.append(m)
def ball(loc,scale,m):
 b.ops.mesh.primitive_ico_sphere_add(subdivisions=1,location=loc);o=b.context.object;o.scale=scale;o.data.materials.append(m)
def finish(name):
 b.ops.object.select_all(action='DESELECT')
 for o in list(b.context.scene.objects):
  if o.name not in done:o.select_set(True);b.context.view_layer.objects.active=o
 b.ops.object.convert(target='MESH');b.ops.object.join();o=b.context.object;o.name=name
 b.ops.object.transform_apply(location=True,rotation=True,scale=True);done.add(name)
done=set()
lathe([(0,0),(.31,0),(.34,.02),(.35,.07),(.445,.63),(.45,.7),(.4,.7),(.30,.08),(0,.08)],clay)
lathe([(.43,.58),(.47,.59),(.48,.61),(.48,.715),(.465,.735),(.4,.735),(.395,.71),(.40,.63)],lip)
for z,r in [(.555,.437),(.595,.47),(.699,.48),(.075,.35)]:lathe([(r,z),(r+.006,z+.004),(r+.006,z+.013),(r,z+.016)],gold)
for i in range(48):
 a=i*pi/24;line([(.35*cos(a),.35*sin(a),.1),(.434*cos(a),.434*sin(a),.54)],.005,lip)
finish('Pot')
lathe([(0,.6),(.398,.6),(.398,.665),(.32,.68),(0,.695)],soil)
for i in range(390):
 a=random.random()*2*pi;r=.373*random.random()**.5;t=random.uniform(.009,.028)
 ball((cos(a)*r,sin(a)*r,.69-r*r*.16),(t,t*.84,t*.73),random.choice([soil,soil,wood,soil,sand if i%7==0 else soil]))
finish('Soil')
lathe([(0,0),(.255,0),(.315,.07),(.32,.38),(.26,.55),(.24,.64),(.29,.69),(.285,.73),(.25,.735),(.23,.68)],sand,aspect=.72)
lathe([(.318,.14),(.327,.16),(.327,.36),(.32,.38)],iron,aspect=.72)
lathe([(.243,.68),(.242,.72),(0,.745)],soil,aspect=.72)
for i in range(42):
 a=2*pi*i/42
 line([(r*cos(a),r*.72*sin(a),z) for r,z in [(.32,.38),(.275,.52),(.247,.64),(.29,.71)]],.006,sand)
for i in range(70):
 a=i*2*pi/70;line([(.245*cos(a),.177*sin(a),.63),(.25*cos(a+.06),.18*sin(a+.06),.654)],.012,wood)
for i in range(3):line([(0,-.243,.17),((i-1)*.09,-.243,.30),((i-1)*.09,-.243,.32)],.012,gold)
finish('Sack')
lathe([(0,.01),(.274,.01),(.293,.04),(.293,.53),(.279,.56),(.19,.62),(.16,.62),(.16,.56)],iron)
for z in [.03,.10,.46,.535]:lathe([(.29,z),(.302,z+.006),(.302,z+.02),(.29,z+.025)],gold)
for i in range(12):
 a=i*pi/6;ball((.295*cos(a),.295*sin(a),.49),(.012,)*3,gold)
line([(.26+.27*sin(a*pi/32),0,.319+.226*cos(a*pi/32)) for a in range(33)],.032,gold)
line([(.29*cos(a*pi/32),0,.52+.405*sin(a*pi/32)) for a in range(33)],.026,gold)
line([(.29*cos(a*pi/32),0,.52+.405*sin(a*pi/32)) for a in range(11,22)],.044,wood)
line([(-.2,0,.115),(-.38,0,.214),(-.74,0,.63)],.046,iron)
line([(-.3,0,.44),(-.55,0,.40)],.014,gold)
ball((-.77,0,.65),(.108,.105,.08),gold)
for i in range(12):
 a=i*pi/6;ball((-.842,.064*sin(a),.66+.049*cos(a)),(.012,)*3,soil)
finish('Can')
for level in range(3):
 base=.685+level*.38
 line([(0,0,base),(0,0,base+.405)],.017-level*.003,leaves[1])
 for j in range(10):
  a=j*2.4+level;z=base+.05+j*.035;reach=(.49-.066*level)*random.uniform(.76,1)
  center=Vector((cos(a)*reach*.52,sin(a)*reach*.52,z+.135))
  line([(0,0,z),center],.007,leaves[1])
  for k in range(-3,4):
   angle=a+k*.41;axis=Vector((cos(angle),sin(angle),0));side=Vector((-sin(angle),cos(angle),0));length=reach*(1.02-.17*abs(k));v=[]
   for i in range(21):
    t=i/20;w=sin(pi*t)**.76*length*(.112 if i%2 else .081)
    p=center+axis*length*t+Vector((0,0,length*(.87*t-1.11*t*t)+.06*t))
    v.extend([p-side*w,p+Vector((0,0,w*.39)),p+side*w])
   if k==0:line([v[i*3+1] for i in range(19)],.0018,leaves[2])
   o=mesh(v,[(i,i+3,i+4,i+1) for i in range(60) if i%3!=2],random.choice(leaves));o.data.materials[0].use_backface_culling=False
 finish('Growth'+str(level))
amber=material('Copper tips',(.68,.26,.043))
for j in range(10):
 a=j*2.4+2
 reach=(.46-.063*2)*.49
 c=Vector((cos(a)*reach,sin(a)*reach,1.58+j*.035))
 for i in range(14):
  angle=i*2.4
  pos=c+Vector((.025*cos(angle),.025*sin(angle),.007*i))
  ball(pos,(.022,.022,.035),random.choice(leaves[1:]))
  line([pos,pos+Vector((.024*cos(angle),.024*sin(angle),.024)),pos+Vector((.018*cos(angle),.017*sin(angle),.048))],.002,amber)
finish('Bloom')
for obj in b.context.scene.objects:
 if obj.name=='Sack':
  for vertex in obj.data.vertices:
   p=vertex.co
   a=math.atan2(p.y,p.x)
   p.xy=p.xy*(1+.024*sin(7*a+p.z*6)+.02*sin(13*a-p.z*4))
   p.z+=p.z*.034*sin(5*a)
 if obj.name in ['Pot','Sack','Soil','Can']:
  colors=obj.data.color_attributes.new(name="Patina",type='FLOAT_COLOR',domain='POINT')
  for v in obj.data.vertices:
   x,y,z=v.co
   f=.8+.08*sin(35*x+sin(7*y)*4+z*24)+random.uniform(-.09,.09)
   if obj.name=='Pot' and z<.14:f*=.68+2*z
   colors.data[v.index].color=(f,f,f,1)
b.ops.export_scene.gltf(filepath=os.path.abspath('public/art/garden.glb'),export_format='GLB',export_yup=True)
