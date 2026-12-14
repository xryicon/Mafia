"""Rebuild with Blender 4.3: blender -b -t 8 -P scripts/waterfront.py"""
import bpy as b, math, random, pathlib
from mathutils import Vector
from math import sin,cos,pi
out=pathlib.Path(__file__).resolve().parents[1]/'public/art/waterfront'
out.mkdir(parents=True,exist_ok=True)
palette={'oak':'945735','timber':'63351e','brick':'915039','steel':'45515a','black':'151d20','copper':'bf7940','red':'93251c','brass':'d19852','green':'194438','rubber':'242427','canvas':'bba376','ivory':'e0cba6','bulb':'ffdd99','glass':'354f57','paper':'dfc694'}
def mesh(mat,points,faces,edge=0):
 v,f=parts.setdefault((mat,edge),([],[]))
 n=len(v);v.extend((x,-z,y) for x,y,z in points)
 f.extend(tuple(i+n for i in face) for face in faces)
def box(m,x,y,z,w,h,d,r=.009,a=0):
 r=min(r,min(w,h,d)*.21)
 pts=[(x+i*w*cos(a)/2-j*h*sin(a)/2,y+i*w*sin(a)/2+j*h*cos(a)/2,z+k*d/2) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 mesh(m,pts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],round(r,3))
def lathe(m,x,y,z,profile,axis='y',n=20):
 pts=[];faces=[]
 for h,r in profile:
  for i in range(n):
   u,v=r*cos(2*pi*i/n),r*sin(2*pi*i/n)
   dx,dy,dz={'y':(u,h,-v),'x':(h,u,v),'z':(u,v,h)}[axis]
   pts.append((x+dx,y+dy,z+dz))
 for j in range(len(profile)-1):
  for i in range(n):
   k=j*n+i;l=j*n+(i+1)%n;faces.append((k,l,l+n,k+n))
 mesh(m,pts,faces)
def rod(m,x,y,z,r,h,axis='y',n=12):
 lathe(m,x,y,z,[(-h/2,.0001),(-h/2,r*.92),(-h*.46,r),(h*.46,r),(h/2,r*.92),(h/2,.0001)],axis,n)
def lamp(x,y,z,s=1):
 rod('black',x,(roof+y)/2,z,.015,roof-y)
 lathe('green',x,y,z,[(h*s,r*s) for h,r in [(0,.38),(.023,.405),(.044,.38),(.08,.27),(.17,.14),(.19,.12),(.25,.11),(.26,.06),(.34,.055)]],n=32)
 lathe('brass',x,y,z,[(0,.38*s),(.012,.413*s),(.024,.38*s)],n=32)
 rod('bulb',x,y+.006,z,.37*s,.02,n=32)
 lathe('bulb',x,y,z,[(-.09*s,.01),(-.07*s,.062*s),(-.03*s,.084*s),(.01,.08*s)])
def crate(x,y,z,w):
 for j in range(5):box('oak' if j%2 else 'timber',x,y+w*(j+.5)*.16,z,w,w*.157,w)
 for s in (-1,1):
  for dy in (.06,.74):box('oak',x,y+dy*w,z+s*w*.51,w,.105*w,.048)
  for dx in (-.39,.39):
   box('steel',x+dx*w,y+w*.4,z,.043,w*.82,w+.09)
   for dy in (.06,.74):rod('brass',x+dx*w,y+w*dy,z+s*(w/2+.05),.014,.012,'z',8)
