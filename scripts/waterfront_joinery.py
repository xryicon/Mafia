from waterfront_tools import *
import waterfront_tools as tools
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
