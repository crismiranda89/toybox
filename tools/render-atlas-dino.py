"""
Atlas v3 — Comet / Meteor Impact & Age of Dinosaurs Blender 5.2 Cycles Render
=============================================================================
Renders a 60-frame 1920x1080 movie-quality sequence (d000..d059) branching off
after Venus (f194) in Atlas's Dinosaurs storyline:
  Act 1 (f00..15): Glowing Chicxulub Comet hurtling through deep space toward Cretaceous Earth
  Act 2 (f16..31): Blazing Meteor plunging through the curved blue atmosphere with plasma shockwave
  Act 3 (f32..44): Chicxulub Impact — blinding flash, expanding shockwave ring, molten ejecta plume
  Act 4 (f45..59): Prehistoric Cretaceous volcanic valley at golden twilight with T-Rex,
                   Triceratops, Brachiosaurus, soaring Pterosaurs, Volcano, and blazing sky meteor

Usage:
  blender -b -P tools/render-atlas-dino.py -- --out /tmp/dino-lookdev --res 1280x720 --samples 14 --frames 6,24,38,59
  blender -b -P tools/render-atlas-dino.py -- --out /tmp/dino-prod --res 1920x1080 --samples 16 --all
"""
import argparse
import math
import os
import random
import sys

import bpy
from mathutils import Euler, Vector

# ---------- CLI ----------
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--out', required=True)
ap.add_argument('--res', default='1920x1080')
ap.add_argument('--samples', type=int, default=16)
ap.add_argument('--frames', default='')
ap.add_argument('--all', action='store_true')
args = ap.parse_args(argv)

W, H = map(int, args.res.split('x'))
os.makedirs(args.out, exist_ok=True)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..', 'games', 'atlas', 'assets'))

# ---------- Reset Scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = args.samples
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.03
scene.cycles.use_denoising = True
scene.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 2
scene.cycles.transmission_bounces = 2
scene.cycles.volume_bounces = 0
scene.cycles.volume_step_rate = 2.5
scene.cycles.volume_max_steps = 48
scene.cycles.transparent_max_bounces = 6

# Enable Apple Silicon Metal GPU
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'
prefs.get_devices()
for d in prefs.devices:
    d.use = (d.type == 'METAL')
scene.cycles.device = 'GPU'

scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.frame_start = 0
scene.frame_end = 59

scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.0

# World: pure OLED black space (will animate warm dusk tint in Act 4 via sky dome!)
world = bpy.data.worlds.new('DinoWorld')
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wn.clear()
w_bg = wn.new('ShaderNodeBackground')
w_bg.inputs['Color'].default_value = (0.0, 0.0, 0.0, 1.0)
w_bg.inputs['Strength'].default_value = 0.0
w_out = wn.new('ShaderNodeOutputWorld')
world.node_tree.links.new(w_bg.outputs['Background'], w_out.inputs['Surface'])

# ---------- Compositor (Blender 5.2 API: Fog Glow glare) ----------
scene.use_nodes = True
ng = bpy.data.node_groups.new('DinoComp', 'CompositorNodeTree')
scene.compositing_node_group = ng
ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
cn = ng.nodes
cl = ng.links
rl = cn.new('CompositorNodeRLayers')
glare = cn.new('CompositorNodeGlare')
glare.inputs['Type'].default_value = 'Fog Glow'
glare.inputs['Quality'].default_value = 'High'
glare.inputs['Threshold'].default_value = 1.4
glare.inputs['Strength'].default_value = 0.45
glare.inputs['Size'].default_value = 0.72
comp_out = cn.new('NodeGroupOutput')
cl.new(rl.outputs['Image'], glare.inputs['Image'])
cl.new(glare.outputs['Image'], comp_out.inputs['Image'])

# ---------- Camera ----------
cam_data = bpy.data.cameras.new('MainCam')
cam_data.lens = 34.0
cam_data.clip_start = 0.05
cam_data.clip_end = 5000.0
cam = bpy.data.objects.new('MainCam', cam_data)
scene.collection.objects.link(cam)
scene.camera = cam

cam_target = bpy.data.objects.new('CamTarget', None)
scene.collection.objects.link(cam_target)
ttc = cam.constraints.new('TRACK_TO')
ttc.target = cam_target
ttc.track_axis = 'TRACK_NEGATIVE_Z'
ttc.up_axis = 'UP_Y'


def set_vis(obj, start_f, end_f):
    """Hide object outside [start_f, end_f] so inactive scenes cost 0 raytracing."""
    if start_f > 0:
        obj.hide_render = True
        obj.keyframe_insert('hide_render', frame=0)
        obj.keyframe_insert('hide_render', frame=start_f - 1)
    obj.hide_render = False
    obj.keyframe_insert('hide_render', frame=start_f)
    obj.keyframe_insert('hide_render', frame=end_f)
    if end_f < 59:
        obj.hide_render = True
        obj.keyframe_insert('hide_render', frame=end_f + 1)
        obj.keyframe_insert('hide_render', frame=59)


def smooth_fcurves(obj):
    if not obj.animation_data or not obj.animation_data.action:
        return
    act = obj.animation_data.action
    # Blender 5.x layered actions or legacy fcurves
    curves = getattr(act, 'fcurves', None)
    if curves:
        for fc in curves:
            if 'hide_render' in fc.data_path:
                for kp in fc.keyframe_points:
                    kp.interpolation = 'CONSTANT'


