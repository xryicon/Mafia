"""Waterfront portals, metres. Front faces -Y, height along Z."""
import pathlib,sys
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from waterfront_tools import *
from waterfront_joinery import plank,close,bolt
random.seed(1940)
for label,img,rough,metal in [('OakDoor','bench',.64,0),('Shutter','navy',.52,.46),('Strap','patina',.5,.52),('Aged','aged-brass',.43,.68),('Frame','boards',.64,.04)]:
 material(label,(1,1,1),metal,rough,img)
 m=mats[label];nodes=m.node_tree.nodes
 bump=nodes.get('Bump')
 m.node_tree.links.new(nodes.get('Image Texture').outputs[0],bump.inputs['Height'])
 bump.inputs['Distance'].default_value=.002
material('Void',(.009,.007,.005),0,.87)
def finishDoor():
 close()
 # Align grain along each timber and spread sampling over the photographed surface.
 for ob in groups[current]:
  if not ob.name.endswith("Board"):continue
  geo=ob.data;uv=geo.uv_layers.active
  for f in geo.polygons:
   vs=[geo.vertices[i].co for i in f.vertices]
   u=(vs[1]-vs[0]).length;v=(vs[2]-vs[1]).length
   off=random.random()*.55
   for idx,(a,c) in zip(f.loop_indices,[(0,0),(1,0),(1,1),(0,1)]):
    if 'Shutter' in ob.name:
     x,y,z=geo.vertices[geo.loops[idx].vertex_index].co
     uv.data[idx].uv=(x/2.65,z/2.65)
    else:
     uv.data[idx].uv=(a*.98,off+c*min(.43,v/1.6)) if u>v else (c*.98,off+a*min(.43,u/1.6))
def threshold(w):
 plank('Strap',0,-.183,.017,w,.386,.034)
 for j in range(5):plank('Graphite',0,-.21+j*.032,.038,w,.009,.009)
 for side in (-1,1):
  for i in range(6):disc('Nickel',(side*(w*.48-i*.132),-.313,.039),.012,.013,'z',6)
current='FreightDoors'
obj(current)
plank('Void',0,-.041,2.18,6.42,.067,4.36)
threshold(6.52)
for side in [-1,1]:
 x=side*1.521
 for j in range(13):
  cx=side*(.139+j*.23)
  plank('OakDoor' if j%5!=1 else 'Frame',cx,-.137+random.uniform(-.003,.003),2.16,.226,.122,4.22)
  for z in [.455,1.98,3.874]:bolt(cx,-.205,z,.011)
 for dx in [-1.416,1.416]:
  plank('OakDoor',x+dx,-.231,2.17,.196,.1,4.23)
 for z in [.21,2.155,4.141]:
  plank('OakDoor',x,-.232,z,2.665,.098,.218)
 for z,turn in [(1.183,-1),(3.145,1)]:
  angle=turn*side*.566
  plank('OakDoor',x,-.23,z,3.06,.091,.18,a=angle)
  for d in [-1.35,-1.25,1.25,1.35]:
   bolt(x+d*cos(angle),-.283,z+d*sin(angle),.017)
 # Forged strap hinges, tapered spear tips, knuckles and pintles.
 for z in [.21,2.155,4.141]:
  plank('Graphite',side*2.365,-.298,z,1.38,.034,.123)
  for a in [-1,1]:
   plank('Strap',side*1.671,-.303,z+a*.031,.18,.029,.045,a=a*side*.39)
  for j in range(6):
   cx=side*(1.82+j*.206)
   disc('Aged',(cx,-.32,z),.032,.015,'y',12);bolt(cx,-.333,z,.02)
  plank('Strap',side*3.165,-.29,z,.216,.062,.36)
  for j in range(3):disc('Graphite',(side*3.04,-.339,z+(j-1)*.119),.061,.112)
  for a in [-1,1]:
   disc('Aged',(side*3.04,-.339,z+a*.193),.067,.035)
   bolt(side*3.196,-.332,z+a*.112,.026)
 plank('Frame',side*3.178,-.154,2.21,.294,.265,4.42)
 plank('Strap',side*3.178,-.171,.313,.32,.294,.606)
 for j in range(4):bolt(side*3.18,-.32,.109+j*.123,.024)
 # Escutcheon, cast ring handle and pivots.
 cx=side*.16
 plank('Strap',cx,-.295,1.48,.174,.046,.53)
 for z in [1.274,1.686]:bolt(cx,-.328,z,.019)
 disc('Aged',(cx,-.347,1.58),.068,.077,'y')
 hoop('Aged',(cx,-.402,1.488),.097,.018,'y',32)
 disc('Graphite',(cx,-.391,1.577),.025,.082,'x')
 for z in [.74,3.46]:
  plank('Strap',side*.11,-.296,z,.139,.032,.186)
  for h in [-.05,.05]:bolt(side*.11,-.322,z+h,.015)
