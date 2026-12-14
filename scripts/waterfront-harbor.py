"""Blender 4.3. Local X runs along the quay, +Y points out to sea."""
import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from waterfront_tools import *
import waterfront_tools as tools
random.seed(1928)
for m,c in [('Deck',(.24,.124,.061)),('Hull',(.024,.068,.084)),('Rust',(.36,.073,.028)),('Quay',(.08,.104,.121)),('Cabin',(.71,.61,.41)),('Glow',(1,.46,.12)),('Signal',(1,.035,.01))]:
 material(m,c,.23,.55)
 if m in ['Glow','Signal']:
  p=mats[m].node_tree.nodes.get('Principled BSDF')
  p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=1.8
for n,img,r,metal in [('Masonry','wharf',.93,0),('Deck','boards',.56,0),('Hull','navy',.44,.35),('Cabin','salt',.57,.23),('Rust','oxblood',.6,.38)]:
 material(n+'Marine',(1,1,1),metal,r,img);mats[n]=mats[n+'Marine']
material('Amber',(.32,.147,.05),0,.42)
node=mats['Amber'].node_tree.nodes.get('Principled BSDF')
node.inputs['Emission Color'].default_value=(1,.39,.084,1);node.inputs['Emission Strength'].default_value=.85
def block(m,x,y,z,w,d,h):
 v,f,uv=tools.parts.setdefault(m,([],[],[]))
 k=len(v)
 for q in [-1,1]:
  for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
   v.append((x+i*w/2,y+j*d/2,z+q*h/2));uv.append(((i+1)/2,(q+1)/2))
 f.extend(tuple(k+i for i in face) for face in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def done():
 finish()
 for ob in groups[tools.name]:
  geo=ob.data
  for face in geo.polygons:
   face.use_smooth=False
   if 'Marine' not in ob.active_material.name or ob.name.startswith('Tug') and 'Hull' in ob.name:continue
   axis=max(range(3),key=lambda j:abs(face.normal[j]))
   for idx in face.loop_indices:
    x,y,z=geo.vertices[geo.loops[idx].vertex_index].co
    u,v=[(y,z),(x,z),(x,y)][axis]
    scale=3.6 if 'Masonry' in ob.name else 2.4
    geo.uv_layers.active.data[idx].uv=(u/scale,v/scale)
  mod=ob.modifiers.new('Worn edges','BEVEL');mod.width=.014;mod.segments=2;mod.harden_normals=True
  ob.modifiers.new('Normals','WEIGHTED_NORMAL')
obj('Pier')
for i in range(41):block('Deck',0,(i-20)*.275,.034,2.52,.263,.165)
for s in [-1,1]:
 block('Quay',s*1.14,0,-.15,.22,11.38,.38)
 for y in [-5.37,-2.69,0,2.69,5.37]:
  x=s*1.14
  disc('Deck',(x,y,-.32),.153,2.04,'z',12)
  disc('Quay',(x,y,.69),.167,.095,'z',12)
  for j in range(4):hoop('Cord',(x,y,.38+.055*j),.16,.028,'z',12)
 for y in [-4.02,-1.345,1.345,4.02]:
  tube('Cord',[(s*1.14,y+t*1.345,.19+.22*t*t) for t in [-1,-.5,0,.5,1]],.027)
for y in [-3.6,3.6]:
 disc('Quay',(-.81,y,1.56),.055,3)
 disc('Quay',(-.81,y,.45),.112,.68)
 disc('Glow',(-.81,y,3.12),.144,.38)
 lathe('Quay',(-.81,y,3.29),[(0,.267),(.05,.268),(.16,.069),(.2,.002)],16)
 for i in range(4):disc('Graphite',(-.81+.14*sin(i*pi/2),y+.14*cos(i*pi/2),3.12),.012,.39,'z',6)
for j in range(6):
 x=.27+.17*(j%2);y=-2.79+j*.78
 block('Deck',x,y,.466,.94,.71,.69)
 for a in [-.33,.33]:block('Graphite',x+a,y,.466,.041,.74,.72)
for j in range(7):hoop('Cord',(-.48,.06,.15+j*.061),.41,.03,'z',24)
done()
obj('Derrick')
for s in [-1,1]:
 for t in [-1,1]:
  tube('Quay',[(s*1.51,t*1.37,0),(s*.71,t*.72,3.93)],.165)
  tube('Quay',[(s*1.51,t*1.37,0),(-s*.71,t*.72,3.93)],.045)
block('Quay',0,0,4,3.7,3.2,.37)
block('Rust',-.56,0,5.16,2.35,2.45,2)
block('Quay',-.56,0,6.21,2.55,2.65,.17)
for j in range(4):block('Glow',-1.37+j*.53,-1.23,5.59,.43,.033,.64)
for s in [-1,1]:
 a=(.38,s*.61,4.47);end=(8,s*.22,10.33)
 tube('Quay',[a,end],.119);tube('Quay',[(.38,s*.61,5.53),(8,s*.22,10.68)],.098)
 tube('Graphite',[(-1.38,s,6.15),(-.31,s*.44,9.3),end],.029)
 tube('Quay',[(.48,s*.61,6.22),(-.31,s*.44,9.3)],.075)
 for j in range(14):
  t=j/14
  tube('Quay',[(.38+7.62*u,s*(.61-.39*u),4.47+5.86*u+v*(1.06-.71*u)) for u,v in [(t,j%2),(t+1/14,1-j%2)]],.047)
disc('Signal',(8,0,10.7),.105,.18)
disc('Graphite',(8,0,8.52),.023,4.06)
hoop('Rust',(8,0,6.24),.22,.043)
for s in [-1,1]:
 for j in range(8):disc('Graphite',(-1.5+j*.41,s*1.52,4.52),.024,.81,'z',6)
 tube('Quay',[(-1.55,s*1.52,4.94),(1.49,s*1.52,4.94)],.039)
 for j in range(5):block('Quay',(-1.63+j*.53),s*1.26,5.6,.038,.047,.77)
 for j in range(14):disc('Rust',(s*1.4,-1.34,.12+.27*j),.035,.446,'x',6)
disc('Graphite',(7.98,0,10.48),.36,.41,'y')
for s in [-1,1]:disc('Bronze',(7.98,s*.22,10.48),.158,.059,'y')
done()
obj('Tug')
# Keel, flared bow, gunwales and rub strip.
sections=[(-4,.73,.02),(-3.64,1.14,.02),(-2.87,1.39,0),(1.6,1.42,.09),(3.3,1,.28),(4.34,.04,.57)]
for m,profile in [('Rust',[(-.5,.62),(.16,.95)]),('Hull',[(.16,.95),(.83,1)]),('Cabin',[(.83,1),(.89,1)]),('Graphite',[(.89,1.04),(1.04,1.04)])]:
 for side in [-1,1]:
  grid(m,[[(x,side*w*scale,h+rise*max(h,0)) for x,w,rise in sections] for h,scale in profile],reverse=side==1)
grid('Deck',[[(x,s*w,1.04+rise) for x,w,rise in sections] for s in [-1,1]])
block('Hull',-3.99,0,.45,.04,1.46,1.18)
block('Cabin',-.2,0,1.49,4.36,2.06,1.02)
block('Rust',-.2,0,2.03,4.66,2.32,.15)
block('Cabin',.81,0,2.57,1.94,1.84,1.05)
block('Hull',.81,0,3.14,2.22,2.11,.16)
for s in [-1,1]:
 for i in range(4):block('Glow',.11+i*.46,s*.932,2.68,.37,.036,.54)
 for i in range(5):
  x=-1.85+i*.84
  disc('Glow',(x,s*1.04,1.59),.131,.045,'y',14)
  hoop('Graphite',(x,s*1.068,1.59),.145,.027,'y',16)
  hoop('Tire',(x,s*1.436,.69),.298,.089,'y',18)
 for j in range(3):block('Glow',.81+s*.99,-.53+j*.53,2.68,.035,.43,.49)
 for i in range(6):disc('Cabin',(-3.1+i*1.03,s*1.15,1.38),.018,.63,'z',6)
 tube('Cabin',[(-3.1,s*1.15,1.68),(2.05,s*1.15,1.68)],.022)
disc('Hull',(-1.44,0,2.88),.407,1.82)
disc('Rust',(-1.44,0,3.4),.419,.32)
disc('Graphite',(-1.44,0,3.83),.441,.14)
disc('Cabin',(.8,0,4.15),.041,2.1)
disc('Glow',(.8,0,5.22),.082,.16)
disc('Signal',(.78,-.91,3.32),.069,.14)
tube('Graphite',[(-3,0,1.11),(.8,0,5.18),(3.01,0,1.44)],.016)
for s in [-1,1]:
 for i in range(5):
  x=-1.85+i*.84
  tube('Cord',[(x-.24,s*1.22,1.34),(x,s*1.45,.98),(x+.24,s*1.22,1.34)],.023)
 for j in range(3):disc('Cabin',(-1.44,0,3.3+j*.109),.427,.024)
 for j in range(4):block('Graphite',(.11+j*.46),s*.956,2.68,.016,.026,.55)
 for j in range(7):disc('Graphite',(-2.87,s*.715,1.19+j*.135),.022,.298,'x',6)
 for x in [-3.34,2.59]:
  disc('Graphite',(x,s*.59,1.26),.11,.45)
  disc('Graphite',(x,s*.59,1.47),.163,.066)
disc('Graphite',(.8,0,4.66),.027,1.49,'y')
done()
obj('Sheds')
block('Quay',0,0,.24,36,7,.6)
for i in range(6):
 x=(i-2.5)*5.8;h=[6.8,5.2,7.85,4.8,5.6,7.4][i]
 block('Masonry',x,0,h*.5,5.72,5,h)
 for y in [0,.28]:block('Hull',x,0,h+y,5.91,5.31,.13)
 for dx in [-2.73,2.73]:block('Masonry',x+dx,-2.61,h*.5,.28,.24,h+.34)
 for k in range(1 if h<6 else 2):
  for j in range(3):
   cx=x-1.72+j*1.72;z=h-1.15-k*1.77
   block('Graphite',cx,-2.548,z,1.31,.14,1.42)
   block('Quay',cx,-2.69,z-.71,1.47,.31,.12)
   tone=random.choice(['Amber','Graphite','Graphite','Glow','Amber','Graphite'])
   for a in range(3):
    for c in range(3):
     block(tone if random.random()>.13 else 'Graphite',cx+(a-1)*.405,-2.63,z+(c-1)*.428,.372,.03,.403)
 block('Graphite',x,-2.59,1.47,3.8,.14,2.1)
 for z in [.72,2.12]:block('Rust',x,-2.69,z,3.72,.06,.073)
 block('Hull',x,-2.95,2.65,4.4,1.12,.13)
 block('Glow',x,-3.22,2.54,.87,.13,.08)
 for dx in [-2,2]:
  disc('Deck',(x+dx,-3.32,0),.14,1.94,'z',8)
  disc('Quay',(x+dx,-3.32,.89),.15,.095,'z',8)
 if i in [0,2,5]:
  lathe('Masonry',(x+1,0,h),[(0,.62),(4,.43),(4.1,.51),(4.36,.51),(4.36,.35),(4,.35)],18)
  for j in range(4):disc('Graphite',(x+1,0,h+.84+j),.61-.044*j,.082)
 if i in [1,4]:
  for dx in [-.84,.84]:
   for dy in [-.84,.84]:
    tube('Quay',[(x+dx,dy,h),(x-dx,dy,h+2.6)],.056)
    disc('Graphite',(x+dx,dy,h+1.32),.077,2.64,'z',8)
  disc('Deck',(x,0,h+3.99),1.43,2.82,'z',32)
  for j in range(6):disc('Graphite',(x,0,h+2.69+j*.51),1.461,.066,'z',32)
  lathe('Hull',(x,0,h+5.4),[(0,1.6),(.88,.02)],32)
  disc('Signal',(x,0,h+6.36),.08,.14)
done()
obj('Freighter')
# Break bulk coaster with wheelhouse aft, hatch covers and two cargo masts.
profile=[(-12,1.32,.36),(-10.8,2.62,.28),(-9,2.94,.09),(6.9,2.94,.24),(9.5,2.51,.61),(11.66,1.28,1.06),(12.48,.04,1.45)]
for s in [-1,1]:
 for m,lo,hi in [('Rust',-.56,.26),('Hull',.26,2.26),('Cabin',2.26,2.33)]:
  grid(m,[[(x,s*r,z+max(0,z*.43)*dy) for x,r,dy in profile] for z in [lo,hi]],5,1,s>0)
 for j in range(16):
  x=-8.5+j*1.01
  disc('Graphite',(x,s*2.94,1.75),.126,.083,'y',8)
  if j%3==0:disc('Amber',(x,s*2.988,1.75),.087,.02,'y',8)
 grid('Deck',[[(x,a*r,2.33+dy) for x,r,dy in profile] for a in [0,s]],4,1,s<0)
block('Cabin',-7.5,0,3.33,5.21,4.8,1.89)
for j in range(2):
 block('Quay',-7.5,0,4.28+1.51*j,5.71,5.33,.16)
 for i in range(7):
  for s in [-1,1]:block('Amber' if i%3 else 'Graphite',-9.5+i*.67,s*(2.45-.19*j),3.62+j*1.48,.44,.16,.59)
block('Cabin',-7.5,0,5,4.97,4.4,1.43)
disc('Rust',(-8.66,0,7.36),.75,3.24)
disc('Graphite',(-8.66,0,8.76),.793,.61)
for x in [-2.65,3.62,8.32]:
 block('Quay',x,0,2.82,3.54,4.79,.65)
 for i in range(6):block('Deck',x-1.47+i*.58,0,3.21,.56,4.62,.15)
for x in [.17,6.14]:
 disc('Bronze',(x,0,6.44),.097,8.1)
 disc('Glow',(x,0,10.55),.107,.22)
 tube('Quay',[(x,-2.1,8.73),(x,2.1,8.73)],.067)
 for s in [-1,1]:
  tube('Graphite',[(x-3.21,s*2.43,2.84),(x,0,10.2),(x+3.56,s*2.43,3.11)],.026)
  tube('Rust',[(x,0,3.12),(x+s*3.47,0,6.04)],.087)
  tube('Graphite',[(x,0,9),(x+s*3.47,0,6.04)],.026)
done()

parents={}
for label,objects in groups.items():
 p=b.data.objects.new(label,None);sc.collection.objects.link(p);parents[label]=p
 for ob in objects:ob.parent=p
b.ops.export_scene.gltf(filepath=str(out/'harbor.glb'),export_format='GLB',export_apply=False)
parents['Pier'].location=(-6,6,0)
parents['Derrick'].location=(-6,9,.12)
parents['Tug'].location=(2,2,0)
parents['Freighter'].location=(14,16,0)
parents['Sheds'].location=(-6,26,0)
b.ops.mesh.primitive_plane_add(size=280,location=(0,0,-.04))
water=b.context.object
material('River',(.008,.025,.04),.32,.18)
water.data.materials.append(mats['River'])
nodes=mats['River'].node_tree.nodes
nodes.get('Noise Texture').inputs['Scale'].default_value=790
nodes.get('Bump').inputs['Distance'].default_value=.33
nodes.get('Bump').inputs['Strength'].default_value=.63
sc.world=b.data.worlds.new('Dusk');sc.world.color=(.023,.053,.108)
# City backdrop and low marine haze.
b.ops.mesh.primitive_plane_add(size=2,location=(-11,61,8),rotation=(pi/2,0,0))
sky=b.context.object;sky.scale=(118,52,1)
m=b.data.materials.new('Sky');m.use_nodes=True;sky.data.materials.append(m)
n=m.node_tree.nodes
t=n.new('ShaderNodeTexImage');t.image=b.data.images.load(str(out.parent/'scavenging/materials/blackwater-harbor-panorama.webp'))
em=n.new('ShaderNodeEmission');em.inputs['Strength'].default_value=.78
m.node_tree.links.new(t.outputs[0],em.inputs[0]);m.node_tree.links.new(em.outputs[0],n.get('Material Output').inputs[0])
b.ops.mesh.primitive_cube_add(location=(0,22,12));fog=b.context.object;fog.scale=(55,36,13)
mist=b.data.materials.new('Sea Mist');mist.use_nodes=True;fog.data.materials.append(mist)
n=mist.node_tree.nodes;n.remove(n.get('Principled BSDF'))
vol=n.new('ShaderNodeVolumeScatter');vol.inputs['Density'].default_value=.005;vol.inputs['Color'].default_value=(.37,.54,.79,1)
mist.node_tree.links.new(vol.outputs[0],n.get('Material Output').inputs['Volume'])
b.ops.object.light_add(type='SUN',location=(0,0,20));sun=b.context.object;sun.rotation_euler=(.91,-.36,-.4);sun.data.energy=1.28;sun.data.color=(.46,.65,1)
for x,y,z,w in [(-6.81,2.4,3.09,310),(-6.81,9.6,3.09,350),(-5,7.44,5.24,450),(3.1,.71,2.65,98),(-.32,1,2.25,79),(4,13,4,430),(8,13,4,410)]+[(j*5.8-20.5,22.4,2.4,550) for j in range(6)]:
 b.ops.object.light_add(type='POINT',location=(x,y,z));o=b.context.object;o.data.energy=w;o.data.color=(1,.47,.16);o.data.shadow_soft_size=.39
b.ops.object.camera_add(location=(10,-16,3.26));cam=b.context.object;sc.camera=cam;cam.data.lens=34;cam.rotation_euler=(Vector((0,6,3.83))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES';sc.cycles.samples=28;sc.cycles.use_denoising=True;sc.cycles.max_bounces=4
sc.render.resolution_percentage=100;sc.render.resolution_x=1500;sc.render.resolution_y=865
sc.render.filepath=str(studio/'Harbor.png')
sc.use_nodes=True
tree=sc.node_tree;tree.nodes.clear()
r=tree.nodes.new('CompositorNodeRLayers');g=tree.nodes.new('CompositorNodeGlare');g.glare_type='FOG_GLOW';g.threshold=.87;g.size=7
tree.links.new(r.outputs[0],g.inputs[0]);tree.links.new(g.outputs[0],tree.nodes.new('CompositorNodeComposite').inputs[0])
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=str(studio/'Harbor.blend'))
b.ops.render.render(write_still=True)