# ==============================================================================
# PART A: SPACE SCENE (Acts 1-3, frames 0..44)
# ==============================================================================
space_col = bpy.data.collections.new('SpaceAct')
scene.collection.children.link(space_col)


def link_space(obj):
    space_col.objects.link(obj)
    set_vis(obj, 0, 44)
    return obj


# 1. Crisp spherical starfield via Geometry Nodes MeshToPoints
rng = random.Random(4207)
star_verts = []
for _ in range(2600):
    u = rng.uniform(-1.0, 1.0)
    a = rng.uniform(0.0, math.tau)
    q = math.sqrt(max(0.0, 1.0 - u * u))
    r = rng.uniform(420.0, 900.0)
    star_verts.append((math.cos(a) * q * r, math.sin(a) * q * r, u * r))

star_mesh = bpy.data.meshes.new('StarsMesh')
star_mesh.from_pydata(star_verts, [], [])
star_obj = bpy.data.objects.new('StarField', star_mesh)
link_space(star_obj)

star_mat = bpy.data.materials.new('StarMat')
star_mat.use_nodes = True
sn = star_mat.node_tree.nodes
sn.clear()
s_oi = sn.new('ShaderNodeObjectInfo')
s_em = sn.new('ShaderNodeEmission')
s_em.inputs['Color'].default_value = (0.86, 0.91, 1.0, 1.0)
s_em.inputs['Strength'].default_value = 3.2
s_out = sn.new('ShaderNodeOutputMaterial')
star_mat.node_tree.links.new(s_em.outputs['Emission'], s_out.inputs['Surface'])

gn_mod = star_obj.modifiers.new('ToPoints', 'NODES')
gn = bpy.data.node_groups.new('StarPointsGN', 'GeometryNodeTree')
gn.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
gn.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
gn_in = gn.nodes.new('NodeGroupInput')
gn_out = gn.nodes.new('NodeGroupOutput')
m2p = gn.nodes.new('GeometryNodeMeshToPoints')
m2p.inputs['Radius'].default_value = 0.52
set_m = gn.nodes.new('GeometryNodeSetMaterial')
set_m.inputs['Material'].default_value = star_mat
gn.links.new(gn_in.outputs['Geometry'], m2p.inputs['Mesh'])
gn.links.new(m2p.outputs['Points'], set_m.inputs['Geometry'])
gn.links.new(set_m.outputs['Geometry'], gn_out.inputs['Geometry'])
gn_mod.node_group = gn

# 2. Sun light for Space Acts
sun_data = bpy.data.lights.new('SpaceSun', 'SUN')
sun_data.energy = 5.5
sun_data.angle = math.radians(1.2)
sun_data.color = (1.0, 0.95, 0.88)
sun_obj = bpy.data.objects.new('SpaceSun', sun_data)
sun_obj.rotation_euler = Euler((math.radians(52), math.radians(-22), math.radians(38)), 'XYZ')
link_space(sun_obj)

# 3. Cretaceous Earth (radius 30, centered at (0, 42, -26))
EARTH_POS = Vector((0.0, 42.0, -26.0))
EARTH_R = 30.0
bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=EARTH_R, location=EARTH_POS)
earth_obj = bpy.context.active_object
earth_obj.name = 'DinoEarth'
scene.collection.objects.unlink(earth_obj)
link_space(earth_obj)
bpy.ops.object.shade_smooth()
earth_obj.rotation_euler = Euler((math.radians(16), math.radians(-18), math.radians(-105)), 'XYZ')

earth_mat = bpy.data.materials.new('DinoEarthMat')
earth_mat.use_nodes = True
en = earth_mat.node_tree.nodes
el = earth_mat.node_tree.links
en.clear()
e_tc = en.new('ShaderNodeTexCoord')
e_day = en.new('ShaderNodeTexImage')
e_day.image = bpy.data.images.load(os.path.join(ASSETS_DIR, 'earth_day.jpg'))
e_cld = en.new('ShaderNodeTexImage')
e_cld.image = bpy.data.images.load(os.path.join(ASSETS_DIR, 'earth_clouds.jpg'))
# Shift land slightly lusher/warmer for Cretaceous tropical feel
e_hsv = en.new('ShaderNodeHueSaturation')
e_hsv.inputs['Hue'].default_value = 0.48
e_hsv.inputs['Saturation'].default_value = 1.22
e_hsv.inputs['Value'].default_value = 0.95
e_mix = en.new('ShaderNodeMix')
e_mix.data_type = 'RGBA'
e_mix.inputs['B'].default_value = (0.97, 0.98, 1.0, 1.0)
e_mul = en.new('ShaderNodeMath')
e_mul.operation = 'MULTIPLY'
e_mul.inputs[1].default_value = 0.72
e_bsdf = en.new('ShaderNodeBsdfPrincipled')
e_bsdf.inputs['Roughness'].default_value = 0.62
e_out = en.new('ShaderNodeOutputMaterial')
el.new(e_tc.outputs['UV'], e_day.inputs['Vector'])
el.new(e_tc.outputs['UV'], e_cld.inputs['Vector'])
el.new(e_day.outputs['Color'], e_hsv.inputs['Color'])
el.new(e_cld.outputs['Color'], e_mul.inputs[0])
el.new(e_mul.outputs['Value'], e_mix.inputs['Factor'])
el.new(e_hsv.outputs['Color'], e_mix.inputs['A'])
el.new(e_mix.outputs['Result'], e_bsdf.inputs['Base Color'])
el.new(e_bsdf.outputs['BSDF'], e_out.inputs['Surface'])
earth_obj.data.materials.append(earth_mat)

