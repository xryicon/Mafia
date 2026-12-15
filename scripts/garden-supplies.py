"""Transparent inventory portraits from the game models."""
import bpy as b, mathutils as m, os, random
exec(open('scripts/garden-icons.py').read().split('import sys')[0])
random.seed(48)
for item,node in [('plant-pot','Pot'),('soil','Sack'),('watering-can','Can'),('drying-rack','Rack'),('blackwater-seed',None)]:
 if node:
  b.ops.import_scene.gltf(filepath=os.path.abspath('public/art/'+('garden/rack' if node=='Rack' else 'garden')+'.glb'))
  objects=list(b.context.selected_objects)
  for obj in objects:
   obj.hide_render=obj.name!=node and obj not in b.data.objects[node].children_recursive
 else:
  objects=[]
  for i in range(7):
   b.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32)
   obj=b.context.object;objects.append(obj)
   obj.location=((i%3)*.26+(.13 if i>=3 else 0),0,(i//3)*.30)
   obj.scale=(.095,.09,.16);obj.rotation_euler.y=random.uniform(-.75,.75)
   for v in obj.data.vertices:v.co.x*=1-.26*v.co.z
   mat=b.data.materials.new('Marbled hull');mat.use_nodes=True
   nodes=mat.node_tree.nodes;links=mat.node_tree.links
   noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=7
   ramp=nodes.new('ShaderNodeValToRGB')
   for stop,pos,color in zip(ramp.color_ramp.elements,[.38,.61],[(.045,.019,.01,1),(.64,.4,.18,1)]):stop.position=pos;stop.color=color
   links.new(noise.outputs[0],ramp.inputs[0]);links.new(ramp.outputs[0],nodes.get('Principled BSDF').inputs[0]);obj.data.materials.append(mat)
 for mat in b.data.materials:
  texture={'Kiln fired':'garden/terra.webp','Ochre':'garden/terra.webp','Enamel':'garden/patina.webp','Jute':'garden/linen.webp','RackOak':'waterfront/boards.jpg'}.get(mat.name.split('.')[0])
  if not texture or not mat.use_nodes:continue
  nodes=mat.node_tree.nodes;links=mat.node_tree.links
  tex=nodes.new('ShaderNodeTexImage');tex.image=b.data.images.load(os.path.abspath('public/art/'+texture))
  if 'RackOak' in mat.name:
   tex.projection='BOX';links.new(nodes.new('ShaderNodeTexCoord').outputs['Generated'],tex.inputs['Vector'])
  links.new(tex.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
 b.context.view_layer.update()
 points=[o.matrix_world@m.Vector(c) for o in objects if o.type=='MESH' and not o.hide_render for c in o.bound_box]
 lo,hi=[m.Vector([fn(a) for a in zip(*points)]) for fn in (min,max)]
 center=(lo+hi)/2
 cam.location=center+m.Vector((.9,-2.8,.85))
 cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.ortho_scale=max(hi-lo)*1.32
 sc.render.filepath=os.path.abspath('../../'+item+'.png')
 b.ops.render.render(write_still=True)
 for obj in objects:b.data.objects.remove(obj,do_unlink=True)