plank('Frame',0,-.154,4.41,6.88,.28,.266)
plank('Graphite',0,-.175,4.564,6.95,.36,.056)
for j in range(17):bolt(-3.2+j*.4,-.301,4.41,.03)
finishDoor()
current='RollerDoor'
obj(current)
plank('Void',0,-.041,1.61,4.54,.063,3.22)
threshold(4.66)
for i in range(27):
 z=.165+i*.114
 plank('Shutter',0,-.111,z,4.42,.081,.111)
 plank('Shutter',0,-.151,z-.033,4.423,.025,.039)
 plank('Strap',0,-.163,z-.049,4.425,.012,.009)
for s in [-1,1]:
 x=s*2.239
 plank('Graphite',x,-.143,1.61,.156,.23,3.22)
 plank('Strap',x,-.237,1.61,.183,.062,3.22)
 plank('Aged',x-s*.079,-.279,1.61,.019,.019,3.22)
 for j in range(10):
  bolt(x,-.277,.19+j*.31,.018)
  bolt(s*2.07,-.163,.165+j*.342,.009)
 disc('Graphite',(s*2.3,-.24,3.24),.232,.105,'x',32)
 for z in [.171,1.14]:
  x=s*.86
  for a in [-1,1]:
   plank('Strap',x+a*.164,-.184,z,.076,.047,.14)
   for h in [-.042,.042]:bolt(x+a*.164,-.213,z+h)
  tube('Aged',[(x-.164,-.21,z),(x-.164,-.258,z),(x-.14,-.284,z),(x+.14,-.284,z),(x+.164,-.258,z),(x+.164,-.21,z)],.017,12)
disc('Shutter',(0,-.231,3.261),.216,4.54,'x',44)
for j in range(9):disc('Strap',(-2.16+.54*j,-.231,3.261),.224,.035,'x',36)
plank('Graphite',0,-.12,.086,4.43,.155,.095)
plank('Aged',0,-.201,.113,4.42,.02,.026)
for j in range(40):
 x=2.451+.031*sin(j*1.42);z=3.12-j*.05
 hoop('Aged',(x,-.211,z),.032,.006,'y' if j%2 else 'x',12)
finishDoor()
parents={}
for label,objects in groups.items():
 p=b.data.objects.new(label,None);sc.collection.objects.link(p);parents[label]=p
 for ob in objects:ob.parent=p
b.ops.export_scene.gltf(filepath=str(out/'doors.glb'),export_apply=True,export_format='GLB')
parents['RollerDoor'].location=(6.61,0,0)
b.ops.mesh.primitive_plane_add(size=70);floor=b.context.object;floor.data.materials.append(mats['Graphite'])
sc.world=b.data.worlds.new("Docks");sc.world.color=(.04,.061,.095)
for x in [0,6.61]:
 for side in [-1,1]:
  b.ops.object.light_add(type='AREA',location=(x+side*2.85,-2.62,3.8))
  light=b.context.object;light.data.energy=310;light.data.size=2.1;light.data.color=(1,.57,.26) if side<0 else (.49,.74,1)
  light.rotation_euler=(Vector((x,0,1.8))-light.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add();cam=b.context.object;sc.camera=cam;cam.data.lens=48
sc.render.engine='CYCLES';sc.cycles.samples=10;sc.cycles.use_denoising=True
sc.render.resolution_percentage=100;sc.render.resolution_x=1400;sc.render.resolution_y=920
for x,label in [(0,'FreightDoors'),(6.61,'RollerDoor')]:
 cam.location=(x-1.6,-10.7 if not x else -8.17,2.61)
 cam.rotation_euler=(Vector((x,0,2.25 if not x else 1.77))-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=str(studio/(label+'.png'))
 if x==0:
  b.ops.file.pack_all()
  b.ops.wm.save_as_mainfile(filepath=str(studio/'Doors.blend'))
 b.ops.render.render(write_still=True)