# Earth Atmosphere Rim Shell (bright cyan-blue Fresnel halo)
bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=EARTH_R * 1.028, location=EARTH_POS)
atmo_obj = bpy.context.active_object
atmo_obj.name = 'DinoAtmo'
scene.collection.objects.unlink(atmo_obj)
link_space(atmo_obj)
bpy.ops.object.shade_smooth()

atmo_mat = bpy.data.materials.new('DinoAtmoMat')
atmo_mat.use_nodes = True
an = atmo_mat.node_tree.nodes
al = atmo_mat.node_tree.links
an.clear()
a_lw = an.new('ShaderNodeLayerWeight')
a_lw.inputs['Blend'].default_value = 0.34
a_pow = an.new('ShaderNodeMath')
a_pow.operation = 'POWER'
a_pow.inputs[1].default_value = 3.2
a_em = an.new('ShaderNodeEmission')
a_em.inputs['Color'].default_value = (0.18, 0.58, 1.0, 1.0)
a_em.inputs['Strength'].default_value = 3.6
a_tr = an.new('ShaderNodeBsdfTransparent')
a_mix = an.new('ShaderNodeMixShader')
a_out = an.new('ShaderNodeOutputMaterial')
al.new(a_lw.outputs['Facing'], a_pow.inputs[0])
al.new(a_pow.outputs['Value'], a_mix.inputs['Fac'])
al.new(a_tr.outputs['BSDF'], a_mix.inputs[1])
al.new(a_em.outputs['Emission'], a_mix.inputs[2])
al.new(a_mix.outputs['Shader'], a_out.inputs['Surface'])
atmo_obj.data.materials.append(atmo_mat)

# 4. Hero Chicxulub Comet / Meteor Rig (moves along trajectory to impact point on Earth!)
# Impact point on Earth's upper-front-left sunlit surface:
IMPACT_DIR = Vector((-0.14, -0.58, 0.802)).normalized()
IMPACT_POS = EARTH_POS + IMPACT_DIR * (EARTH_R + 0.08)
COMET_START = IMPACT_POS + Vector((-36.0, -54.0, 26.0))

comet_rig = bpy.data.objects.new('CometRig', None)
link_space(comet_rig)

# Align comet_rig so local +Y points along travel direction (toward Earth)
travel_dir = (IMPACT_POS - COMET_START).normalized()
comet_rig.rotation_euler = travel_dir.to_track_quat('Y', 'Z').to_euler()

# Animate comet_rig position: f00 -> f32 (impact!)
for f in range(0, 34):
    t = f / 32.0
    # Slight acceleration as gravity pulls it in
    k = min(1.0, t * (0.78 + 0.22 * t))
    p = COMET_START.lerp(IMPACT_POS, k)
    comet_rig.location = p
    comet_rig.keyframe_insert('location', frame=f)

# Craggy rocky-icy comet nucleus
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1.05, location=(0, 0, 0))
comet_rock = bpy.context.active_object
comet_rock.name = 'CometRock'
scene.collection.objects.unlink(comet_rock)
space_col.objects.link(comet_rock)
set_vis(comet_rock, 0, 32)
comet_rock.parent = comet_rig
bpy.ops.object.shade_smooth()

# Procedural craggy displacement directly on vertices for reliable Cycles detail
r_rng = random.Random(101)
for v in comet_rock.data.vertices:
    co = v.co
    # Irregular potato/asteroid lobes + crater pits
    n1 = math.sin(co.x * 2.4 + 0.7) * math.cos(co.y * 2.1 - 0.4) * math.sin(co.z * 2.7 + 1.1)
    n2 = math.sin(co.x * 5.8 - co.z * 4.3) * 0.11
    scale = 1.0 + 0.24 * n1 + n2
    v.co = Vector((co.x * scale * 1.18, co.y * scale * 1.32, co.z * scale * 0.92))
comet_rock.data.update()

# Spin the rock as it hurtles through space
comet_rock.rotation_euler = (0, 0, 0)
comet_rock.keyframe_insert('rotation_euler', frame=0)
comet_rock.rotation_euler = (math.radians(260), math.radians(140), math.radians(190))
comet_rock.keyframe_insert('rotation_euler', frame=32)

