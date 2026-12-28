import bpy,os
for o in list(bpy.context.scene.objects):
 if o.type!='MESH' or o.name=='SCENE' or o.name.startswith('Logo'):bpy.data.objects.remove(o,do_unlink=True)
for m in bpy.data.materials:
 m.use_nodes=False
bpy.ops.export_scene.gltf(filepath=os.path.abspath("E30.glb"),export_format='GLB',export_materials='PLACEHOLDER' if False else 'EXPORT',export_texcoords=False,export_image_format='NONE',export_animations=False,export_extras=False,export_cameras=False,export_lights=False)
