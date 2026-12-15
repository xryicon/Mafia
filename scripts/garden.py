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
# Thrown clay relief, slip-glazed waves, inset brass maker's stamps.
glaze=material('Verdigris glaze',(.018,.087,.083),.17,.29)
ivory=material('Bone slip',(.78,.56,.27),0,.41)
lathe([(.475,.602),(.477,.607),(.477,.662),(.474,.668)],glaze,n=144)
for z in [.606,.662]:
 lathe([(.477+.0018*cos(i*pi/5),z+.0018*sin(i*pi/5)) for i in range(11)],ivory,n=128)
def relief(a,z,r=0):
 radius=.343+(z-.086)*.192+r
 return (radius*cos(a),radius*sin(a),z)
for sign in [-1,1]:
 line([(.478*cos(a),.478*sin(a),.634+sign*.017*sin(a*24)) for a in (i*pi/384 for i in range(769))],.0023,ivory)
for i in range(48):
 a=i*pi/24
 ball((.478*cos(a),.478*sin(a),.634),(.004,)*3,gold)
for i in range(24):
 a=i*pi/12
 line([relief(a+.045*sin(t*pi),.121+.392*t,.001) for t in (j/18 for j in range(19))],.004,lip)
 for sign in (-1,1):
  line([relief(a+sign*.075*sin(t*pi),.405+.108*t,.004) for t in (j/14 for j in range(15))],.0026,glaze)
for i in range(24):
 a=i*pi/12
 line([relief(a+.045*sin(t*pi),.134+.22*t,.004) for t in (j/18 for j in range(19))],.002,ivory)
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
for z in [.165,.348]:
 for k in range(64):
  line([(.329*cos(a),.238*sin(a),z) for a in ((k+t)*pi/32 for t in (0,.62))],.0023,sand)
for side in [-1,1]:
 line([(.12*side*t,-.19-.045*sin(t*pi),.634-.22*t) for t in (j/20 for j in range(21))],.006,wood)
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
for i in range(36):
 a=2*pi*i/36
 line([(.294*cos(a),.294*sin(a),z) for z in (.15,.397)],.0024,iron)
for i in range(12):
 a=pi*(11+.9*i)/32
 line([((.29+.045*cos(t))*cos(a),.045*sin(t),.52+(.405+.045*cos(t))*sin(a)) for t in (k*pi/12 for k in range(25))],.002,gold)