comet_mat = bpy.data.materials.new('CometRockMat')
comet_mat.use_nodes = True
cn_r = comet_mat.node_tree.nodes
cl_r = comet_mat.node_tree.links
cn_r.clear()
r_tc = cn_r.new('ShaderNodeTexCoord')
r_noi = cn_r.new('ShaderNodeTexNoise')
r_noi.inputs['Scale'].default_value = 4.5
r_noi.inputs['Detail'].default_value = 8.0
r_noi.inputs['Roughness'].default_value = 0.65
r_cr = cn_r.new('ShaderNodeValToRGB')
r_cr.color_ramp.elements[0].position = 0.25
r_cr.color_ramp.elements[0].color = (0.04, 0.045, 0.055, 1.0)
r_cr.color_ramp.elements[1].position = 0.78
r_cr.color_ramp.elements[1].color = (0.28, 0.24, 0.21, 1.0)
# Glowing molten cracks that ramp up during atmospheric entry (f16..32)
r_hot = cn_r.new('ShaderNodeValToRGB')
r_hot.color_ramp.elements[0].position = 0.62
r_hot.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
r_hot.color_ramp.elements[1].position = 0.85
r_hot.color_ramp.elements[1].color = (1.0, 0.36, 0.05, 1.0)
r_bump = cn_r.new('ShaderNodeBump')
r_bump.inputs['Strength'].default_value = 0.7
r_bsdf = cn_r.new('ShaderNodeBsdfPrincipled')
r_bsdf.inputs['Roughness'].default_value = 0.88
r_out = cn_r.new('ShaderNodeOutputMaterial')
cl_r.new(r_tc.outputs['Object'], r_noi.inputs['Vector'])
cl_r.new(r_noi.outputs['Fac'], r_cr.inputs['Fac'])
cl_r.new(r_noi.outputs['Fac'], r_hot.inputs['Fac'])
cl_r.new(r_noi.outputs['Fac'], r_bump.inputs['Height'])
cl_r.new(r_cr.outputs['Color'], r_bsdf.inputs['Base Color'])
cl_r.new(r_hot.outputs['Color'], r_bsdf.inputs['Emission Color'])
cl_r.new(r_bump.outputs['Normal'], r_bsdf.inputs['Normal'])
cl_r.new(r_bsdf.outputs['BSDF'], r_out.inputs['Surface'])
comet_rock.data.materials.append(comet_mat)

# Keyframe molten surface emission strength: cold icy-rock in space -> glowing incandescent in atmo
r_bsdf.inputs['Emission Strength'].default_value = 0.15
r_bsdf.inputs['Emission Strength'].keyframe_insert('default_value', frame=0)
r_bsdf.inputs['Emission Strength'].default_value = 0.4
r_bsdf.inputs['Emission Strength'].keyframe_insert('default_value', frame=14)
r_bsdf.inputs['Emission Strength'].default_value = 9.0
r_bsdf.inputs['Emission Strength'].keyframe_insert('default_value', frame=24)
r_bsdf.inputs['Emission Strength'].default_value = 22.0
r_bsdf.inputs['Emission Strength'].keyframe_insert('default_value', frame=32)

# 5. Volumetric Comet Tail (Cyan-blue ion tail + Golden dust tail trailing in -Y of comet_rig)
bpy.ops.mesh.primitive_cone_add(vertices=36, radius1=8.2, radius2=3.0, depth=32.0, location=(0, -15.5, 0))
tail_obj = bpy.context.active_object
tail_obj.name = 'CometTailVol'
scene.collection.objects.unlink(tail_obj)
space_col.objects.link(tail_obj)
set_vis(tail_obj, 0, 32)
tail_obj.parent = comet_rig
tail_obj.rotation_euler = Euler((math.radians(-90), 0, 0), 'XYZ')
bpy.ops.object.shade_smooth()

tail_mat = bpy.data.materials.new('CometTailMat')
tail_mat.use_nodes = True
tn = tail_mat.node_tree.nodes
tl = tail_mat.node_tree.links
tn.clear()
t_tc = tn.new('ShaderNodeTexCoord')
t_sep = tn.new('ShaderNodeSeparateXYZ')
# Z in cone local space: -16 (wide back) to +16 (front near nucleus)
t_map_z = tn.new('ShaderNodeMapRange')
t_map_z.inputs['From Min'].default_value = -15.5
t_map_z.inputs['From Max'].default_value = 15.0
t_map_z.inputs['To Min'].default_value = 0.0
t_map_z.inputs['To Max'].default_value = 1.0
t_pow_z = tn.new('ShaderNodeMath')
t_pow_z.operation = 'POWER'
t_pow_z.inputs[1].default_value = 1.9
# Radial falloff from cone axis (fades smoothly to 0 well inside cone wall!)
t_rx = tn.new('ShaderNodeMath'); t_rx.operation = 'MULTIPLY'
t_ry = tn.new('ShaderNodeMath'); t_ry.operation = 'MULTIPLY'
t_r2 = tn.new('ShaderNodeMath'); t_r2.operation = 'ADD'
t_rad = tn.new('ShaderNodeMapRange')
t_rad.inputs['From Min'].default_value = 0.0
t_rad.inputs['From Max'].default_value = 4.2
t_rad.inputs['To Min'].default_value = 1.0
t_rad.inputs['To Max'].default_value = 0.0
t_rad_pow = tn.new('ShaderNodeMath'); t_rad_pow.operation = 'POWER'; t_rad_pow.inputs[1].default_value = 2.6
# Streaky plasma noise stretched along cone Z
t_map_n = tn.new('ShaderNodeMapping')
t_map_n.inputs['Scale'].default_value = (1.6, 1.6, 0.12)
t_noi = tn.new('ShaderNodeTexNoise')
t_noi.inputs['Scale'].default_value = 3.6
t_noi.inputs['Detail'].default_value = 6.0
t_noi_pow = tn.new('ShaderNodeMath'); t_noi_pow.operation = 'POWER'; t_noi_pow.inputs[1].default_value = 2.0
t_m1 = tn.new('ShaderNodeMath'); t_m1.operation = 'MULTIPLY'
t_m2 = tn.new('ShaderNodeMath'); t_m2.operation = 'MULTIPLY'
t_str = tn.new('ShaderNodeMath'); t_str.operation = 'MULTIPLY'
t_str.inputs[1].default_value = 3.0
# Color shifts from icy cyan-blue (f00..15) to blazing fiery orange-gold (f18..32)!
t_col_mix = tn.new('ShaderNodeMix')
t_col_mix.data_type = 'RGBA'
t_col_mix.inputs['A'].default_value = (0.24, 0.78, 1.0, 1.0)   # icy comet cyan
t_col_mix.inputs['B'].default_value = (1.0, 0.42, 0.06, 1.0)   # blazing meteor plasma
t_vol = tn.new('ShaderNodeEmission')
t_out = tn.new('ShaderNodeOutputMaterial')

