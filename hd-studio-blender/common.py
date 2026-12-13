"""Umumiy yordamchilar: sahna, kamera, chiroqlar, tuman, aktivlar."""
import bpy, glob, os, math, mathutils
from mathutils import Vector

ROOT = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(ROOT, 'assets')
FPS = 24
TUNGSTEN = (1.0, 0.70, 0.42)
VIOLET = (0.50, 0.42, 1.0)
MOON = (0.55, 0.62, 1.0)

def reset(frames, res=(1600, 670), samples=24):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 4; sc.cycles.volume_bounces = 0
    sc.cycles.volume_step_rate = 8; sc.cycles.volume_max_steps = 128
    sc.cycles.sample_clamp_indirect = 6
    sc.cycles.blur_glossy = 1.0
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.frame_start, sc.frame_end = 1, frames
    sc.render.use_motion_blur = True
    sc.render.motion_blur_shutter = 0.5
    sc.render.film_transparent = False
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    sc.view_settings.exposure = 0.0
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_depth = '8'
    sc.render.image_settings.compression = 15
    w = bpy.data.worlds.new('World'); w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.012, 0.012, 0.02, 1); bg.inputs[1].default_value = 0.15
    sc.world = w
    return sc

def compositor(sc, glare=0.9, size=8, mix=0.0):
    sc.use_nodes = True
    nt = sc.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    rl = nt.nodes.new('CompositorNodeRLayers')
    gl = nt.nodes.new('CompositorNodeGlare')
    for attr, val in (('glare_type', 'FOG_GLOW'), ('quality', 'HIGH'), ('threshold', glare), ('size', size), ('mix', mix)):
        try: setattr(gl, attr, val)
        except Exception: pass
    # 4.5 da ba'zi parametrlar kirish soketi bo'lgan
    for name, val in (('Threshold', glare), ('Size', size / 9.0), ('Strength', 0.6)):
        if name in gl.inputs:
            try: gl.inputs[name].default_value = val
            except Exception: pass
    out = nt.nodes.new('CompositorNodeComposite')
    nt.links.new(rl.outputs['Image'], gl.inputs['Image'])
    nt.links.new(gl.outputs['Image'], out.inputs['Image'])

def bbox(objs):
    mn = Vector((1e9,) * 3); mx = -mn
    for o in objs:
        if o.type != 'MESH': continue
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    return mn, mx

