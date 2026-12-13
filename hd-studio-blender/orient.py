import bpy, sys, os, math
sys.path.insert(0, os.getcwd())
from common import *
n = sys.argv[sys.argv.index('--') + 1]
for i, (name, d) in enumerate([('px', (1, 0, 0)), ('nx', (-1, 0, 0)), ('py', (0, 1, 0)), ('ny', (0, -1, 0))]):
    sc = reset(1, res=(320, 240), samples=8)
    root, objs = asset(n)
    mn, mx = bbox(objs); c = (mn + mx) / 2; r = max(mx - mn) * 2.2
    t = empty('t', c); cam = camera(35, 22, t); cam.location = c + Vector(d) * r + Vector((0, 0, r * 0.25))
    light('AREA', c + Vector((0, 0, r)), 50 * r * r, size=r)
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 3
    sc.render.filepath = f'{ROOT}/test/or_{n}_{name}.png'; bpy.ops.render.render(write_still=True)