tl.new(t_tc.outputs['Object'], t_sep.inputs['Vector'])
tl.new(t_sep.outputs['Z'], t_map_z.inputs['Value'])
tl.new(t_map_z.outputs['Result'], t_pow_z.inputs[0])
tl.new(t_sep.outputs['X'], t_rx.inputs[0]); tl.new(t_sep.outputs['X'], t_rx.inputs[1])
tl.new(t_sep.outputs['Y'], t_ry.inputs[0]); tl.new(t_sep.outputs['Y'], t_ry.inputs[1])
tl.new(t_rx.outputs['Value'], t_r2.inputs[0]); tl.new(t_ry.outputs['Value'], t_r2.inputs[1])
tl.new(t_r2.outputs['Value'], t_rad.inputs['Value'])
tl.new(t_rad.outputs['Result'], t_rad_pow.inputs[0])
tl.new(t_tc.outputs['Object'], t_map_n.inputs['Vector'])
tl.new(t_map_n.outputs['Vector'], t_noi.inputs['Vector'])
tl.new(t_noi.outputs['Fac'], t_noi_pow.inputs[0])
tl.new(t_pow_z.outputs['Value'], t_m1.inputs[0]); tl.new(t_rad_pow.outputs['Value'], t_m1.inputs[1])
tl.new(t_m1.outputs['Value'], t_m2.inputs[0]); tl.new(t_noi_pow.outputs['Value'], t_m2.inputs[1])
tl.new(t_m2.outputs['Value'], t_str.inputs[0])
tl.new(t_col_mix.outputs['Result'], t_vol.inputs['Color'])
tl.new(t_str.outputs['Value'], t_vol.inputs['Strength'])
tl.new(t_vol.outputs['Emission'], t_out.inputs['Volume'])
tail_obj.data.materials.append(tail_mat)

# Keyframe comet tail color & intensity: cyan comet -> white-orange blazing meteor!
t_col_mix.inputs['Factor'].default_value = 0.0
t_col_mix.inputs['Factor'].keyframe_insert('default_value', frame=0)
t_col_mix.inputs['Factor'].default_value = 0.12
t_col_mix.inputs['Factor'].keyframe_insert('default_value', frame=14)
t_col_mix.inputs['Factor'].default_value = 1.0
t_col_mix.inputs['Factor'].keyframe_insert('default_value', frame=22)
t_col_mix.inputs['Factor'].keyframe_insert('default_value', frame=32)

t_str.inputs[1].default_value = 2.2
t_str.inputs[1].keyframe_insert('default_value', frame=0)
t_str.inputs[1].default_value = 2.6
t_str.inputs[1].keyframe_insert('default_value', frame=14)
t_str.inputs[1].default_value = 5.2
t_str.inputs[1].keyframe_insert('default_value', frame=24)
t_str.inputs[1].default_value = 7.5
t_str.inputs[1].keyframe_insert('default_value', frame=32)

# 6. Bow Shock Plasma Shell around comet nose (glows brightly in Act 2: f15..32)
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1.95, location=(0, 0.35, 0))
shock_obj = bpy.context.active_object
shock_obj.name = 'CometBowShock'
scene.collection.objects.unlink(shock_obj)
space_col.objects.link(shock_obj)
set_vis(shock_obj, 0, 32)
shock_obj.parent = comet_rig
shock_obj.scale = (1.0, 1.15, 0.95)
bpy.ops.object.shade_smooth()

shock_mat = bpy.data.materials.new('BowShockMat')
shock_mat.use_nodes = True
bn = shock_mat.node_tree.nodes
bl = shock_mat.node_tree.links
bn.clear()
b_tc = bn.new('ShaderNodeTexCoord')
b_len = bn.new('ShaderNodeVectorMath'); b_len.operation = 'LENGTH'
b_map = bn.new('ShaderNodeMapRange')
b_map.inputs['From Min'].default_value = 0.35
b_map.inputs['From Max'].default_value = 1.9
b_map.inputs['To Min'].default_value = 1.0
b_map.inputs['To Max'].default_value = 0.0
b_pow = bn.new('ShaderNodeMath'); b_pow.operation = 'POWER'; b_pow.inputs[1].default_value = 2.4
b_str = bn.new('ShaderNodeMath'); b_str.operation = 'MULTIPLY'
b_col = bn.new('ShaderNodeMix'); b_col.data_type = 'RGBA'
b_col.inputs['A'].default_value = (0.45, 0.85, 1.0, 1.0)
b_col.inputs['B'].default_value = (1.0, 0.72, 0.25, 1.0)
b_em = bn.new('ShaderNodeEmission')
b_out = bn.new('ShaderNodeOutputMaterial')
bl.new(b_tc.outputs['Object'], b_len.inputs[0])
bl.new(b_len.outputs['Value'], b_map.inputs['Value'])
bl.new(b_map.outputs['Result'], b_pow.inputs[0])
bl.new(b_pow.outputs['Value'], b_str.inputs[0])
bl.new(b_col.outputs['Result'], b_em.inputs['Color'])
bl.new(b_str.outputs['Value'], b_em.inputs['Strength'])
bl.new(b_em.outputs['Emission'], b_out.inputs['Volume'])
shock_obj.data.materials.append(shock_mat)

