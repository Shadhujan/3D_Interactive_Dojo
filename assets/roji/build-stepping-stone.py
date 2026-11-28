"""Rebuild the Roji stepping stone: blender -b -t 4 -P assets/roji/build-stepping-stone.py."""

import math
from pathlib import Path

import bpy
from mathutils import Vector, noise

root = Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 1
scene.render.bake.margin = 8

bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12)
stone = bpy.context.object
stone.name = 'Roji_Stone_Runtime'
for vertex in stone.data.vertices:
    x, y, z = vertex.co
    shape = 1 + .11 * noise.noise_vector(Vector((x * 2.2 + 4, y * 2.2, z * 2.2)))[0]
    shape += .055 * math.sin(5 * math.atan2(y, x))
    vertex.co = (x * shape * .48, y * shape * .335,
                 .1 * math.copysign(abs(z) ** .53, z) + .017 * math.sin(x * 3 + y))
for face in stone.data.polygons:
    face.use_smooth = True
stone.data.update()

sculpt = stone.copy()
sculpt.data = stone.data.copy()
scene.collection.objects.link(sculpt)
sculpt.name = 'Roji_Stone_Sculpt'
bpy.context.view_layer.objects.active = sculpt
subdivision = sculpt.modifiers.new('Fine stone relief', 'SUBSURF')
subdivision.levels = 3
bpy.ops.object.modifier_apply(modifier=subdivision.name)
for vertex in sculpt.data.vertices:
    relief = .004 * noise.noise_vector(vertex.co * 35 + Vector((7, 2, 5)))[1]
    relief += .0015 * noise.noise_vector(vertex.co * 115)[0]
    vertex.co += vertex.normal * relief
sculpt.data.update()

material = bpy.data.materials.new('Roji Slate Proof')
material.use_nodes = True
stone.data.materials.append(material)
nodes = material.node_tree.nodes
surface = nodes.get('Principled BSDF')
surface.inputs['Base Color'].default_value = (.19, .18, .16, 1)
surface.inputs['Roughness'].default_value = .87
image = bpy.data.images.new('Roji_Baked_Normal', width=256, height=256, alpha=False)
image.colorspace_settings.name = 'Non-Color'
texture = nodes.new('ShaderNodeTexImage')
texture.image = image
nodes.active = texture
stone.select_set(True)
sculpt.select_set(True)
bpy.context.view_layer.objects.active = stone
bpy.ops.object.bake(type='NORMAL', use_selected_to_active=True, cage_extrusion=.027,
                    max_ray_distance=.09, normal_space='TANGENT')
image.pack()

normal = nodes.new('ShaderNodeNormalMap')
material.node_tree.links.new(texture.outputs['Color'], normal.inputs['Color'])
material.node_tree.links.new(normal.outputs['Normal'], surface.inputs['Normal'])
sculpt.select_set(False)
bpy.ops.export_scene.gltf(filepath=str(root / 'public/models/roji-stepping-stone.glb'),
                          export_format='GLB', use_selection=True,
                          export_draco_mesh_compression_enable=False)
