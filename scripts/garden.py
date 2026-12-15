"""Blackwater prop set. Run Blender headless from the project root."""
import bpy as b, math, random, os
from math import sin,cos,pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(31)
def material(name,col,metal=0,rough=.65):
 m=b.data.materials.new(name);m.use_nodes=True;shader=m.node_tree.nodes.get("Principled BSDF");shader.inputs["Base Color"].default_value=(*col,1);shader.inputs["Roughness"].default_value=rough;shader.inputs["Metallic"].default_value=metal;m.diffuse_color=(*col,1);m.metallic=metal;m.roughness=rough
 return m
clay=material('Kiln fired',(.82,.74,.66))
lip=material('Ochre',(.96,.95,.93))
gold=material('Aged brass',(.68,.35,.09),.72,.32)
iron=material('Enamel',(.72,.91,.85),.32,.37)
wood=material('Walnut',(.22,.073,.023))
soil=material('Earth',(.055,.023,.01))
sand=material('Jute',(.88,.81,.72))
leaves=[material('Jade'+str(i),c) for i,c in enumerate([(.34,.52,.33),(.52,.72,.44),(.86,.95,.53),(.42,.64,.52)])]
def texture(o,coords):
 uv=o.data.uv_layers.new(name='UVMap')
 for loop in o.data.loops:uv.data[loop.index].uv=coords[loop.vertex_index]
def mesh(v,f,m):
 d=b.data.meshes.new('surface');d.from_pydata(v,[],f);o=b.data.objects.new('part',d);b.context.collection.objects.link(o);o.data.materials.append(m)
 return o