b_col.inputs['Factor'].default_value = 0.0
b_col.inputs['Factor'].keyframe_insert('default_value', frame=0)
b_col.inputs['Factor'].default_value = 0.1
b_col.inputs['Factor'].keyframe_insert('default_value', frame=14)
b_col.inputs['Factor'].default_value = 1.0
b_col.inputs['Factor'].keyframe_insert('default_value', frame=22)

b_str.inputs[1].default_value = 0.55
b_str.inputs[1].keyframe_insert('default_value', frame=0)
b_str.inputs[1].default_value = 0.8
b_str.inputs[1].keyframe_insert('default_value', frame=14)
b_str.inputs[1].default_value = 4.2
b_str.inputs[1].keyframe_insert('default_value', frame=24)
b_str.inputs[1].default_value = 8.5
b_str.inputs[1].keyframe_insert('default_value', frame=32)

# 7. Chicxulub Impact Explosion (f32..44) at IMPACT_POS aligned to Earth normal
impact_rig = bpy.data.objects.new('ImpactRig', None)
impact_rig.location = IMPACT_POS
impact_rig.rotation_euler = IMPACT_DIR.to_track_quat('Z', 'Y').to_euler()
space_col.objects.link(impact_rig)
set_vis(impact_rig, 32, 44)

# Blinding Fireball Core
bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=20, radius=1.0, location=(0, 0, 0.2))
imp_core = bpy.context.active_object
imp_core.name = 'ImpactFireball'
scene.collection.objects.unlink(imp_core)
space_col.objects.link(imp_core)
set_vis(imp_core, 32, 44)
imp_core.parent = impact_rig
bpy.ops.object.shade_smooth()

imp_mat = bpy.data.materials.new('ImpactFireMat')
imp_mat.use_nodes = True
in_ = imp_mat.node_tree.nodes
il_ = imp_mat.node_tree.links
in_.clear()
i_tc = in_.new('ShaderNodeTexCoord')
i_len = in_.new('ShaderNodeVectorMath'); i_len.operation = 'LENGTH'
i_noi = in_.new('ShaderNodeTexNoise'); i_noi.inputs['Scale'].default_value = 3.2; i_noi.inputs['Detail'].default_value = 6.0
i_map = in_.new('ShaderNodeMapRange')
i_map.inputs['From Min'].default_value = 0.1
i_map.inputs['From Max'].default_value = 1.0
i_map.inputs['To Min'].default_value = 1.0
i_map.inputs['To Max'].default_value = 0.0
i_cr = in_.new('ShaderNodeValToRGB')
i_cr.color_ramp.elements[0].position = 0.05; i_cr.color_ramp.elements[0].color = (0.8, 0.12, 0.01, 1.0)
e_mid = i_cr.color_ramp.elements.new(0.45); e_mid.color = (1.0, 0.55, 0.08, 1.0)
i_cr.color_ramp.elements[2].position = 0.85; i_cr.color_ramp.elements[2].color = (1.0, 0.96, 0.82, 1.0)
i_mul = in_.new('ShaderNodeMath'); i_mul.operation = 'MULTIPLY'
i_str = in_.new('ShaderNodeMath'); i_str.operation = 'MULTIPLY'; i_str.inputs[1].default_value = 14.0
i_em = in_.new('ShaderNodeEmission')
i_out = in_.new('ShaderNodeOutputMaterial')
il_.new(i_tc.outputs['Object'], i_len.inputs[0])
il_.new(i_tc.outputs['Object'], i_noi.inputs['Vector'])
il_.new(i_len.outputs['Value'], i_map.inputs['Value'])
il_.new(i_map.outputs['Result'], i_cr.inputs['Fac'])
il_.new(i_map.outputs['Result'], i_mul.inputs[0])
il_.new(i_noi.outputs['Fac'], i_mul.inputs[1])
il_.new(i_mul.outputs['Value'], i_str.inputs[0])
il_.new(i_cr.outputs['Color'], i_em.inputs['Color'])
il_.new(i_str.outputs['Value'], i_em.inputs['Strength'])
il_.new(i_em.outputs['Emission'], i_out.inputs['Volume'])
imp_core.data.materials.append(imp_mat)

# Expanding Volumetric Shockwave Ring across the atmosphere/ocean (soft plasma cloud, zero hard edges!)
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1.0, depth=0.35, location=(0, 0, 0.35))
imp_ring = bpy.context.active_object
imp_ring.name = 'ImpactShockRing'
scene.collection.objects.unlink(imp_ring)
space_col.objects.link(imp_ring)
set_vis(imp_ring, 32, 44)
imp_ring.parent = impact_rig
bpy.ops.object.shade_smooth()

