"""High resolution item portraits in Cycles."""
import bpy as b, mathutils as m, os
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene;sc.render.engine="CYCLES";sc.cycles.samples=8;sc.cycles.use_denoising=True
sc.render.resolution_x=sc.render.resolution_y=2048;sc.render.resolution_percentage=int(os.getenv("GARDEN_PERCENT","100"))
sc.render.film_transparent=True
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power,color,size in [((-1,-2,3),165,(1,.89,.73),1.6),((1,1,1),90,(.65,.84,1),.85),((1,-1,.3),22,(1,.8,.56),.35)]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=power;o.data.color=color;o.data.size=size;aim(o)
b.ops.object.camera_add(location=(0,-1,.16));cam=b.context.object;aim(cam);cam.data.type="ORTHO";sc.camera=cam
import sys
for name in (sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else ['scissors','white-bag','blackwater-bud','bagged-bud']):
 path='large-bag' if name in ['large-bag','packed-bag'] else name if name in ['scissors','white-bag'] else 'flowers' if name=='blackwater-bud' else 'white-bag'
 b.ops.import_scene.gltf(filepath=os.path.abspath('public/art/garden/'+path+'.glb'))
 objects=list(b.context.selected_objects)
 for obj in objects:
  obj.rotation_mode='XYZ'
  if path=='flowers':
   if obj.name!='Flower0':obj.hide_render=True;continue
   obj.location=(0,0,-.165);obj.rotation_euler.y=.28
  if path=='scissors':
   obj.rotation_euler.y=.68;obj.rotation_euler.x=1.61
  if path=='large-bag':
   obj.location.z=-.175;obj.rotation_euler.z=-.51;obj.rotation_euler.x=.16
  if path=='white-bag':
   obj.location.z=-.08;obj.rotation_euler.z=-.56;obj.rotation_euler.y=-.09
  for mat in obj.data.materials:
   if not mat:continue
   nodes=mat.node_tree.nodes;links=mat.node_tree.links;shader=nodes.get('Principled BSDF')
   if not shader:continue
   if mat.name.startswith('Jade'):shader.inputs['Base Color'].default_value=(.084,.18,.035,1)
   if name=="packed-bag" and mat.name.startswith("Waxed canvas"):shader.inputs["Base Color"].default_value=(.026,.108,.069,1)
   if name=="bagged-bud" and mat.name.startswith("Ivory"):
    coord=nodes.new("ShaderNodeTexCoord")
    sep=nodes.new("ShaderNodeSeparateXYZ");links.new(coord.outputs['Generated'],sep.inputs[0])
    ramp=nodes.new("ShaderNodeValToRGB");ramp.color_ramp.interpolation='CONSTANT'
    ramp.color_ramp.elements[0].color=(.81,.78,.65,1)
    for position,col in [(.29,(.45,.25,.07,1)),(.304,(.016,.057,.044,1)),(.58,(.45,.25,.07,1)),(.594,(.83,.8,.69,1))]:
     ramp.color_ramp.elements.new(position).color=col
    links.new(sep.outputs['Z'],ramp.inputs[0]);links.new(ramp.outputs[0],shader.inputs['Base Color'])
   noise=nodes.new("ShaderNodeTexNoise");noise.inputs['Scale'].default_value=155;noise.inputs['Detail'].default_value=4
   bump=nodes.new("ShaderNodeBump");bump.inputs['Distance'].default_value=.00011;bump.inputs['Strength'].default_value=.42
   rough=nodes.new("ShaderNodeMapRange")
   rough.inputs['To Min'].default_value=.09 if path=='scissors' else .31
   rough.inputs['To Max'].default_value=.47 if path=='scissors' else .83
   links.new(noise.outputs['Fac'],rough.inputs['Value'])
   links.new(rough.outputs['Result'],shader.inputs['Roughness'])
   if path=='scissors':
    xyz=nodes.new('ShaderNodeTexCoord');mapping=nodes.new('ShaderNodeMapping')
    mapping.inputs['Scale'].default_value=(5,.12,1)
    links.new(xyz.outputs['Generated'],mapping.inputs['Vector']);links.new(mapping.outputs[0],noise.inputs['Vector'])
   if mat.name.startswith(("Waxed canvas","Ivory","Harness leather")):
    bump.inputs['Distance'].default_value=.00046
    bump.inputs['Strength'].default_value=.6
    noise.inputs['Scale'].default_value=210 if path=="large-bag" else 115
   if mat.name.startswith("Waxed canvas"):
    tex=nodes.new("ShaderNodeTexImage");tex.image=b.data.images.load(os.path.abspath("public/art/garden/linen.webp"),check_existing=True)
    tex.projection="BOX";tex.projection_blend=.28
    coords=nodes.new("ShaderNodeTexCoord");mapping=nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value=(2,1,1.3)
    links.new(coords.outputs["Generated"],mapping.inputs[0]);links.new(mapping.outputs[0],tex.inputs[0])
    mix=nodes.new("ShaderNodeMixRGB");mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.57
    mix.inputs[1].default_value=shader.inputs["Base Color"].default_value
    links.new(tex.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],shader.inputs["Base Color"])
    links.new(tex.outputs[0],bump.inputs['Height'])
   else:links.new(noise.outputs['Fac'],bump.inputs['Height'])
   links.new(bump.outputs['Normal'],shader.inputs['Normal'])
 cam.data.ortho_scale={'scissors':.315,'white-bag':.204,'flowers':.66,'large-bag':.517}[path]
 sc.render.filepath=os.path.abspath('../../'+name+'.png')
 b.ops.render.render(write_still=True)
 for obj in objects:b.data.objects.remove(obj,do_unlink=True)