def lathe(profile,m,x=0,y=0,n=64,aspect=1):
 v=[(x+r*cos(a*2*pi/n),y+aspect*r*sin(a*2*pi/n),z) for r,z in profile for a in range(n)]
 o=mesh(v,[(i,i-i%n+(i+1)%n,i-i%n+(i+1)%n+n,i+n) for i in range(len(v)-n)],m)
 for p in o.data.polygons:p.use_smooth=True
 uv=o.data.uv_layers.new(name="Surface")
 for p in o.data.polygons:
  for i,l in enumerate(p.loop_indices):
   a=o.data.loops[l].vertex_index
   uv.data[l].uv=((p.index%n+int(i in (1,2)))/n*3,profile[a//n][1]*1.55)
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
lathe([(0,0),(.284,0),(.31,.006),(.32,.016),(.328,.043),(.33,.061),(.327,.068),(.335,.073),(.343,.086),(0.3482,0.1129),(0.3533,0.1398),(0.3585,0.1667),(0.3637,0.1936),(0.3688,0.2204),(0.3740,0.2473),(0.3792,0.2742),(0.3843,0.3011),(0.3895,0.3280),(0.3947,0.3549),(0.3998,0.3818),(0.4050,0.4087),(0.4102,0.4356),(0.4153,0.4624),(0.4205,0.4893),(0.4257,0.5162),(0.4308,0.5431),(0.4360,0.5700),(.444,.59),(.45,.67),(.398,.68),(.294,.107),(.277,.087),(0,.087)],clay,n=96)
lathe([(.431,.563),(.442,.571),(.461,.576),(.472,.586),(.475,.6),(.476,.679),(.482,.686),(.487,.697),(.486,.71),(.479,.722),(.465,.729),(.412,.729),(.399,.723),(.393,.711),(.395,.693),(.401,.667),(.398,.646)],lip,n=96)
for z,r in [(.534,.431),(.55,.434),(.599,.475),(.67,.476),(.1,.346)]:
 lathe([(r+.003*cos(i*pi/6),z+.003*sin(i*pi/6)) for i in range(13)],clay,n=96)
for i in range(18):
 a=i*pi/9
 line([((.351+t*.075)*cos(a+.12*sin(t*pi)),(.351+t*.075)*sin(a+.12*sin(t*pi)),.13+.39*t) for t in (j/18 for j in range(19))],.0035,lip)
finish('Pot')
lathe([(0,.6),(.398,.6),(.398,.665),(.32,.68),(0,.695)],soil)
for i in range(530):
 a=random.random()*2*pi;r=.373*random.random()**.5;t=random.uniform(.005,.026)
 ball((cos(a)*r,sin(a)*r,.69-r*r*.16),(t,t*.84,t*.73),random.choice([soil,soil,wood,soil,sand if i%7==0 else soil]))
finish('Soil')
lathe([(0,0),(.255,0),(.315,.07),(.324,.22),(.32,.38),(.31,.433),(.276,.49),(.26,.55),(.24,.64),(.29,.69),(.285,.73),(.25,.735),(.23,.68)],sand,aspect=.72)
lathe([(.318,.14),(.327,.16),(.327,.36),(.32,.38)],iron,aspect=.72)
lathe([(.243,.68),(.242,.72),(0,.745)],soil,aspect=.72)
for z,r in [(.724,.289),(.703,.29),(.395,.32),(.125,.32)]:
 line([(r*cos(i*pi/64),.72*r*sin(i*pi/64),z) for i in range(129)],.005,sand)
for i in range(70):
 a=i*2*pi/70;line([(.245*cos(a),.177*sin(a),.63),(.25*cos(a+.06),.18*sin(a+.06),.654)],.012,wood)
for i in range(3):line([(0,-.243,.17),((i-1)*.09,-.243,.30),((i-1)*.09,-.243,.32)],.012,gold)
for i in range(110):
 a=random.random()*2*pi;r=.215*random.random()**.5;t=random.uniform(.008,.025)
 ball((cos(a)*r,sin(a)*r*.72,.745-.09*r),(t,t*.84,t*.73),random.choice([soil,soil,wood]))
finish('Sack')
lathe([(0,.01),(.274,.01),(.293,.04),(.293,.075),(.293,.49),(.293,.53),(.279,.56),(.19,.62),(.156,.62),(.151,.614),(.151,.59),(.193,.574),(.276,.52),(.276,.064),(0,.064)],iron)
for z in [.03,.10,.46,.535]:lathe([(.29,z),(.302,z+.006),(.302,z+.02),(.29,z+.025)],gold)
for i in range(12):
 a=i*pi/6;ball((.295*cos(a),.295*sin(a),.49),(.012,)*3,gold)
line([(.26+.27*sin(a*pi/32),0,.319+.226*cos(a*pi/32)) for a in range(33)],.032,gold)
line([(.29*cos(a*pi/32),0,.52+.405*sin(a*pi/32)) for a in range(33)],.026,gold)
line([(.29*cos(a*pi/32),0,.52+.405*sin(a*pi/32)) for a in range(11,22)],.044,wood)
line([(-.2,0,.115),(-.38,0,.214),(-.74,0,.63)],.046,iron)
line([(-.3,0,.44),(-.55,0,.40)],.014,gold)
def fitting(profile,offset,angle,m):
 o=lathe(profile,m,n=40);o.rotation_euler.y=angle;o.location=offset
fitting([(.065,0),(.086,.045),(.049,.204),(.034,.49)],(-.38,0,.214),-.713,iron)
fitting([(.04,0),(.048,.024),(.046,.052),(.126,.108),(.132,.126),(.128,.134),(0,.137)],(-.7,0,.58),-.713,gold)
for ring in range(1,5):
 for j in range(ring*6):
  a=j*pi/(ring*3);r=.026*ring
  ball((-.791+.755*r*cos(a),r*sin(a),.685+.654*r*cos(a)),(.005,)*3,soil)
for z in [.134,.415]:
 lathe([(.293+.006*cos(i*pi/6),z+.007*sin(i*pi/6)) for i in range(13)],iron)
finish('Can')
for level in range(3):
 base=.685+level*.38
 line([(0,0,base),(0,0,base+.405)],.017-level*.003,leaves[1])
 for j in range(12 if level!=2 else 8):
  a=j*2.4+level;z=base+.05+j*.028;reach=(.44+.26*level-.16*level**2)*random.uniform(.71,1.14)
  center=Vector((cos(a)*reach*.52,sin(a)*reach*.52,z+.135))
  line([(0,0,z),center],.007,leaves[1])
  for k in range(-3,4):
   angle=a+k*.465;axis=Vector((cos(angle),sin(angle),0));side=Vector((-sin(angle),cos(angle),0));length=reach*(1.02-.17*abs(k));v=[]
   twist=random.uniform(-.45,.45);tilt=random.uniform(-.21,.38);bend=random.uniform(.9,1.36)
   for i in range(29):
    t=i/28;w=sin(pi*t)**.76*length*(.118 if i%2 else .089)
    p=center+axis*length*t+Vector((0,0,length*((.59+tilt)*t-bend*.8*t*t)+.06*t))
    lateral=side*w+Vector((0,0,w*(twist+sin(7*t)*.19)))
    v.extend([p-lateral,p+Vector((0,0,w*.29)),p+lateral])
   if k==0:line([v[i*3+1] for i in range(19)],.0018,leaves[2])
   o=mesh(v,[(i,i+3,i+4,i+1) for i in range(84) if i%3!=2],random.choice(leaves));texture(o,[(i%3*.5,i//3/28) for i in range(87)])
   for face in o.data.polygons:face.use_smooth=True
 finish('Growth'+str(level))
# Flowering branches and their local attachment points.
tips=[Vector((0,0,1.828))]
for j in range(7):
 a=j*2*pi/7+.24
 reach=.43+.075*sin(j*4.3)
 end=Vector((cos(a)*reach,sin(a)*reach,1.53+.15*sin(j*4.3)))
 tips.append(end)
 line([(0,0,1.445),end*.7+Vector((0,0,.37)),end],.009,leaves[0])
finish('Branches')
amber=material('Copper tips',(.88,.273,.036))
budm=[material('Calyx'+str(i),c) for i,c in enumerate([(.046,.124,.021),(.1,.22,.043),(.19,.28,.09),(.34,.42,.19)])]
for j,c in enumerate(tips):
 size=1.14 if j==0 else .69+.26*random.random()
 for i in range(85):
  t=i/85;a=i*2.39996+random.uniform(-.45,.45);axis=Vector((cos(a),sin(a),0));side=Vector((-sin(a),cos(a),0))
  width=(.038+.014*sin(t*pi))*(1-t**2)**.42*random.uniform(.79,1.19)
  pos=axis*width+Vector((0,0,.25*t))
  v=[]
  for h,r in [(0,.005),(.015,.016),(.031,.018),(.044,.014),(.056,.001)]:
   for n in range(6):
    v.append((pos+axis*(h*.29+r*cos(n*pi/3))+side*r*sin(n*pi/3)+Vector((0,0,h)))*size)
  o=mesh(v,[(n,n-n%6+(n+1)%6,n-n%6+(n+1)%6+6,n+6) for n in range(24)],random.choice(budm))
  for f in o.data.polygons:f.use_smooth=True
  if i%3!=0:
   p=(pos+axis*.02+Vector((0,0,.032)))*size
   line([p,p+axis*.013+Vector((0,0,.012)),p+axis*.012+side*.01+Vector((0,0,.026)),p+side*.012+Vector((0,0,.032))],.0021,amber)
  if i%3==0:
   v=[]
   for n in range(15):
    u=n/14;w=.019*sin(u*pi)*(.73 if n%2 else 1)
    point=(pos+axis*(.09-.048*t)*u+Vector((0,0,.014+.115*u-.051*u*u)))*size
    v.extend([point-side*w,point+Vector((0,0,w*.35)),point+side*w])
   o=mesh(v,[(n,n+3,n+4,n+1) for n in range(42) if n%3!=2],leaves[2])
   texture(o,[(n%3*.5,n//3/14) for n in range(45)])
 finish('Flower'+str(j))


for obj in b.context.scene.objects:
 layers=obj.data.uv_layers
 if len(layers)>1:
  primary=layers[0]
  for extra in list(layers)[1:]:
   for i,loop in enumerate(extra.data):
    if loop.uv.length>0:primary.data[i].uv=loop.uv
   layers.remove(extra)
 if obj.name=='Sack':
  for vertex in obj.data.vertices:
   p=vertex.co
   a=math.atan2(p.y,p.x)
   p.xy=p.xy*(1+.024*sin(7*a+p.z*6)+.02*sin(13*a-p.z*4))
   p.z+=p.z*.034*sin(5*a)
 if obj.name in ['Pot','Sack','Soil','Can']:
  colors=obj.data.color_attributes.new(name="Patina",type='FLOAT_COLOR',domain='POINT')
  obj.data.color_attributes.active_color=colors
  for v in obj.data.vertices:
   x,y,z=v.co
   f=.8+.08*sin(35*x+sin(7*y)*4+z*24)+random.uniform(-.09,.09)
   if obj.name=='Pot' and z<.14:f*=.68+2*z
   colors.data[v.index].color=(f,f,f,1)
bloom=b.data.objects.new('Bloom',None)
b.context.collection.objects.link(bloom)
b.data.objects['Branches'].parent=bloom
for j,c in enumerate(tips):
 o=b.data.objects['Flower'+str(j)]
 o.parent=bloom;o.location=c
b.ops.export_scene.gltf(filepath=os.path.abspath('public/art/garden.glb'),export_format='GLB',export_yup=True,export_all_vertex_colors=True)
