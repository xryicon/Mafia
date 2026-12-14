"""Blender 4.3: blender -b -P scripts/waterfront-masonry.py"""
import pathlib,sys
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from waterfront_tools import *
import waterfront_tools as tools
random.seed(1907)
for label,image,r,m in [('Kiln','kiln',.94,0),('Clay','clay',.9,0),('Lime','mortar',.99,0),('Aged','aged-brass',.35,.76),('Shade','patina',.37,.48)]:
 material(label,(1,1,1),m,r,image)
 mat=mats[label];node=mat.node_tree.nodes
 bump=node.get('Bump')
 mat.node_tree.links.new(node.get('Image Texture').outputs[0],bump.inputs['Height'])
 bump.inputs['Distance'].default_value=.007 if m==0 else .0007
for label,c,e in [('Opal',(1,.66,.28),4.4),('Reflector',(1,.68,.39),.28),('Coil',(1,.43,.09),8)]:
 material(label,c,0,.26)
 bs=mats[label].node_tree.nodes.get('Principled BSDF')
 bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=e
# Open-backed relief units, closed by the mortar wall. Variations share an identical bond pitch.
for variant in range(6):
 obj('Brick'+str(variant))
 w=.124+random.uniform(-.001,.001);h=.039+random.uniform(-.001,.001)
 mat='Clay' if variant%2 else 'Kiln'
 pts=[];faces=[];uv=[]
 outline=[(-w+.008,-h),(-.052,-h),(.035,-h),(w-.008,-h),(w,-h+.006),(w,h-.007),(w-.008,h),(.055,h),(-.034,h),(-w+.006,h),(-w,h-.008),(-w,-h+.008)]
 n=len(outline)
 ox,oz=random.uniform(.02,.15),random.uniform(.04,.65)
 for k,(depth,inset) in enumerate([(-.002,0),(.009,.001),(.014,.005)]):
  for i,(x,z) in enumerate(outline):
   chip=random.random()**5*.006 if k==2 else .0006
   a=x*(1-(inset+chip)/w);c=z*(1-(inset+chip)/h)
   pts.append((a,-depth+random.uniform(-.001,.001),c))
   uv.append((ox+(a+.125)*3.25,oz+(c+.04)*3.25))
   if k:
    j=(i+1)%n;offset=(k-1)*n
    faces.append((offset+i,offset+j,offset+j+n,offset+i+n))
 pts.append((0,-.015,0));uv.append((ox+.40625,oz+.13))
 for i in range(n):faces.append((2*n+i,2*n+(i+1)%n,3*n))
 tools.parts[mat]=(pts,faces,uv);finish()
obj('Pendant')
p=(0,0,0)
lathe('Shade',p,[(0,.39),(.012,.403),(.026,.397),(.047,.354),(.072,.309),(.092,.251),(.115,.203),(.159,.153),(.209,.12),(.232,.111),(.248,.085),(.251,.001)],n=52)
lathe('Reflector',p,[(.19,.001),(.19,.109),(.129,.145),(.078,.209),(.052,.274),(.012,.362),(0,.39)],n=48)
hoop('Aged',p,.393,.011,'z',56)
for y,r in [(.227,.115),(.25,.095),(.276,.083),(.329,.078)]:hoop('Aged',(0,0,y),r,.009,'z',28)
disc('Graphite',(0,0,.296),.079,.106)
disc('Aged',(0,0,.379),.037,.091)
for j in range(9):
 a=j*tau/9
 disc('Bronze',(.078*cos(a),.078*sin(a),.297),.009,.061,'z',8)
disc('Aged',(0,0,.127),.053,.104)
for j in range(4):hoop('Graphite',(0,0,.092+.017*j),.054,.004,'z',20)
lathe('Opal',p,[(-.13,.002),(-.126,.028),(-.111,.055),(-.084,.078),(-.045,.086),(-.016,.082),(.022,.061),(.04,.041),(.09,.033)],32)
for j in range(8):
 a=tau*j/8
 tube('Graphite',[(r*cos(a),r*sin(a),z) for r,z in [(.165,.102),(.161,.002),(.128,-.102),(.103,-.136),(.058,-.155),(.005,-.157)]],.004,6)
for r,z in [(.153,-.024),(.127,-.101),(.063,-.153)]:hoop('Aged',(0,0,z),r,.005,'z',32)
finish()
obj('Stem')
disc('Graphite',(0,0,.5),.012,1,'z',10)
disc('Aged',(0,0,.975),.068,.05,'z',24)
finish()
obj('Bulkhead')
disc('Graphite',(0,-.026,0),.243,.059,'y',40)
hoop('Aged',(0,-.064,0),.222,.017,'y',40)
disc('Reflector',(0,-.069,0),.198,.013,'y',36)
lathe('Opal',p,[(-.185,.001),(-.18,.058),(-.161,.114),(-.129,.151),(-.07,.177)],40,'y')
for j in range(8):
 a=j*tau/8
 disc('Bronze',(.222*cos(a),-.08,.222*sin(a)),.013,.018,'y',6)
for flip in [False,True]:
 for j in [-1,0,1]:
  u=j*.091
  v=math.sqrt(.199**2-u*u)
  tube('Graphite',[(u if flip else v*i/8,-.091-(.12 if flip else .106)*math.sqrt(max(0,1-(u*u+(v*i/8)**2)/.04)),v*i/8 if flip else u) for i in range(-8,9)],.009,8)
finish()
parents={}
for label,objects in groups.items():
 parent=b.data.objects.new(label,None);sc.collection.objects.link(parent);parents[label]=parent
 for ob in objects:ob.parent=parent
b.ops.export_scene.gltf(filepath=str(out/'masonry.glb'),export_format='GLB')
def put(label,pos,copy=False):
 o=parents[label]
 if copy:
  o=o.copy();sc.collection.objects.link(o)
  for ob in groups[label]:
   dup=ob.copy();sc.collection.objects.link(dup);dup.parent=o
 o.location=pos
put('Pendant',(.37,-.73,1.48));put('Stem',(.37,-.73,1.88));put('Bulkhead',(-.77,-.018,1.34))
for row in range(32):
 for col in range(22):
  i=col if row==0 and col<6 else random.randrange(6)
  put('Brick'+str(i),((col-11)*.257+.1285*(row%2),random.uniform(-.002,.001),.044+row*.088),row>0 or col>=6)
b.ops.mesh.primitive_cube_add(size=2,location=(0,.061,1.4));wall=b.context.object;wall.scale=(3,.061,1.4);wall.data.materials.append(mats["Lime"])
sc.world=b.data.worlds.new("Wharf");sc.world.color=(.042,.075,.133)
for loc,color,size,power in [((.37,-.73,1.32),(1,.5,.21),.09,36),((-.77,-.26,1.34),(1,.49,.17),.095,18),((1.6,-1.7,2.38),(.39,.64,1),.59,112)]:
 b.ops.object.light_add(type='POINT',location=loc);o=b.context.object;o.data.energy=power;o.data.color=color;o.data.shadow_soft_size=size
b.ops.object.camera_add(location=(1.34,-3.14,.91));cam=b.context.object;sc.camera=cam;cam.data.lens=57;cam.rotation_euler=(Vector((-.06,-.32,1.42))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=True
sc.render.resolution_percentage=100;sc.render.resolution_x=1440;sc.render.resolution_y=810
sc.render.filepath=str(studio/'Masonry.png')
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=str(studio/'Masonry.blend'))
b.ops.render.render(write_still=True)
