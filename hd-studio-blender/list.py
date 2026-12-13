import bpy, glob, sys, os, mathutils
n = sys.argv[sys.argv.index('--') + 1]
bpy.ops.import_scene.gltf(filepath=glob.glob(f'assets/{n}/*.gltf')[0])
for o in bpy.data.objects:
    if o.type != 'MESH': print('OBJ', o.type, o.name, o.parent.name if o.parent else ''); continue
    bb = [o.matrix_world @ mathutils.Vector(c) for c in o.bound_box]
    mn = [round(min(v[i] for v in bb), 2) for i in range(3)]; mx = [round(max(v[i] for v in bb), 2) for i in range(3)]
    print('MESH', o.name, 'parent', o.parent.name if o.parent else '-', mn, mx, [m.name for m in o.data.materials])