finish('Can')
for level in range(3):
 base=.685+level*.38
 line([(0,0,base),(0,0,base+.405)],.017-level*.003,leaves[1])
 for j in range([8,10,8][level]):
  a=j*2.4+level;z=base+.05+j*.035;reach=[.48,.55,.39][level]*random.uniform(.86,1.08)
  radial=Vector((cos(a),sin(a),0));across=Vector((-sin(a),cos(a),0));up=Vector((0,0,1))
  center=radial*reach*.58+up*(z+.145)
  line([up*z,radial*reach*.32+up*(z+.1),center],.006,leaves[1])
  # Tilt the entire fan together, keeping all seven blades in one plane.
  pitch=random.uniform(.38,.95)-.11*level
  forward=radial*cos(pitch)-up*sin(pitch)
  normal=up*cos(pitch)+radial*sin(pitch)
  pigment=random.choice(leaves)
  for k in range(-3,4):
   angle=k*.485;axis=forward*cos(angle)+across*sin(angle)
   side=across*cos(angle)-forward*sin(angle)
   length=reach*[1,.84,.59,.355][abs(k)];v=[]
   for i in range(37):
    t=i/36
    w=sin(pi*t)**.88*length*(.1 if i%2 else .078)*(1+.08*abs(k))
    p=center+axis*length*t+normal*length*(.33*t-(.38+.065*sin(a+k))*t*t)
    lateral=side*w+normal*w*.12*sin(6*t+k)
    tooth=axis*(.018*length if i%2 else 0)
    v.extend([p-lateral+tooth,p+normal*w*.23,p+lateral+tooth])
   if abs(k)<2:line([v[i*3+1] for i in range(0,32,3)],.00125,leaves[2])
   o=mesh(v,[(i,i+3,i+4,i+1) for i in range(108) if i%3!=2],pigment)
   texture(o,[(i%3*.5,i//3/36) for i in range(111)])
   for face in o.data.polygons:face.use_smooth=True
 finish('Growth'+str(level))
# Flowering branches and their local attachment points.
tips=[Vector((0,0,1.98))]
line([(0,0,1.79),(0,0,2.01)],.012,leaves[0])
for j in range(24):
 a=j*2.4;axis=Vector((cos(a),sin(a),0));side=Vector((-sin(a),cos(a),0));v=[]
 length=.31-j*.005
 for k in range(25):
  t=k/24;w=sin(pi*t)**.84*(.015 if k%2 else .011)
  pt=axis*t*length+Vector((0,0,1.74+.011*j+.11*t-.17*t*t))
  v.extend([pt-side*w,pt+Vector((0,0,.004)),pt+side*w])
 o=mesh(v,[(i,i+3,i+4,i+1) for i in range(72) if i%3!=2],random.choice(leaves))
 texture(o,[(i%3*.5,i//3/24) for i in range(75)])
for j in range(7):
 a=j*2*pi/7+.24
 reach=.43+.075*sin(j*4.3)
 end=Vector((cos(a)*reach,sin(a)*reach,1.62+.23*sin(j*4.3)))
 tips.append(end)
 line([(0,0,1.445),end*.7+Vector((0,0,.37)),end],.009,leaves[0])
 for l in range(8):
  axis=Vector((cos(a+l*.78),sin(a+l*.78),0));side=Vector((-axis.y,axis.x,0));v=[]
  length=random.uniform(.22,.38)
  for n in range(23):
   t=n/22;w=sin(pi*t)**.75*(.022 if n%2 else .016)
   point=end+axis*length*t+Vector((0,0,.065*t-.22*t*t))
   v.extend([point-side*w,point+Vector((0,0,w*.3)),point+side*w])
  o=mesh(v,[(i,i+3,i+4,i+1) for i in range(66) if i%3!=2],random.choice(leaves))
  texture(o,[(i%3*.5,i//3/22) for i in range(69)])
finish('Branches')
amber=material('Copper tips',(.77,.32,.041))
silk=material('Silk',(.83,.88,.59),0,.46)
budm=[material('Calyx'+str(i),c) for i,c in enumerate([(.046,.124,.021),(.1,.22,.043),(.19,.28,.09),(.34,.42,.19)])]
for j,c in enumerate(tips):
 size=1.25 if j==0 else .87+.25*random.random()
 for i in range(124):
  t=i/124;a=i*2.39996+random.uniform(-.45,.45);axis=Vector((cos(a),sin(a),0));side=Vector((-sin(a),cos(a),0))
  width=(.044+.009*sin(t*pi*5))*(1-t**2)**.61*random.uniform(.75,1.27)
  pos=axis*width+Vector((.008*sin(12*t),.011*cos(8*t),.29*t+random.uniform(-.011,.011)))
  v=[]
  for h,r in [(0,.005),(.012,.017),(.026,.017),(.035,.011),(.041,.0001)]:
   for n in range(6):
    v.append((pos+axis*(h*.29+r*cos(n*pi/3))+side*r*sin(n*pi/3)+Vector((0,0,h)))*size)
  o=mesh(v,[(n,n-n%6+(n+1)%6,n-n%6+(n+1)%6+6,n+6) for n in range(24)],random.choice(budm))
  texture(o,[(p.x*5+p.z*1.7,p.y*5+p.z*3.4) for p in v])
  for f in o.data.polygons:f.use_smooth=True
  for strand in range(5):
   root=(pos+axis*.017+Vector((0,0,.029)))*size
   delta=(side*random.uniform(-.046,.046)+axis*random.uniform(.012,.036)+Vector((0,0,random.uniform(-.011,.065))))*size
   curl=side*random.uniform(-.019,.019)
   pts=[root,root+delta*.33+curl*.52,root+delta*.74+curl*.36,root+delta]
   v=[p+(side+axis*(strand-2)*.58)*sign*.00138*(1-.28*k) for k,p in enumerate(pts) for sign in (-1,1)]
   mesh(v,[(0,1,3,2),(2,3,5,4),(4,5,7,6)],silk)
  if i%3!=0:
   p=(pos+axis*.02+Vector((0,0,.032)))*size
   length=random.uniform(.026,.052)
   points=[p+axis*(.016*sin(pi*t))+side*(.014*t*t)+Vector((0,0,t*length)) for t in (n/7 for n in range(8))]
   v=[pos+side*sign*.002*(1-k/9) for k,pos in enumerate(points) for sign in (-1,1)]
   mesh(v,[(n,n+1,n+3,n+2) for n in range(0,14,2)],amber)
  if i%3==0:
   v=[]
   for n in range(15):
    u=n/14;w=.011*sin(u*pi)*(.73 if n%2 else 1)
    point=(pos+axis*(.176-.115*t)*u+Vector((0,0,.014+.094*u-.096*u*u)))*size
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
def export(filename):
 b.ops.export_scene.gltf(filepath=os.path.abspath('public/art/'+filename+'.glb'),export_format='GLB',export_yup=True,use_selection=True,export_all_vertex_colors=True)
b.ops.object.select_all(action='DESELECT')
for j in range(len(tips)):
 o=b.data.objects['Flower'+str(j)]
 o.parent=None
 o.select_set(True)
export('garden/flowers')
for o in b.context.scene.objects:o.select_set(not o.name.startswith('Flower'))
export('garden')