def room(g):
 global parts,roof
 b.ops.wm.read_factory_settings(use_empty=True)
 # Keep coarse occluders for the floor bake only. Runtime furniture is in fixtures.glb.
 proxies={}
 def begin_proxy():
  global parts
  nonlocal shell
  shell=parts;parts=proxies
 def end_proxy():
  global parts
  parts=shell
 shell={}
 random.seed(41);parts={};roof=3.72 if g else 8
 W,D=(3,4) if g else (8,12)
 for s in (-1,1):
  box('brick',0,roof/2,s*(D+.1),2*W,roof,.2)
  if g and s==1:box('brick',W+.1,roof/2,0,.2,roof,2*D);continue
  sill,top=(1.03,3.14) if g else (1.35,6)
  x=W*s
  for lo,hi in [(0,sill),(top,roof)]:box('brick',x,(lo+hi)/2,0,.24,hi-lo,2*D)
  box('oak',x*.96,sill,0,.43,.115,2*D)
  for i in range(1 if g else 2):rod('copper',x-s*.27,.42+.17*i,0,.045,D*2,'z')
  for j in range(-int(D),int(D)+1):
   box('steel',x,(top+sill)/2,j,.11,top-sill,.118 if j%4==0 else .046)
  for i in range(5):box('steel',x,(top-sill)*i/4+sill,0,.115,.045,D*2)
 box('timber',0,roof+.1,0,W*2,.2,D*2)
 for z in range(-D+1,D,2 if g else 4):
  box('timber',0,roof-.25 if g else 5.94,z,2*W,.24,.21)
  for s in (-1,1):
   x=s*(W-.19)
   box('black',x,roof/2,z,.16,roof,.18)
   for dy in [0,.16]:box('steel',x,.08+dy,z,.29,.15,.32)
   if not g:
    box('oak',s*3.86,6.88,z,8.1,.24,.19,a=-s*.237)
    for j in range(6):
     t=1-j/6
     box('steel',s*(.55+1.23*j),6+t*.93,z,.084,2.1*t,.11,a=(-1)**j*.48)
  if not g:
   for x in (-3.15,3.15):lamp(x,4.35,z,1.24)
 if g:
  for z in (-1.25,1.98):lamp(0,3.04,z,.89)
  for i in range(19):box('steel',0,.085+i*.17,3.91,4.45,.164,.1)
  begin_proxy()
  for x in [-2.4,-1.2,0,1.2,2.4]:
   box('black',x,1.42,-3,.083,2.84,.084)
   for j in range(10):rod('steel',x,.22+j*.25,-2.95,.014,.017,'z',8)
  for j in range(4):
   y=.16+j*.86
   for k in range(3):box('oak',0,y,-3.18-k*.3,4.95,.103,.293)
   box('timber',0,y,-2.99,4.97,.14,.08)
  for x in [-2.4,0,2.4]:
   box('black',x,1.42,-3.78,.09,2.84,.09)
  end_proxy()
  for i in range(4):
   rod('copper',2.76,3.04+i*.105,0,.035,7.88,'z')
  begin_proxy()
  # Tires with sidewalls, channels and rims.
  for j in range(4):
   y=.124+j*.24
   lathe('rubber',-2.46,y,-2.12,[(-.11,.19),(-.118,.27),(-.096,.35),(-.08,.373),(-.05,.373),(-.045,.36),(-.04,.373),(-.007,.373),(0,.36),(.008,.373),(.04,.373),(.045,.36),(.052,.373),(.08,.373),(.1,.35),(.119,.27),(.11,.19),(-.11,.19)],n=40)
  rod('steel',-2.46,.92,-2.12,.19,.04,n=36)
  end_proxy()
  # Red mechanic's cabinet on castors.
  box('red',-2.46,.6,.22,.71,1,.96,.035)
  for j in range(7):
   box('red',-2.09,.21+j*.136,.22,.07,.131,.9)
   box('steel',-2.045,.247+j*.136,.22,.037,.023,.82)
  for z in (-.12,.56):rod('rubber',-2.21,.09,z,.09,.08,'x')
  box('oak',-2.46,1.12,.22,.76,.06,1)
  begin_proxy()
  for j in range(8):
   z=-1.52+j*.31
   rod('steel',2.88,1.84,z,.022,.38+j*.046)
   for s in (-1,1):lathe('steel',2.88,1.84+s*(.19+j*.023),z,[(-.02,.049),(0,.072),(.02,.049),(.02,.032),(-.02,.032),(-.02,.049)],'x')
  box('timber',2.97,1.84,-.43,.09,1.16,2.83)
  end_proxy()
 else:
  for s in (-1,1):
   for j in range(22):box('oak' if j%3 else 'timber',(j-10.5)*.282,2.13,s*11.83,.278,4.26,.15)
   for y in (.22,2.1,4.08):
    box('black',0,y,s*11.71,6.29,.116,.11)
    for j in range(-7,8):rod('brass',j*.42,y,s*11.64,.027,.039,'z',8)
   for side in (-1,1):
    box('timber',side*1.53,2.14,s*11.69,4.65,.165,.11,a=side*.919)
    box('black',side*3.17,2.15,s*11.74,.19,4.36,.32)
    rod('brass',side*.19,1.76,s*11.51,.039,.41)
  begin_proxy()
  for x in (-6.85,-5.17):
   for z in [-4.5,-2.25,0,2.25,4.5]:
    box('green',x,2.52,z,.135,5.04,.147)
    for j in range(14):rod('steel',x+.07,.2+j*.326,z,.014,.03,'x',8)
  for j in range(5):
   for k in range(6):box('oak',-6.75+k*.3,.12+j*1.25,0,.29,.12,9.12)
   box('steel',-5.06,.12+j*1.25,0,.1,.18,9.18)
  for x,z,n in [(-5.65,5.26,2),(-4.36,5.1,1),(-5.8,-6,3),(-4.5,-6,2),(5.3,-7,2),(4,-7.2,1)]:
   for i in range(n):crate(x,i*.99,z,1.2)
  # Wrapped reserve freight sits beyond the picking bays.
  for j in range(3):
   for k in range(2):
    cx=-5.74+k*1.04
    for l in range(3-j):
     lathe('canvas',cx,.33+l*.33,-7.7+j*.97,[(h,rad) for h,rad in [(-.14,.28),(-.1,.42),(0,.48),(.1,.43),(.16,.3),(.175,.01)]],n=16)
  for i in range(7):crate(-6,3.94,-3.75+i*1.17,1.04)
  end_proxy()
  for s in (-1,1):
   for i in range(3):
    lathe('green',s*(4.1+.8*i),0,-11.44,[(0,.34),(.03,.37),(.06,.345),(.32,.345),(.34,.36),(.37,.345),(.64,.345),(.66,.36),(.69,.345),(.92,.345),(.94,.37),(.96,.35),(.96,.001)])
 begin_proxy()
 # Permanent joinery, independent of crafting ownership.
 x,z=(2.18,-.38) if g else (5.21,2.9)
 for j in range(4):box('oak',x-.45+j*.3,1,z,.297,.12,2.63)
 for side in [-1,1]:
  k=z+side*.88
  box('timber',x,.49,k,1.04,.96,.72)
  for i in range(4):
   y=.155+i*.222
   box('oak',x-.54,y,k,.06,.204,.65)
   box('brass',x-.62,y,k,.031,.024,.24)
   for dz in [-.11,.11]:rod('brass',x-.6,y,k+dz,.023,.07,'x')
 box('green',x-.2,1.08,z,.51,.04,.68)
 for i in range(8):box('paper',x-.2,1.106+i*.004,z,.48,.004,.66,0)
 # Banker's lamp with fluted foot and curved shade.
 lathe('brass',x,1.06,z+.67,[(0,.15),(.022,.16),(.049,.123),(.066,.06),(.128,.026),(.49,.019),(.51,.058),(.55,.009)])
 lathe('green',x,1.6,z+.67,[(-.22,.012),(-.21,.084),(-.18,.114),(.18,.114),(.21,.084),(.22,.012)],'z')
 rod('bulb',x,1.495,z+.67,.047,.31,'z')
 end_proxy()
 finish(g,proxies)