ring_mat = bpy.data.materials.new('ShockRingMat')
ring_mat.use_nodes = True
rn = ring_mat.node_tree.nodes
rl_ = ring_mat.node_tree.links
rn.clear()
r_tc = rn.new('ShaderNodeTexCoord')
r_sep = rn.new('ShaderNodeSeparateXYZ')
r_rx = rn.new('ShaderNodeMath'); r_rx.operation = 'MULTIPLY'
r_ry = rn.new('ShaderNodeMath'); r_ry.operation = 'MULTIPLY'
r_r2 = rn.new('ShaderNodeMath'); r_r2.operation = 'ADD'
r_rad = rn.new('ShaderNodeMath'); r_rad.operation = 'SQRT'
# Ring peak around r = 0.78, fading smoothly to 0 at r = 0.50 and r = 1.0
r_sub = rn.new('ShaderNodeMath'); r_sub.operation = 'SUBTRACT'; r_sub.inputs[1].default_value = 0.78
r_abs = rn.new('ShaderNodeMath'); r_abs.operation = 'ABSOLUTE'
r_band = rn.new('ShaderNodeMapRange')
r_band.inputs['From Min'].default_value = 0.0
r_band.inputs['From Max'].default_value = 0.22
r_band.inputs['To Min'].default_value = 1.0
r_band.inputs['To Max'].default_value = 0.0
r_pow = rn.new('ShaderNodeMath'); r_pow.operation = 'POWER'; r_pow.inputs[1].default_value = 2.0
r_noi = rn.new('ShaderNodeTexNoise'); r_noi.inputs['Scale'].default_value = 7.5; r_noi.inputs['Detail'].default_value = 6.0
r_m1 = rn.new('ShaderNodeMath'); r_m1.operation = 'MULTIPLY'
r_str = rn.new('ShaderNodeMath'); r_str.operation = 'MULTIPLY'; r_str.inputs[1].default_value = 6.0
r_em = rn.new('ShaderNodeEmission')
r_em.inputs['Color'].default_value = (1.0, 0.56, 0.16, 1.0)
r_out = rn.new('ShaderNodeOutputMaterial')
rl_.new(r_tc.outputs['Object'], r_sep.inputs['Vector'])
rl_.new(r_sep.outputs['X'], r_rx.inputs[0]); rl_.new(r_sep.outputs['X'], r_rx.inputs[1])
rl_.new(r_sep.outputs['Y'], r_ry.inputs[0]); rl_.new(r_sep.outputs['Y'], r_ry.inputs[1])
rl_.new(r_rx.outputs['Value'], r_r2.inputs[0]); rl_.new(r_ry.outputs['Value'], r_r2.inputs[1])
rl_.new(r_r2.outputs['Value'], r_rad.inputs[0])
rl_.new(r_rad.outputs['Value'], r_sub.inputs[0])
rl_.new(r_sub.outputs['Value'], r_abs.inputs[0])
rl_.new(r_abs.outputs['Value'], r_band.inputs['Value'])
rl_.new(r_band.outputs['Result'], r_pow.inputs[0])
rl_.new(r_tc.outputs['Object'], r_noi.inputs['Vector'])
rl_.new(r_pow.outputs['Value'], r_m1.inputs[0]); rl_.new(r_noi.outputs['Fac'], r_m1.inputs[1])
rl_.new(r_m1.outputs['Value'], r_str.inputs[0])
rl_.new(r_str.outputs['Value'], r_em.inputs['Strength'])
rl_.new(r_em.outputs['Emission'], r_out.inputs['Volume'])
imp_ring.data.materials.append(ring_mat)

# Molten Ejecta Plume arcing upward from impact
bpy.ops.mesh.primitive_cone_add(vertices=36, radius1=0.6, radius2=4.2, depth=7.0, location=(0, 0, 3.6))
imp_plume = bpy.context.active_object
imp_plume.name = 'ImpactPlume'
scene.collection.objects.unlink(imp_plume)
space_col.objects.link(imp_plume)
set_vis(imp_plume, 33, 44)
imp_plume.parent = impact_rig
bpy.ops.object.shade_smooth()
imp_plume.data.materials.append(imp_mat)

# Animate Impact growth f32..44
for f in range(32, 45):
    k = (f - 32) / 12.0
    s_core = 0.8 + 5.8 * math.pow(k, 0.65)
    imp_core.scale = (s_core, s_core, s_core * 0.72)
    imp_core.keyframe_insert('scale', frame=f)

    s_ring = 0.6 + 11.5 * math.pow(k, 0.78)
    imp_ring.scale = (s_ring, s_ring, 0.45 + 0.55 * (1.0 - k))
    imp_ring.keyframe_insert('scale', frame=f)

    s_plume = 0.1 + 1.45 * k
    imp_plume.scale = (s_plume, s_plume, 0.1 + 1.5 * math.pow(k, 0.8))
    imp_plume.keyframe_insert('scale', frame=f)

    # Intensity spikes at f34 then settles to glowing orange clouds
    i_str.inputs[1].default_value = 28.0 if f <= 34 else max(3.5, 22.0 * (1.0 - 0.78 * k))
    i_str.inputs[1].keyframe_insert('default_value', frame=f)


# ==============================================================================
# PART B: PREHISTORIC CRETACEOUS VALLEY & DINOSAURS (Act 4, frames 45..59)
# Uses the high-res 16:9 studio-painted Cretaceous valley plate (valley_plate.jpg)
# with a warm golden impact-flash reveal (f45..47) and smooth 3D camera pullback
# from the blazing sky meteor down into the full hero dinosaur panorama at f59
# (pixel-exact match for the seamless dissolve into interactive dino.js!).
# ==============================================================================
dino_col = bpy.data.collections.new('DinoValleyAct')
scene.collection.children.link(dino_col)