def asset(name, keep=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0, label=None):
    """glTF ni import qiladi, keraksiz qismlarni o'chiradi, pastki markazga root empty qo'yadi."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glob.glob(os.path.join(ASSETS, name, '*.gltf'))[0])
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.type in ('CAMERA', 'LIGHT') or (keep and o.type == 'MESH' and not keep(o.name)):
            bpy.data.objects.remove(o, do_unlink=True)
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    mn, mx = bbox(new)
    root = bpy.data.objects.new(label or name, None)
    bpy.context.scene.collection.objects.link(root)
    root.location = ((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z)
    bpy.context.view_layer.update()
    for o in new:
        if o.parent is None or o.parent not in new:
            mw = o.matrix_world.copy(); o.parent = root; o.matrix_world = mw
    root.location = loc; root.rotation_euler = rot; root.scale = (scale,) * 3
    bpy.context.view_layer.update()
    return root, new

def empty(name, loc):
    e = bpy.data.objects.new(name, None); e.location = loc
    bpy.context.scene.collection.objects.link(e); return e

def track(obj, target):
    c = obj.constraints.new('TRACK_TO'); c.target = target; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'

def camera(lens=50, fstop=2.0, target=None, sensor=36):
    cd = bpy.data.cameras.new('Cam'); cd.lens = lens; cd.sensor_width = sensor
    cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.aperture_blades = 9; cd.dof.aperture_ratio = 1.3  # anamorfik bokeh
    co = bpy.data.objects.new('Cam', cd); bpy.context.scene.collection.objects.link(co)
    bpy.context.scene.camera = co
    if target: track(co, target); cd.dof.focus_object = target
    return co

def light(kind, loc, energy, color=(1, 1, 1), size=0.1, target=None, spot=45, blend=0.3, name=None):
    ld = bpy.data.lights.new(name or kind, kind); ld.energy = energy; ld.color = color
    if kind == 'AREA': ld.size = size
    elif kind in ('SPOT', 'POINT'): ld.shadow_soft_size = size
    if kind == 'SPOT': ld.spot_size = math.radians(spot); ld.spot_blend = blend
    lo = bpy.data.objects.new(ld.name, ld); lo.location = loc
    bpy.context.scene.collection.objects.link(lo)
    if target: track(lo, target)
    return lo

def floor(size=60, dark=0.35, tile=6, rough=(0.25, 0.75)):
    bpy.ops.mesh.primitive_plane_add(size=size)
    p = bpy.context.active_object; p.name = 'Floor'
    m = bpy.data.materials.new('Concrete'); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    d = os.path.join(ASSETS, 'concrete_floor_worn_001')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (size / tile,) * 3
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    def img(fn, non_color=False):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(d, fn))
        if non_color: t.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mp.outputs['Vector'], t.inputs['Vector']); return t
    dif = img('Diffuse.jpg'); mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'
    mul.inputs['Factor'].default_value = 1.0; mul.inputs[7].default_value = (dark, dark, dark * 1.05, 1)
    nt.links.new(dif.outputs['Color'], mul.inputs[6]); nt.links.new(mul.outputs[2], bsdf.inputs['Base Color'])
    rg = img('Rough.jpg', True); mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = rough
    nt.links.new(rg.outputs['Color'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], bsdf.inputs['Roughness'])
    nm = img('nor_gl.jpg', True); nn = nt.nodes.new('ShaderNodeNormalMap'); nn.inputs['Strength'].default_value = 0.6
    nt.links.new(nm.outputs['Color'], nn.inputs['Color']); nt.links.new(nn.outputs['Normal'], bsdf.inputs['Normal'])
    p.data.materials.append(m)
    return p

def haze(density=0.02, color=(0.85, 0.85, 1.0), size=(30, 30, 10), center=(0, 0, 5), aniso=0.55):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    c = bpy.context.active_object; c.name = 'Haze'; c.scale = size
    m = bpy.data.materials.new('HazeMat'); m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); pv = nt.nodes.new('ShaderNodeVolumePrincipled')
    pv.inputs['Color'].default_value = (*color, 1); pv.inputs['Anisotropy'].default_value = aniso
    # notekis tuman: noise bilan zichlik
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.35
    nz.inputs['Detail'].default_value = 3
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.3; mr.inputs['From Max'].default_value = 0.75
    mr.inputs['To Min'].default_value = density * 0.35; mr.inputs['To Max'].default_value = density * 1.6
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], pv.inputs['Density'])
    nt.links.new(pv.outputs['Volume'], out.inputs['Volume'])
    m.name = 'HazeMat'; c.data.materials.append(m)
    c.visible_shadow = False
    return c, mr

def key(obj, path, frame, value, interp='BEZIER'):
    if isinstance(obj, bpy.types.Object) or hasattr(obj, 'keyframe_insert'):
        target = obj
    setattr(target, path, value) if not isinstance(value, tuple) else setattr(target, path, value)
    target.keyframe_insert(data_path=path, frame=frame)
    ad = target.id_data.animation_data if hasattr(target, 'id_data') else None
    act = (ad.action if ad else None)
    if act:
        for fc in getattr(act, 'fcurves', []):
            for kp in fc.keyframe_points:
                if int(kp.co[0]) == frame: kp.interpolation = interp

def socket_key(sock, frame, value, interp='LINEAR'):
    sock.default_value = value
    sock.keyframe_insert('default_value', frame=frame)

def emissive(mat_name, color, strength):
    m = bpy.data.materials.get(mat_name)
    if not m: return None
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Emission Color'].default_value = (*color, 1)
    b.inputs['Emission Strength'].default_value = strength
    return b.inputs['Emission Strength']

def emissive_mat(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*color, 1); e.inputs['Strength'].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs['Surface'])
    return m, e.inputs['Strength']

def flicker(i):
    s = math.sin(i * 127.1 + 311.7) * 43758.5453
    return s - math.floor(s)
