import bpy, os, sys, mathutils, glob
base = os.path.join(os.path.dirname(bpy.data.filepath) if bpy.data.filepath else os.getcwd(), 'assets')
names = sorted(d for d in os.listdir(base) if glob.glob(os.path.join(base, d, '*.gltf')))
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = True
sc.render.resolution_x = 360; sc.render.resolution_y = 270
for n in names:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.import_scene.gltf(filepath=glob.glob(os.path.join(base, n, '*.gltf'))[0])
    objs = [o for o in bpy.data.objects if o.type == 'MESH']
    mn = mathutils.Vector((1e9,)*3); mx = -mn
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c); mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
    size = mx - mn; ctr = (mx + mn) / 2
    print('DIM', n, [round(v, 3) for v in size], 'meshes', len(objs), flush=True)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    r = max(size) * 1.6
    co.location = ctr + mathutils.Vector((r * 0.8, -r, r * 0.5))
    co.rotation_euler = (ctr - co.location).to_track_quat('-Z', 'Y').to_euler()
    l = bpy.data.lights.new('k', 'AREA'); l.energy = 300 * r * r; l.size = r
    lo = bpy.data.objects.new('k', l); sc.collection.objects.link(lo); lo.location = ctr + mathutils.Vector((-r, -r, r)); lo.rotation_euler = (ctr - lo.location).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0.3; sc.world = w
    sc.render.filepath = os.path.join(os.getcwd(), 'preview', n + '.png')
    bpy.ops.render.render(write_still=True)