def link_dino(obj):
    dino_col.objects.link(obj)
    set_vis(obj, 45, 59)
    return obj


# 16:9 hero plate centered at (0, 20, 0), width = 16, height = 9 (exact 16:9)
bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0.0, 20.0, 0.0))
plate = bpy.context.active_object
plate.name = 'DinoValleyPlate'
scene.collection.objects.unlink(plate)
link_dino(plate)
plate.rotation_euler = Euler((math.radians(90), 0.0, 0.0), 'XYZ')
plate.scale = (16.0, 9.0, 1.0)

plate_mat = bpy.data.materials.new('DinoValleyPlateMat')
plate_mat.use_nodes = True
pn = plate_mat.node_tree.nodes
pl = plate_mat.node_tree.links
pn.clear()
p_tc = pn.new('ShaderNodeTexCoord')
p_img = pn.new('ShaderNodeTexImage')
p_img.image = bpy.data.images.load(os.path.join(ASSETS_DIR, 'dino', 'valley_plate.jpg'))
p_img.extension = 'EXTEND'
# Warm golden flash overlay at f45..47 that fades out cleanly to 0 for a smooth bridge from Impact f44!
p_mix = pn.new('ShaderNodeMix')
p_mix.data_type = 'RGBA'
p_mix.inputs['B'].default_value = (1.0, 0.62, 0.22, 1.0)
p_em = pn.new('ShaderNodeEmission')
p_em.inputs['Strength'].default_value = 1.0
p_out = pn.new('ShaderNodeOutputMaterial')
pl.new(p_tc.outputs['UV'], p_img.inputs['Vector'])
pl.new(p_img.outputs['Color'], p_mix.inputs['A'])
pl.new(p_mix.outputs['Result'], p_em.inputs['Color'])
pl.new(p_em.outputs['Emission'], p_out.inputs['Surface'])
plate.data.materials.append(plate_mat)

p_mix.inputs['Factor'].default_value = 0.82
p_mix.inputs['Factor'].keyframe_insert('default_value', frame=45)
p_mix.inputs['Factor'].default_value = 0.25
p_mix.inputs['Factor'].keyframe_insert('default_value', frame=47)
p_mix.inputs['Factor'].default_value = 0.0
p_mix.inputs['Factor'].keyframe_insert('default_value', frame=49)
p_mix.inputs['Factor'].keyframe_insert('default_value', frame=59)

# Note: At f59, camera at (0, 0, 0) looking at (0, 20, 0) with 36mm sensor and lens = 45mm
# frames width = 20 * (36 / 45) = 16.0 and height = 9.0 -> exact 100% pixel match to valley_plate.jpg!


# ==============================================================================
# CAMERA CHOREOGRAPHY (Frames 0..59)
# ==============================================================================
for f in range(0, 60):
    if f <= 32:
        # Ride alongside the comet -> blazing meteor plunging toward Earth!
        t = f / 32.0
        k = min(1.0, t * (0.78 + 0.22 * t))
        c_pos = COMET_START.lerp(IMPACT_POS, k)
        # Camera sits off the right-rear side of the comet, keeping comet & long tail squarely in left-center while Earth looms on the right!
        side_off = Vector((11.5 - 3.5 * t, -13.0 + 4.5 * t, 4.4 - 1.4 * t))
        cam.location = c_pos + side_off
        cam_target.location = c_pos + travel_dir * (2.5 + 4.5 * t)
        cam_data.lens = 32.0 + 5.0 * t
    elif f <= 44:
        # Pull back into dramatic orbital view of the Chicxulub Impact!
        k = (f - 32) / 12.0
        p0 = IMPACT_POS + Vector((8.0, -8.5, 3.0))
        p1 = IMPACT_POS + Vector((17.0, -21.0, 14.5))
        cam.location = p0.lerp(p1, k)
        cam_target.location = IMPACT_POS + IMPACT_DIR * (0.4 + 1.8 * k)
        cam_data.lens = 37.0 - 5.0 * k
    else:
        # Act 4 (f45..59): Start zoomed toward the blazing sky meteor & smoothly pull back to full 16:9 hero valley at f59!
        k = (f - 45) / 14.0
        ke = 1.0 - (1.0 - k) ** 3
        cam.location = Vector((-1.4 * (1.0 - ke), 7.5 * (1.0 - ke), 2.1 * (1.0 - ke)))
        cam_target.location = Vector((-1.4 * (1.0 - ke), 20.0, 2.1 * (1.0 - ke)))
        cam_data.lens = 45.0

    cam.keyframe_insert('location', frame=f)
    cam_target.keyframe_insert('location', frame=f)
    cam_data.keyframe_insert('lens', frame=f)

for obj in bpy.data.objects:
    smooth_fcurves(obj)

# ---------- Render Requested Frames ----------
if args.all:
    frames_to_render = list(range(0, 60))
elif args.frames:
    frames_to_render = [int(x.strip()) for x in args.frames.split(',') if x.strip()]
else:
    frames_to_render = [6, 24, 38, 59]

for f in frames_to_render:
    scene.frame_set(f)
    scene.render.filepath = os.path.join(args.out, f'd{f:03d}.png')
    bpy.ops.render.render(write_still=True)
    print(f'[dino-render] rendered d{f:03d}.png', flush=True)
