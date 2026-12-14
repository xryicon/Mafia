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

def tread(p):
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