def finish(g,proxies):
 scene=b.context.scene
 name='garage' if g else 'warehouse'
 mats={}
 for m,color in palette.items():
  mat=b.data.materials.new(m);mat.use_nodes=True
  p=mat.node_tree.nodes.get('Principled BSDF')
  rgb=[(int(color[i:i+2],16)/255)**2.2 for i in [0,2,4]]+[1]
  p.inputs['Base Color'].default_value=rgb
  if m in ('brass','steel','black','green','red','copper'):
   p.inputs['Metallic'].default_value=.55;p.inputs['Roughness'].default_value=.34
  if m=='bulb':
   p.inputs['Emission Color'].default_value=rgb;p.inputs['Emission Strength'].default_value=3
  mats[m]=mat
 # Bake short-range ambient occlusion into vertex colours before bevel interpolation.
 from mathutils.bvhtree import BVHTree
 vertices=[];faces=[]
 for v,f in parts.values():
  offset=len(vertices)
  faces.extend(tuple(offset+i for i in face) for face in f)
  vertices.extend(v)
 tree=BVHTree.FromPolygons(vertices,faces)
 rays=[Vector((cos(i*2.4),sin(i*2.4),.15+i/8)).normalized() for i in range(12)]
 for (m,r),(v,f) in parts.items():
  geo=b.data.meshes.new(m);geo.from_pydata(v,[],f);geo.update()
  obj=b.data.objects.new(m,geo);scene.collection.objects.link(obj);geo.materials.append(mats[m])
  geo.uv_layers.new()
  ao=geo.color_attributes.new(name="Color",type='BYTE_COLOR',domain='CORNER')
  for face in geo.polygons:
   uv=geo.uv_layers.active
   axis=max(range(3),key=lambda j: abs(face.normal[j]))
   rot=face.normal.to_track_quat('Z','Y')
   directions=[rot@ray for ray in rays]
   for idx in face.loop_indices:
    pos=geo.vertices[geo.loops[idx].vertex_index].co.lerp(face.center,.035)+face.normal*.004
    occ=0
    for ray in directions:
     distance=tree.ray_cast(pos,ray,.72)[3]
     if distance!=None:occ+=1-distance/.72
    value=max(.065,1-occ/12)**1.85
    ao.data[idx].color=(value,value,value,1)
    x,y,z=geo.vertices[geo.loops[idx].vertex_index].co
    u,w=[(y,z),(x,z),(x,y)][axis]
    scale=3.1 if m=='brick' else 1.65
    uv.data[idx].uv=(u/scale,w/scale)
  if r:
   bevel=obj.modifiers.new('Worn edges','BEVEL');bevel.width=r;bevel.segments=2;bevel.harden_normals=True
   obj.modifiers.new('Normals','WEIGHTED_NORMAL')
  else:
   for face in geo.polygons:face.use_smooth=True
 b.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_vertex_color='ACTIVE',export_apply=True,export_yup=True,export_format='GLB')
 for (m,r),(v,f) in proxies.items():
  geo=b.data.meshes.new(m);geo.from_pydata(v,[],f);geo.update()
  obj=b.data.objects.new(m,geo);scene.collection.objects.link(obj);geo.materials.append(mats[m])
 # Cycles diffuse irradiance (one indirect bounce), rendered into the floor UVs.
 scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.max_bounces=2
 scene.world=b.data.worlds.new('Dusk');scene.world.color=(.08,.14,.23)
 def light(x,y,z,power,color,size):
  data=b.data.lights.new('Practical','POINT');data.energy=power;data.color=color;data.shadow_soft_size=size
  obj=b.data.objects.new('Light',data);scene.collection.objects.link(obj);obj.location=(x,-z,y)
 for z in ([-1.25,1.98] if g else range(-11,12,4)):
  for x in ([0] if g else [-3.15,3.15]):light(x,2.85 if g else 4.1,z,105 if g else 215,(1,.48,.19),.19)
  light(-3.55 if g else 8.6,2.6 if g else 4,z,210 if g else 520,(.24,.57,1),.6)
 light(1.95 if g else 5,1.38,.29 if g else 3.57,36,(1,.54,.24),.15)
 b.ops.mesh.primitive_plane_add(size=2)
 plane=b.context.object;plane.scale=(3,4,1) if g else (8,12,1)
 mat=b.data.materials.new('Bake');mat.use_nodes=True;plane.data.materials.append(mat)
 tex=mat.node_tree.nodes.new('ShaderNodeTexImage');mat.node_tree.nodes.active=tex
 img=b.data.images.new('Irradiance',512,512);tex.image=img
 b.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=4)
 img.filepath_raw=str(out/(name+'.png'));img.file_format='PNG';img.save()
for garage in (True,False):room(garage)
