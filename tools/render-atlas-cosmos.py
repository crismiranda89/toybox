#!/usr/bin/env python3
"""
Atlas v2 — Movie-Quality Cosmic Journey Renderer (Blender 5.2+ Cycles Metal)
Continuous 160-frame 3D flythrough (sampled to 100 WebP frames f000..f099 in Atlas):
  Act 1 (render f1..28  -> WebP f000..f017): The Big Bang (Singularity -> Fiery Turbulent Plasma)
  Act 2 (render f29..59 -> WebP f018..f036): Cosmic Web Filaments & Emerging Galaxies
  Act 3 (render f60..81 -> WebP f037..f050): Galaxy Cluster approaching our Milky Way
  Act 4 (render f82..136-> WebP f051..f084): Hero Milky Way (Barred Spiral + Dark Dust Lanes)
  Act 5 (render f137..160->WebP f085..f099): Orion Arm Dive -> Blazing Textured Sun (Solar handoff)
"""

import argparse
import math
import os
import random
import sys
import bpy
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
parser = argparse.ArgumentParser()
parser.add_argument("--mode", choices=["lookdev", "full", "frames"], default="lookdev")
parser.add_argument("--frames", default="")
parser.add_argument("--out", default="/tmp/atlas-lookdev-v5")
parser.add_argument("--width", type=int, default=1920)
parser.add_argument("--height", type=int, default=1080)
parser.add_argument("--samples", type=int, default=24)
parser.add_argument("--start", type=int, default=1)
parser.add_argument("--end", type=int, default=220)
parser.add_argument("--count", type=int, default=0, help="If >0, render N evenly-spaced frames (with subframes) across start..end as frame_000.png..frame_{N-1}.png")
parser.add_argument("--schedule", choices=["", "smooth160", "smooth200", "earth50", "earth90", "sun110"], default="", help="Non-linear dense schedule (sun110 renders unbroken f140..f249 from Milky Way exit -> Sun -> All 8 Planets -> Earth)")
parser.add_argument("--skip-existing", action="store_true", help="#1215: skip jobs whose PNG is already in --out (resume a long run)")
parser.add_argument("--tracks", default="", help="#1215: merge planet label positions into this JSON (keys '160', '160.5', '160.125' ...) instead of assets/cosmos/planet_tracks.json")
parser.add_argument("--dense", default="", help="#1215 doubling: 'A:B:L' renders ONLY the new in-between frames of level L "
                    "(1 = halves _08, 2 = quarters _04/_12, 3 = eighths, 4 = sixteenths) between live WebP frames fA..fB, "
                    "at the Blender times the live frames were rendered at (frame_A_08.png ...). Existing frames are never re-rendered.")
args = parser.parse_args(argv)

os.makedirs(args.out, exist_ok=True)
TOTAL_FRAMES = 220
ASSETS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "games", "atlas", "assets"))

# ---------------------------------------------------------------------------
# Reset & Fast High-Quality Cycles Metal GPU setup
# ---------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = TOTAL_FRAMES
scene.render.engine = "CYCLES"
scene.cycles.device = "GPU"
scene.cycles.samples = args.samples
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.02
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.cycles.volume_step_rate = 2.8
scene.cycles.volume_preview_step_rate = 2.8
scene.cycles.volume_max_steps = 56
scene.cycles.max_bounces = 2
scene.cycles.diffuse_bounces = 0
scene.cycles.glossy_bounces = 0
scene.cycles.transmission_bounces = 0
scene.cycles.volume_bounces = 0
scene.cycles.transparent_max_bounces = 10
scene.cycles.sample_clamp_direct = 80.0   # Allow true HDR peaks (Singularity & Sun) to trigger high-threshold glare!
scene.cycles.sample_clamp_indirect = 3.0

prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"
prefs.refresh_devices()
for d in prefs.devices:
    d.use = (d.type == "METAL")
    if d.use:
        print(f"[Cosmos] Enabled GPU: {d.name}")

scene.render.resolution_x = args.width
scene.render.resolution_y = args.height
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"

scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass
scene.view_settings.exposure = 0.0
scene.view_settings.gamma = 1.0

world = bpy.data.worlds.new("CosmosWorld")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wn.clear()
w_bg = wn.new("ShaderNodeBackground")
w_bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
w_bg.inputs["Strength"].default_value = 0.0
w_out = wn.new("ShaderNodeOutputWorld")
world.node_tree.links.new(w_bg.outputs["Background"], w_out.inputs["Surface"])


def add_node(nt, ntype, loc=(0, 0)):
    n = nt.nodes.new(ntype)
    n.location = loc
    return n


def make_smooth_fcurves(id_data):
    ad = getattr(id_data, "animation_data", None)
    if not ad or not ad.action:
        return
    fcurves = []
    if hasattr(ad.action, "fcurves"):
        fcurves = list(ad.action.fcurves)
    elif hasattr(ad.action, "layers"):
        for layer in ad.action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    fcurves.extend(bag.fcurves)
    for fc in fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "BEZIER"
            kp.handle_left_type = "AUTO_CLAMPED"
            kp.handle_right_type = "AUTO_CLAMPED"


def key_visibility(obj, show_start, show_end):
    for f, hidden in [(1, show_start > 1), (max(1, show_start - 1), show_start > 1),
                      (show_start, False), (show_end, False),
                      (min(TOTAL_FRAMES, show_end + 1), show_end < TOTAL_FRAMES)]:
        obj.hide_render = hidden
        obj.keyframe_insert("hide_render", frame=f)


def make_star_pointcloud(name, coords, radii, colors, mat):
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(coords, [], [])
    r_attr = mesh.attributes.new("star_rad", "FLOAT", "POINT")
    r_attr.data.foreach_set("value", radii)
    c_attr = mesh.attributes.new("Col", "FLOAT_COLOR", "POINT")
    c_attr.data.foreach_set("color", colors)

    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat)

    mod = obj.modifiers.new("ToPoints", "NODES")
    ng = bpy.data.node_groups.new(name + "GN", "GeometryNodeTree")
    mod.node_group = ng
    ng.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    gi = ng.nodes.new("NodeGroupInput")
    go = ng.nodes.new("NodeGroupOutput")
    m2p = ng.nodes.new("GeometryNodeMeshToPoints")
    na = ng.nodes.new("GeometryNodeInputNamedAttribute")
    na.data_type = "FLOAT"
    na.inputs["Name"].default_value = "star_rad"
    sm = ng.nodes.new("GeometryNodeSetMaterial")
    sm.inputs["Material"].default_value = mat
    ng.links.new(gi.outputs["Geometry"], m2p.inputs["Mesh"])
    ng.links.new(na.outputs["Attribute"], m2p.inputs["Radius"])
    ng.links.new(m2p.outputs["Points"], sm.inputs["Geometry"])
    ng.links.new(sm.outputs["Geometry"], go.inputs["Geometry"])
    return obj


# ---------------------------------------------------------------------------
# 1. Deep-Field Background Starfield (9,000 razor-sharp sub-pixel pinpoints)
# ---------------------------------------------------------------------------
def build_background_stars():
    rng = random.Random(42)
    palette = [
        (0.64, 0.80, 1.0),
        (0.88, 0.93, 1.0),
        (1.0, 0.96, 0.88),
        (1.0, 0.80, 0.54),
        (1.0, 0.62, 0.36),
    ]
    weights = [0.24, 0.30, 0.24, 0.14, 0.08]
    coords, radii, colors = [], [], []
    for _ in range(9000):
        u = rng.uniform(-1.0, 1.0)
        theta = rng.uniform(0.0, math.tau)
        s = math.sqrt(max(0.0, 1.0 - u * u))
        r = rng.uniform(410.0, 520.0)
        coords.append((r * s * math.cos(theta), r * u, r * s * math.sin(theta) + 80.0))
        # Power-law tiny pinpoints (90% crisp 1px stars, never giant bokeh balls)
        p = rng.random() ** 4.5
        radii.append(0.11 + p * 0.36)
        bright = 0.45 + (rng.random() ** 3.2) * 5.0
        base = rng.choices(palette, weights=weights, k=1)[0]
        colors.extend((base[0] * bright, base[1] * bright, base[2] * bright, 1.0))

    mat = bpy.data.materials.new("BGStarsMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    attr = add_node(nt, "ShaderNodeAttribute", (-380, 0)); attr.attribute_name = "Col"
    em = add_node(nt, "ShaderNodeEmission", (-120, 0))
    out = add_node(nt, "ShaderNodeOutputMaterial", (160, 0))
    nt.links.new(attr.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])

    # Dim background stars near the blinding Sun (f162..205) so tiny true-scale planet dots pop cleanly against dark space!
    for f, st in [(1, 0.0), (18, 0.0), (36, 1.0), (160, 0.9), (164, 0.18), (204, 0.22), (220, 0.78)]:
        em.inputs["Strength"].default_value = st
        em.inputs["Strength"].keyframe_insert("default_value", frame=f)
    make_smooth_fcurves(mat.node_tree)

    obj = make_star_pointcloud("BGStars", coords, radii, colors, mat)
    key_visibility(obj, 18, TOTAL_FRAMES)
    return obj


# ---------------------------------------------------------------------------
# 2. ACT 1 — THE BIG BANG (z = 265, active frames 1..46)
#    v5: True Blackbody HDR Singularity (18000K, Emission=95 -> razor anamorphic streak)
#        + Asymmetric turbulent Blackbody volumetric plasma shockwave (NO hard sphere, NO pastel!)
# ---------------------------------------------------------------------------
def build_big_bang():
    bb_center = Vector((0.0, 0.0, 265.0))

    # 2a. Feathered HDR Singularity Core (fades away by f10 so zero hard sphere during plasma!)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1.0, location=bb_center)
    core = bpy.context.active_object
    core.name = "BigBangCore"

    mat_core = bpy.data.materials.new("BigBangCoreMat")
    mat_core.use_nodes = True
    nt = mat_core.node_tree
    nt.nodes.clear()
    lw = add_node(nt, "ShaderNodeLayerWeight", (-520, 80)); lw.inputs["Blend"].default_value = 0.5
    sub = add_node(nt, "ShaderNodeMath", (-320, -100)); sub.operation = "SUBTRACT"; sub.inputs[0].default_value = 1.0
    nt.links.new(lw.outputs["Facing"], sub.inputs[1])
    pw = add_node(nt, "ShaderNodeMath", (-140, -100)); pw.operation = "POWER"; pw.inputs[1].default_value = 4.5
    nt.links.new(sub.outputs["Value"], pw.inputs[0])

    bb = add_node(nt, "ShaderNodeBlackbody", (-240, 140))
    bb.inputs["Temperature"].default_value = 16000.0
    em = add_node(nt, "ShaderNodeEmission", (40, 120))
    nt.links.new(bb.outputs["Color"], em.inputs["Color"])
    tr = add_node(nt, "ShaderNodeBsdfTransparent", (40, -80))
    mix = add_node(nt, "ShaderNodeMixShader", (280, 20))
    out = add_node(nt, "ShaderNodeOutputMaterial", (500, 20))
    nt.links.new(pw.outputs["Value"], mix.inputs["Fac"])
    nt.links.new(tr.outputs["BSDF"], mix.inputs[1])
    nt.links.new(em.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    core.data.materials.append(mat_core)

    # Pinpoint ultra-HDR ignition on f1 (4px pinpoint -> razor-thin anamorphic glint!), melts away by f10
    for f, sc, st in [(1, 0.055, 160.0), (4, 0.28, 70.0), (9, 0.6, 4.0), (12, 0.8, 0.0)]:
        core.scale = (sc, sc, sc); core.keyframe_insert("scale", frame=f)
        em.inputs["Strength"].default_value = st; em.inputs["Strength"].keyframe_insert("default_value", frame=f)
    key_visibility(core, 1, 12)

    # 2b. Volumetric Primordial Plasma Shockwave (Blackbody 14000K -> 4500K -> 2200K -> 1400K)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=1.0, location=bb_center)
    plasma = bpy.context.active_object
    plasma.name = "BigBangPlasma"

    mat_p = bpy.data.materials.new("BigBangPlasmaMat")
    mat_p.use_nodes = True
    nt = mat_p.node_tree
    nt.nodes.clear()

    tc = add_node(nt, "ShaderNodeTexCoord", (-1400, 0))
    vlen = add_node(nt, "ShaderNodeVectorMath", (-1160, 280)); vlen.operation = "LENGTH"
    nt.links.new(tc.outputs["Object"], vlen.inputs[0])

    # Break 360-degree radial symmetry with 3D turbulent domain warp (NOT a flat 2D radial blur!)
    n_asym = add_node(nt, "ShaderNodeTexNoise", (-1160, -160))
    n_asym.inputs["Scale"].default_value = 2.4
    n_asym.inputs["Detail"].default_value = 5.0
    n_asym.inputs["Roughness"].default_value = 0.68
    nt.links.new(tc.outputs["Object"], n_asym.inputs["Vector"])

    # Distort radius heavily so billowing plasma plumes burst asymmetrically into black space
    r_jit = add_node(nt, "ShaderNodeMapRange", (-900, 120))
    r_jit.inputs["To Min"].default_value = -0.38
    r_jit.inputs["To Max"].default_value = 0.38
    nt.links.new(n_asym.outputs["Fac"], r_jit.inputs["Value"])

    r_org = add_node(nt, "ShaderNodeMath", (-680, 240)); r_org.operation = "ADD"
    nt.links.new(vlen.outputs["Value"], r_org.inputs[0]); nt.links.new(r_jit.outputs["Result"], r_org.inputs[1])

    # Turbulent 3D billowy plasma filaments (no uniform spoke symmetry!)
    v_warp = add_node(nt, "ShaderNodeMix", (-900, -180)); v_warp.data_type = "VECTOR"; v_warp.inputs["Factor"].default_value = 0.55
    nt.links.new(tc.outputs["Object"], v_warp.inputs["A"]); nt.links.new(n_asym.outputs["Color"], v_warp.inputs["B"])

    n_turb = add_node(nt, "ShaderNodeTexNoise", (-680, -180))
    n_turb.inputs["Scale"].default_value = 4.2
    n_turb.inputs["Detail"].default_value = 5.5
    n_turb.inputs["Roughness"].default_value = 0.72
    n_turb.inputs["Distortion"].default_value = 1.1
    nt.links.new(v_warp.outputs["Result"], n_turb.inputs["Vector"])

    # Razor-sharp plasma filaments separated by deep dark voids (POWER 2.6 = zero beige smoke!)
    fil_s = add_node(nt, "ShaderNodeMath", (-460, -240)); fil_s.operation = "SUBTRACT"; fil_s.inputs[1].default_value = 0.5
    nt.links.new(n_turb.outputs["Fac"], fil_s.inputs[0])
    fil_a = add_node(nt, "ShaderNodeMath", (-280, -240)); fil_a.operation = "ABSOLUTE"
    nt.links.new(fil_s.outputs["Value"], fil_a.inputs[0])
    fil_r0 = add_node(nt, "ShaderNodeMapRange", (-120, -240))
    fil_r0.interpolation_type = "SMOOTHSTEP"
    fil_r0.inputs["From Min"].default_value = 0.0
    fil_r0.inputs["From Max"].default_value = 0.065
    fil_r0.inputs["To Min"].default_value = 1.0
    fil_r0.inputs["To Max"].default_value = 0.0
    nt.links.new(fil_a.outputs["Value"], fil_r0.inputs["Value"])
    fil_ridge = add_node(nt, "ShaderNodeMath", (20, -240)); fil_ridge.operation = "POWER"; fil_ridge.inputs[1].default_value = 2.8
    nt.links.new(fil_r0.outputs["Result"], fil_ridge.inputs[0])

    # Un-jittered hard safety envelope so clouds reach 0.0 WELL BEFORE the sphere boundary (zero domain clipping!)
    safe_env = add_node(nt, "ShaderNodeMapRange", (-400, 440))
    safe_env.interpolation_type = "SMOOTHSTEP"
    safe_env.inputs["From Min"].default_value = 0.48; safe_env.inputs["From Max"].default_value = 0.86
    safe_env.inputs["To Min"].default_value = 1.0; safe_env.inputs["To Max"].default_value = 0.0
    nt.links.new(vlen.outputs["Value"], safe_env.inputs["Value"])

    # Organic turbulent shockwave envelope + searing hot focal core (feathered, never a hard circle!)
    shell = add_node(nt, "ShaderNodeValToRGB", (-400, 240))
    cr = shell.color_ramp
    cr.interpolation = "B_SPLINE"
    cr.elements[0].position = 0.0; cr.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    e1 = cr.elements.new(0.28); e1.color = (0.45, 0.45, 0.45, 1.0)
    e2 = cr.elements.new(0.56); e2.color = (0.85, 0.85, 0.85, 1.0)
    cr.elements[-1].position = 0.84; cr.elements[-1].color = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(r_org.outputs["Value"], shell.inputs["Fac"])

    em_fil0 = add_node(nt, "ShaderNodeMath", (160, 40)); em_fil0.operation = "MULTIPLY"
    nt.links.new(shell.outputs["Color"], em_fil0.inputs[0]); nt.links.new(fil_ridge.outputs["Value"], em_fil0.inputs[1])

    em_fil = add_node(nt, "ShaderNodeMath", (300, 40)); em_fil.operation = "MULTIPLY"
    nt.links.new(em_fil0.outputs["Value"], em_fil.inputs[0]); nt.links.new(safe_env.outputs["Result"], em_fil.inputs[1])

    # Tight hot 14000K core (inner 20%) -> fiery molten gold -> deep crimson-amber shock tendrils!
    temp_map = add_node(nt, "ShaderNodeMapRange", (-100, 420))
    temp_map.inputs["From Min"].default_value = 0.04
    temp_map.inputs["From Max"].default_value = 0.44
    temp_map.inputs["To Min"].default_value = 14000.0
    temp_map.inputs["To Max"].default_value = 1600.0
    nt.links.new(r_org.outputs["Value"], temp_map.inputs["Value"])

    bb_col = add_node(nt, "ShaderNodeBlackbody", (160, 420))
    nt.links.new(temp_map.outputs["Result"], bb_col.inputs["Temperature"])

    em_gain = add_node(nt, "ShaderNodeValue", (280, -120))
    em_final = add_node(nt, "ShaderNodeMath", (480, 40)); em_final.operation = "MULTIPLY"
    nt.links.new(em_fil.outputs["Value"], em_final.inputs[0]); nt.links.new(em_gain.outputs["Value"], em_final.inputs[1])

    # Dramatic dark self-shadowing plasma billows so filaments pop against #000!
    dens_gain = add_node(nt, "ShaderNodeMath", (480, -160)); dens_gain.operation = "MULTIPLY"; dens_gain.inputs[1].default_value = 0.55
    nt.links.new(em_fil.outputs["Value"], dens_gain.inputs[0])

    pv = add_node(nt, "ShaderNodeVolumePrincipled", (720, 80))
    pv.inputs["Color"].default_value = (0.03, 0.01, 0.008, 1.0)
    nt.links.new(dens_gain.outputs["Value"], pv.inputs["Density"])
    nt.links.new(bb_col.outputs["Color"], pv.inputs["Emission Color"])
    nt.links.new(em_final.outputs["Value"], pv.inputs["Emission Strength"])

    out = add_node(nt, "ShaderNodeOutputMaterial", (980, 80))
    nt.links.new(pv.outputs["Volume"], out.inputs["Volume"])
    plasma.data.materials.append(mat_p)

    # Frame 1: whisper-thin corona; Frame 14: 13.5 radius fits cleanly inside 1080p top & bottom with fiery contrast!
    for f, sc, gain in [(1, 0.55, 0.08), (5, 4.8, 0.72), (14, 13.5, 0.45), (26, 26.0, 0.18), (38, 42.0, 0.04), (46, 54.0, 0.0)]:
        plasma.scale = (sc, sc, sc); plasma.keyframe_insert("scale", frame=f)
        em_gain.outputs[0].default_value = gain; em_gain.outputs[0].keyframe_insert("default_value", frame=f)

    plasma.rotation_euler = (0.0, 0.0, 0.0); plasma.keyframe_insert("rotation_euler", frame=1)
    plasma.rotation_euler = (0.22, 0.48, 0.30); plasma.keyframe_insert("rotation_euler", frame=46)
    key_visibility(plasma, 1, 46)

    make_smooth_fcurves(core); make_smooth_fcurves(plasma)
    make_smooth_fcurves(mat_core.node_tree); make_smooth_fcurves(mat_p.node_tree)
    return core, plasma


# ---------------------------------------------------------------------------
# 3. ACT 2 — COSMIC WEB FILAMENTS (75% true #000 OLED voids!) + JWST SUPERCLUSTER
# ---------------------------------------------------------------------------
def build_cosmic_web():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=1.0, location=(0.0, 4.0, 170.0))
    web = bpy.context.active_object
    web.name = "CosmicWeb"
    web.scale = (110.0, 78.0, 92.0)

    mat = bpy.data.materials.new("CosmicWebMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    tc = add_node(nt, "ShaderNodeTexCoord", (-1200, 0))
    vlen = add_node(nt, "ShaderNodeVectorMath", (-960, 240)); vlen.operation = "LENGTH"
    nt.links.new(tc.outputs["Object"], vlen.inputs[0])

    env = add_node(nt, "ShaderNodeMapRange", (-740, 240))
    env.interpolation_type = "SMOOTHSTEP"
    env.inputs["From Min"].default_value = 0.28; env.inputs["From Max"].default_value = 0.94
    env.inputs["To Min"].default_value = 1.0; env.inputs["To Max"].default_value = 0.0
    nt.links.new(vlen.outputs["Value"], env.inputs["Value"])

    # Tight 1D filaments surrounded by vast pure-black #000000 cosmic voids!
    n1 = add_node(nt, "ShaderNodeTexNoise", (-960, -80))
    n1.inputs["Scale"].default_value = 3.8; n1.inputs["Detail"].default_value = 4.0; n1.inputs["Roughness"].default_value = 0.58
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"])
    s1 = add_node(nt, "ShaderNodeMath", (-760, -80)); s1.operation = "SUBTRACT"; s1.inputs[1].default_value = 0.5
    nt.links.new(n1.outputs["Fac"], s1.inputs[0])
    a1 = add_node(nt, "ShaderNodeMath", (-600, -80)); a1.operation = "ABSOLUTE"
    nt.links.new(s1.outputs["Value"], a1.inputs[0])
    f1 = add_node(nt, "ShaderNodeMapRange", (-420, -80)); f1.interpolation_type = "SMOOTHSTEP"
    f1.inputs["From Min"].default_value = 0.0; f1.inputs["From Max"].default_value = 0.026
    f1.inputs["To Min"].default_value = 1.0; f1.inputs["To Max"].default_value = 0.0
    nt.links.new(a1.outputs["Value"], f1.inputs["Value"])

    v_off = add_node(nt, "ShaderNodeVectorMath", (-1140, -320)); v_off.operation = "ADD"; v_off.inputs[1].default_value = (13.7, 29.1, 41.3)
    nt.links.new(tc.outputs["Object"], v_off.inputs[0])
    n2 = add_node(nt, "ShaderNodeTexNoise", (-960, -320))
    n2.inputs["Scale"].default_value = 4.6; n2.inputs["Detail"].default_value = 4.0; n2.inputs["Roughness"].default_value = 0.58
    nt.links.new(v_off.outputs["Vector"], n2.inputs["Vector"])
    s2 = add_node(nt, "ShaderNodeMath", (-760, -320)); s2.operation = "SUBTRACT"; s2.inputs[1].default_value = 0.5
    nt.links.new(n2.outputs["Fac"], s2.inputs[0])
    a2 = add_node(nt, "ShaderNodeMath", (-600, -320)); a2.operation = "ABSOLUTE"
    nt.links.new(s2.outputs["Value"], a2.inputs[0])
    f2 = add_node(nt, "ShaderNodeMapRange", (-420, -320)); f2.interpolation_type = "SMOOTHSTEP"
    f2.inputs["From Min"].default_value = 0.0; f2.inputs["From Max"].default_value = 0.026
    f2.inputs["To Min"].default_value = 1.0; f2.inputs["To Max"].default_value = 0.0
    nt.links.new(a2.outputs["Value"], f2.inputs["Value"])

    strand = add_node(nt, "ShaderNodeMath", (-180, -160)); strand.operation = "MULTIPLY"
    nt.links.new(f1.outputs["Result"], strand.inputs[0]); nt.links.new(f2.outputs["Result"], strand.inputs[1])
    # Steep power curve so faint fog is crushed to pure #000 and only crisp filament spines glow!
    strand_p = add_node(nt, "ShaderNodeMath", (-10, -160)); strand_p.operation = "POWER"; strand_p.inputs[1].default_value = 1.6
    nt.links.new(strand.outputs["Value"], strand_p.inputs[0])

    mask = add_node(nt, "ShaderNodeMath", (160, 20)); mask.operation = "MULTIPLY"
    nt.links.new(strand_p.outputs["Value"], mask.inputs[0]); nt.links.new(env.outputs["Result"], mask.inputs[1])

    # Deep midnight-indigo filaments -> electric cyan-blue -> warm golden supercluster nodes
    cr = add_node(nt, "ShaderNodeValToRGB", (140, 260))
    cr.color_ramp.elements[0].position = 0.0; cr.color_ramp.elements[0].color = (0.04, 0.08, 0.34, 1.0)
    e1 = cr.color_ramp.elements.new(0.45); e1.color = (0.14, 0.36, 0.85, 1.0)
    cr.color_ramp.elements[-1].position = 0.88; cr.color_ramp.elements[-1].color = (1.0, 0.72, 0.28, 1.0)
    nt.links.new(strand_p.outputs["Value"], cr.inputs["Fac"])

    gain = add_node(nt, "ShaderNodeValue", (140, -160))
    em_str = add_node(nt, "ShaderNodeMath", (340, 0)); em_str.operation = "MULTIPLY"
    nt.links.new(mask.outputs["Value"], em_str.inputs[0]); nt.links.new(gain.outputs["Value"], em_str.inputs[1])

    em = add_node(nt, "ShaderNodeEmission", (540, 60))
    nt.links.new(cr.outputs["Color"], em.inputs["Color"])
    nt.links.new(em_str.outputs["Value"], em.inputs["Strength"])

    out = add_node(nt, "ShaderNodeOutputMaterial", (780, 60))
    nt.links.new(em.outputs["Emission"], out.inputs["Volume"])
    web.data.materials.append(mat)

    # 85% dimmer than v4 -> 75% true #000000 OLED voids with luminous Illustris-style filaments!
    for f, g in [(20, 0.0), (38, 0.042), (62, 0.022), (80, 0.005), (90, 0.0)]:
        gain.outputs[0].default_value = g
        gain.outputs[0].keyframe_insert("default_value", frame=f)
    key_visibility(web, 22, 90)
    make_smooth_fcurves(mat.node_tree)
    return web


def make_cluster_galaxy_material(name, style="spiral_blue", seed=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    tc = add_node(nt, "ShaderNodeTexCoord", (-1500, 0))
    sep = add_node(nt, "ShaderNodeSeparateXYZ", (-1300, 120))
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])

    x2 = add_node(nt, "ShaderNodeMath", (-1100, 260)); x2.operation = "MULTIPLY"
    nt.links.new(sep.outputs["X"], x2.inputs[0]); nt.links.new(sep.outputs["X"], x2.inputs[1])
    y2 = add_node(nt, "ShaderNodeMath", (-1100, 120)); y2.operation = "MULTIPLY"
    nt.links.new(sep.outputs["Y"], y2.inputs[0]); nt.links.new(sep.outputs["Y"], y2.inputs[1])
    r2 = add_node(nt, "ShaderNodeMath", (-920, 200)); r2.operation = "ADD"
    nt.links.new(x2.outputs["Value"], r2.inputs[0]); nt.links.new(y2.outputs["Value"], r2.inputs[1])
    r = add_node(nt, "ShaderNodeMath", (-740, 200)); r.operation = "SQRT"
    nt.links.new(r2.outputs["Value"], r.inputs[0])

    renv = add_node(nt, "ShaderNodeMapRange", (-520, 240))
    renv.interpolation_type = "SMOOTHSTEP"
    renv.inputs["From Min"].default_value = 0.0; renv.inputs["From Max"].default_value = 0.90
    renv.inputs["To Min"].default_value = 1.0; renv.inputs["To Max"].default_value = 0.0
    nt.links.new(r.outputs["Value"], renv.inputs["Value"])
    renv_p = add_node(nt, "ShaderNodeMath", (-320, 240)); renv_p.operation = "POWER"; renv_p.inputs[1].default_value = 2.2
    nt.links.new(renv.outputs["Result"], renv_p.inputs[0])

    bulge = add_node(nt, "ShaderNodeMapRange", (-520, 40))
    bulge.interpolation_type = "SMOOTHSTEP"
    bulge.inputs["From Min"].default_value = 0.0; bulge.inputs["From Max"].default_value = 0.34
    bulge.inputs["To Min"].default_value = 1.0; bulge.inputs["To Max"].default_value = 0.0
    nt.links.new(r.outputs["Value"], bulge.inputs["Value"])
    bulge_p = add_node(nt, "ShaderNodeMath", (-320, 40)); bulge_p.operation = "POWER"; bulge_p.inputs[1].default_value = 3.4
    nt.links.new(bulge.outputs["Result"], bulge_p.inputs[0])

    emerge = add_node(nt, "ShaderNodeValue", (860, -240))
    for f, v in [(1, 0.0), (24, 0.0), (42, 1.0), (160, 1.0)]:
        emerge.outputs[0].default_value = v
        emerge.outputs[0].keyframe_insert("default_value", frame=f)

    if style == "elliptical":
        # Tight crisp de Vaucouleurs profile (POWER 5.8 = sharp distant elliptical jewel, never a blurry smudge!)
        ell = add_node(nt, "ShaderNodeMath", (-100, 240)); ell.operation = "POWER"; ell.inputs[1].default_value = 5.8
        nt.links.new(renv.outputs["Result"], ell.inputs[0])
        col_r = add_node(nt, "ShaderNodeValToRGB", (140, 240))
        col_r.color_ramp.elements[0].position = 0.0; col_r.color_ramp.elements[0].color = (0.72, 0.44, 0.18, 1.0)
        col_r.color_ramp.elements[1].position = 0.78; col_r.color_ramp.elements[1].color = (1.0, 0.90, 0.68, 1.0)
        nt.links.new(ell.outputs["Value"], col_r.inputs["Fac"])

        st0 = add_node(nt, "ShaderNodeMath", (160, 40)); st0.operation = "MULTIPLY"; st0.inputs[1].default_value = 3.6
        nt.links.new(ell.outputs["Value"], st0.inputs[0])
        st = add_node(nt, "ShaderNodeMath", (380, 40)); st.operation = "MULTIPLY"
        nt.links.new(st0.outputs["Value"], st.inputs[0]); nt.links.new(emerge.outputs[0], st.inputs[1])

        em = add_node(nt, "ShaderNodeEmission", (580, 140))
        nt.links.new(col_r.outputs["Color"], em.inputs["Color"]); nt.links.new(st.outputs["Value"], em.inputs["Strength"])
        tr = add_node(nt, "ShaderNodeBsdfTransparent", (580, -40))
        add_s = add_node(nt, "ShaderNodeAddShader", (800, 60))
        nt.links.new(tr.outputs["BSDF"], add_s.inputs[0]); nt.links.new(em.outputs["Emission"], add_s.inputs[1])
        out = add_node(nt, "ShaderNodeOutputMaterial", (1020, 60))
        nt.links.new(add_s.outputs["Shader"], out.inputs["Surface"])
        make_smooth_fcurves(mat.node_tree)
        return mat

    ang = add_node(nt, "ShaderNodeMath", (-1100, -100)); ang.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Y"], ang.inputs[0]); nt.links.new(sep.outputs["X"], ang.inputs[1])

    n_warp = add_node(nt, "ShaderNodeTexNoise", (-920, -340))
    n_warp.inputs["Scale"].default_value = 4.6 + (seed % 2.5); n_warp.inputs["Detail"].default_value = 7.0; n_warp.inputs["Roughness"].default_value = 0.72
    nt.links.new(tc.outputs["Object"], n_warp.inputs["Vector"])
    w_off = add_node(nt, "ShaderNodeMapRange", (-720, -340)); w_off.inputs["To Min"].default_value = -1.4; w_off.inputs["To Max"].default_value = 1.4
    nt.links.new(n_warp.outputs["Fac"], w_off.inputs["Value"])

    r_off = add_node(nt, "ShaderNodeMath", (-740, -160)); r_off.operation = "ADD"; r_off.inputs[1].default_value = 0.08
    nt.links.new(r.outputs["Value"], r_off.inputs[0])
    r_log = add_node(nt, "ShaderNodeMath", (-560, -160)); r_log.operation = "LOGARITHM"; r_log.inputs[1].default_value = 2.71828
    nt.links.new(r_off.outputs["Value"], r_log.inputs[0])
    twist = add_node(nt, "ShaderNodeMath", (-380, -160)); twist.operation = "MULTIPLY"; twist.inputs[1].default_value = 3.5
    nt.links.new(r_log.outputs["Value"], twist.inputs[0])

    ph0 = add_node(nt, "ShaderNodeMath", (-200, -120)); ph0.operation = "ADD"
    nt.links.new(ang.outputs["Value"], ph0.inputs[0]); nt.links.new(twist.outputs["Value"], ph0.inputs[1])
    ph = add_node(nt, "ShaderNodeMath", (-20, -120)); ph.operation = "ADD"
    nt.links.new(ph0.outputs["Value"], ph.inputs[0]); nt.links.new(w_off.outputs["Result"], ph.inputs[1])

    two = add_node(nt, "ShaderNodeMath", (140, -120)); two.operation = "MULTIPLY"; two.inputs[1].default_value = 2.0
    nt.links.new(ph.outputs["Value"], two.inputs[0])
    sw = add_node(nt, "ShaderNodeMath", (300, -120)); sw.operation = "COSINE"
    nt.links.new(two.outputs["Value"], sw.inputs[0])

    n_cl = add_node(nt, "ShaderNodeTexNoise", (-200, -400))
    n_cl.inputs["Scale"].default_value = 12.0 + (seed % 4.0); n_cl.inputs["Detail"].default_value = 8.0; n_cl.inputs["Roughness"].default_value = 0.76
    nt.links.new(tc.outputs["Object"], n_cl.inputs["Vector"])
    cl_m = add_node(nt, "ShaderNodeMapRange", (80, -400))
    cl_m.inputs["From Min"].default_value = 0.36; cl_m.inputs["From Max"].default_value = 0.80
    cl_m.inputs["To Min"].default_value = 0.04; cl_m.inputs["To Max"].default_value = 1.0
    nt.links.new(n_cl.outputs["Fac"], cl_m.inputs["Value"])

    arm_v = add_node(nt, "ShaderNodeMapRange", (460, -120))
    arm_v.inputs["From Min"].default_value = -0.12; arm_v.inputs["From Max"].default_value = 1.0
    arm_v.inputs["To Min"].default_value = 0.04; arm_v.inputs["To Max"].default_value = 1.0
    nt.links.new(sw.outputs["Value"], arm_v.inputs["Value"])

    arm_n = add_node(nt, "ShaderNodeMath", (640, -180)); arm_n.operation = "MULTIPLY"
    nt.links.new(arm_v.outputs["Result"], arm_n.inputs[0]); nt.links.new(cl_m.outputs["Result"], arm_n.inputs[1])
    arm_e = add_node(nt, "ShaderNodeMath", (800, -40)); arm_e.operation = "MULTIPLY"
    nt.links.new(arm_n.outputs["Value"], arm_e.inputs[0]); nt.links.new(renv_p.outputs["Value"], arm_e.inputs[1])

    b_sc = add_node(nt, "ShaderNodeMath", (640, 120)); b_sc.operation = "MULTIPLY"; b_sc.inputs[1].default_value = 2.2
    nt.links.new(bulge_p.outputs["Value"], b_sc.inputs[0])
    tot = add_node(nt, "ShaderNodeMath", (960, 40)); tot.operation = "ADD"
    nt.links.new(arm_e.outputs["Value"], tot.inputs[0]); nt.links.new(b_sc.outputs["Value"], tot.inputs[1])

    mix_col = add_node(nt, "ShaderNodeMix", (960, 260)); mix_col.data_type = "RGBA"
    if style == "spiral_blue":
        mix_col.inputs["A"].default_value = (0.36, 0.62, 1.0, 1.0)
        mix_col.inputs["B"].default_value = (1.0, 0.82, 0.52, 1.0)
    else:
        mix_col.inputs["A"].default_value = (0.86, 0.56, 0.36, 1.0)
        mix_col.inputs["B"].default_value = (1.0, 0.88, 0.64, 1.0)
    nt.links.new(bulge_p.outputs["Value"], mix_col.inputs["Factor"])

    st0 = add_node(nt, "ShaderNodeMath", (1120, -40)); st0.operation = "MULTIPLY"; st0.inputs[1].default_value = 3.8
    nt.links.new(tot.outputs["Value"], st0.inputs[0])
    st = add_node(nt, "ShaderNodeMath", (1280, -40)); st.operation = "MULTIPLY"
    nt.links.new(st0.outputs["Value"], st.inputs[0]); nt.links.new(emerge.outputs[0], st.inputs[1])

    em = add_node(nt, "ShaderNodeEmission", (1440, 140))
    nt.links.new(mix_col.outputs["Result"], em.inputs["Color"]); nt.links.new(st.outputs["Value"], em.inputs["Strength"])
    tr = add_node(nt, "ShaderNodeBsdfTransparent", (1440, -60))
    add_s = add_node(nt, "ShaderNodeAddShader", (1660, 40))
    nt.links.new(tr.outputs["BSDF"], add_s.inputs[0]); nt.links.new(em.outputs["Emission"], add_s.inputs[1])
    out = add_node(nt, "ShaderNodeOutputMaterial", (1860, 40))
    nt.links.new(add_s.outputs["Shader"], out.inputs["Surface"])
    make_smooth_fcurves(mat.node_tree)
    return mat


def build_galaxy_cluster():
    """Poisson-spaced JWST deep-field galaxies: zero overlapping clones, clear camera flythrough corridor."""
    rng = random.Random(311)
    mats = [
        make_cluster_galaxy_material("ClusterSpiralBlue1", "spiral_blue", 1.1),
        make_cluster_galaxy_material("ClusterSpiralBlue2", "spiral_blue", 2.9),
        make_cluster_galaxy_material("ClusterSpiralGold", "spiral_gold", 4.7),
        make_cluster_galaxy_material("ClusterElliptical", "elliptical", 6.3),
    ]
    weights = [0.46, 0.36, 0.18, 0.0]  # Crisp tilted spirals only (eliminates blurry tan foreground smudges!)

    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=1.0, fill_type="NGON")
    base_mesh = bpy.context.active_object.data
    bpy.data.objects.remove(bpy.context.active_object, do_unlink=True)

    cluster_col = bpy.data.collections.new("GalaxyCluster")
    scene.collection.children.link(cluster_col)

    placed = []
    attempts = 0
    while len(placed) < 120 and attempts < 2000:
        attempts += 1
        z = rng.uniform(62.0, 222.0)
        spread_x = 26.0 + (z - 55.0) * 0.45
        spread_y = 16.0 + (z - 55.0) * 0.30
        x = rng.uniform(-spread_x, spread_x)
        y = rng.uniform(-spread_y, spread_y) + (z - 55.0) * 0.08
        pos = Vector((x, y, z))

        # Keep wide 22-unit clear corridor around camera spline so NO razor edge-on needle or blurry foreground blob appears!
        if math.hypot(x, y - 10.0) < 22.0:
            continue
        if z < 130.0 and math.hypot(x, y - 18.0) < 26.0:
            continue
        # Enforce Poisson-like minimum separation so galaxies never clip/overlap each other
        if any((pos - p).length < 13.0 for p in placed):
            continue
        placed.append(pos)

        sc = (0.85 + (rng.random() ** 2.6) * 2.8) * (0.65 + 0.38 * (z / 200.0))
        obj = bpy.data.objects.new(f"ClusterGal_{len(placed):03d}", base_mesh.copy())
        obj.location = pos
        obj.scale = (sc, sc * rng.uniform(0.72, 1.0), 1.0)
        # Natural 3/4 inclinations only (no pure face-on decals, no razor edge-on toothpicks!)
        obj.rotation_euler = Euler((rng.uniform(0.55, 1.15), rng.uniform(-0.75, 0.75), rng.uniform(0.0, math.tau)), "XYZ")
        obj.data.materials.append(rng.choices(mats, weights=weights, k=1)[0])
        cluster_col.objects.link(obj)
        key_visibility(obj, 24, TOTAL_FRAMES)


# ---------------------------------------------------------------------------
# 4. ACT 3 & 4 — HERO MILKY WAY (Origin (0,0,0), radius 28)
# ---------------------------------------------------------------------------
MILKY_RADIUS = 28.0
ORION_R = 14.2
ORION_ANGLE = math.radians(38.0)
SUN_POS = Vector((math.cos(ORION_ANGLE) * ORION_R, 0.25, math.sin(ORION_ANGLE) * ORION_R))


def build_milky_way_volume():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.0, location=(0.0, 0.0, 0.0))
    mw = bpy.context.active_object
    mw.name = "MilkyWayVolume"
    mw.scale = (MILKY_RADIUS, 3.6, MILKY_RADIUS)

    mat = bpy.data.materials.new("MilkyWayVolumeMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    tc = add_node(nt, "ShaderNodeTexCoord", (-1800, 0))
    sep = add_node(nt, "ShaderNodeSeparateXYZ", (-1600, 100))
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])

    x2 = add_node(nt, "ShaderNodeMath", (-1400, 260)); x2.operation = "MULTIPLY"
    nt.links.new(sep.outputs["X"], x2.inputs[0]); nt.links.new(sep.outputs["X"], x2.inputs[1])
    z2 = add_node(nt, "ShaderNodeMath", (-1400, 120)); z2.operation = "MULTIPLY"
    nt.links.new(sep.outputs["Z"], z2.inputs[0]); nt.links.new(sep.outputs["Z"], z2.inputs[1])
    r2 = add_node(nt, "ShaderNodeMath", (-1220, 200)); r2.operation = "ADD"
    nt.links.new(x2.outputs["Value"], r2.inputs[0]); nt.links.new(z2.outputs["Value"], r2.inputs[1])
    r = add_node(nt, "ShaderNodeMath", (-1040, 200)); r.operation = "SQRT"
    nt.links.new(r2.outputs["Value"], r.inputs[0])

    theta = add_node(nt, "ShaderNodeMath", (-1400, -40)); theta.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Z"], theta.inputs[0]); nt.links.new(sep.outputs["X"], theta.inputs[1])

    abs_y = add_node(nt, "ShaderNodeMath", (-1400, -240)); abs_y.operation = "ABSOLUTE"
    nt.links.new(sep.outputs["Y"], abs_y.inputs[0])

    # Wide soft Gaussian Z falloff (reaches 0 well before sphere edge so edge-on Act 4 NEVER has a sharp cutoff!)
    disc_z = add_node(nt, "ShaderNodeMapRange", (-1040, -240))
    disc_z.interpolation_type = "SMOOTHSTEP"
    disc_z.inputs["From Min"].default_value = 0.0; disc_z.inputs["From Max"].default_value = 0.58
    disc_z.inputs["To Min"].default_value = 1.0; disc_z.inputs["To Max"].default_value = 0.0
    nt.links.new(abs_y.outputs["Value"], disc_z.inputs["Value"])
    disc_zp = add_node(nt, "ShaderNodeMath", (-840, -240)); disc_zp.operation = "POWER"; disc_zp.inputs[1].default_value = 2.8
    nt.links.new(disc_z.outputs["Result"], disc_zp.inputs[0])

    # Central barred bulge (warm 4600K amber-gold, never clipped solid white)
    y2_b = add_node(nt, "ShaderNodeMath", (-1220, 420)); y2_b.operation = "MULTIPLY"
    nt.links.new(sep.outputs["Y"], y2_b.inputs[0]); nt.links.new(sep.outputs["Y"], y2_b.inputs[1])
    bx2 = add_node(nt, "ShaderNodeMath", (-1220, 560)); bx2.operation = "MULTIPLY"; bx2.inputs[1].default_value = 0.55
    nt.links.new(x2.outputs["Value"], bx2.inputs[0])
    bz2 = add_node(nt, "ShaderNodeMath", (-1220, 680)); bz2.operation = "MULTIPLY"; bz2.inputs[1].default_value = 1.45
    nt.links.new(z2.outputs["Value"], bz2.inputs[0])
    by2 = add_node(nt, "ShaderNodeMath", (-1040, 420)); by2.operation = "MULTIPLY"; by2.inputs[1].default_value = 0.24
    nt.links.new(y2_b.outputs["Value"], by2.inputs[0])
    bs1 = add_node(nt, "ShaderNodeMath", (-1040, 600)); bs1.operation = "ADD"
    nt.links.new(bx2.outputs["Value"], bs1.inputs[0]); nt.links.new(bz2.outputs["Value"], bs1.inputs[1])
    bs2 = add_node(nt, "ShaderNodeMath", (-860, 520)); bs2.operation = "ADD"
    nt.links.new(bs1.outputs["Value"], bs2.inputs[0]); nt.links.new(by2.outputs["Value"], bs2.inputs[1])
    b_dist = add_node(nt, "ShaderNodeMath", (-680, 520)); b_dist.operation = "SQRT"
    nt.links.new(bs2.outputs["Value"], b_dist.inputs[0])

    bulge_env = add_node(nt, "ShaderNodeMapRange", (-480, 520))
    bulge_env.interpolation_type = "SMOOTHSTEP"
    bulge_env.inputs["From Min"].default_value = 0.0; bulge_env.inputs["From Max"].default_value = 0.36
    bulge_env.inputs["To Min"].default_value = 1.0; bulge_env.inputs["To Max"].default_value = 0.0
    nt.links.new(b_dist.outputs["Value"], bulge_env.inputs["Value"])
    bulge_pow = add_node(nt, "ShaderNodeMath", (-280, 520)); bulge_pow.operation = "POWER"; bulge_pow.inputs[1].default_value = 3.2
    nt.links.new(bulge_env.outputs["Result"], bulge_pow.inputs[0])

    n_warp = add_node(nt, "ShaderNodeTexNoise", (-1220, -440))
    n_warp.inputs["Scale"].default_value = 4.6; n_warp.inputs["Detail"].default_value = 5.0; n_warp.inputs["Roughness"].default_value = 0.68
    nt.links.new(tc.outputs["Object"], n_warp.inputs["Vector"])
    warp_s = add_node(nt, "ShaderNodeMapRange", (-1020, -440)); warp_s.inputs["To Min"].default_value = -1.15; warp_s.inputs["To Max"].default_value = 1.15
    nt.links.new(n_warp.outputs["Fac"], warp_s.inputs["Value"])

    r_plus = add_node(nt, "ShaderNodeMath", (-860, 120)); r_plus.operation = "ADD"; r_plus.inputs[1].default_value = 0.12
    nt.links.new(r.outputs["Value"], r_plus.inputs[0])
    ln_r = add_node(nt, "ShaderNodeMath", (-680, 120)); ln_r.operation = "LOGARITHM"; ln_r.inputs[1].default_value = 2.71828
    nt.links.new(r_plus.outputs["Value"], ln_r.inputs[0])
    wind = add_node(nt, "ShaderNodeMath", (-500, 120)); wind.operation = "MULTIPLY"; wind.inputs[1].default_value = 3.7
    nt.links.new(ln_r.outputs["Value"], wind.inputs[0])

    phi0 = add_node(nt, "ShaderNodeMath", (-340, 20)); phi0.operation = "SUBTRACT"
    nt.links.new(theta.outputs["Value"], phi0.inputs[0]); nt.links.new(wind.outputs["Value"], phi0.inputs[1])
    phi = add_node(nt, "ShaderNodeMath", (-180, 20)); phi.operation = "ADD"
    nt.links.new(phi0.outputs["Value"], phi.inputs[0]); nt.links.new(warp_s.outputs["Result"], phi.inputs[1])

    phi2 = add_node(nt, "ShaderNodeMath", (-20, 120)); phi2.operation = "MULTIPLY"; phi2.inputs[1].default_value = 2.0
    nt.links.new(phi.outputs["Value"], phi2.inputs[0])
    arm2 = add_node(nt, "ShaderNodeMath", (140, 120)); arm2.operation = "COSINE"
    nt.links.new(phi2.outputs["Value"], arm2.inputs[0])
    arm2_m = add_node(nt, "ShaderNodeMapRange", (300, 120))
    arm2_m.inputs["From Min"].default_value = -0.18; arm2_m.inputs["From Max"].default_value = 1.0
    arm2_m.inputs["To Min"].default_value = 0.0; arm2_m.inputs["To Max"].default_value = 1.0
    nt.links.new(arm2.outputs["Value"], arm2_m.inputs["Value"])

    phi4 = add_node(nt, "ShaderNodeMath", (-20, -60)); phi4.operation = "MULTIPLY"; phi4.inputs[1].default_value = 4.0
    nt.links.new(phi.outputs["Value"], phi4.inputs[0])
    arm4 = add_node(nt, "ShaderNodeMath", (140, -60)); arm4.operation = "COSINE"
    nt.links.new(phi4.outputs["Value"], arm4.inputs[0])
    arm4_m = add_node(nt, "ShaderNodeMapRange", (300, -60))
    arm4_m.inputs["From Min"].default_value = 0.20; arm4_m.inputs["From Max"].default_value = 1.0
    arm4_m.inputs["To Min"].default_value = 0.0; arm4_m.inputs["To Max"].default_value = 0.48
    nt.links.new(arm4.outputs["Value"], arm4_m.inputs["Value"])

    arms_raw = add_node(nt, "ShaderNodeMath", (480, 40)); arms_raw.operation = "MAXIMUM"
    nt.links.new(arm2_m.outputs["Result"], arms_raw.inputs[0]); nt.links.new(arm4_m.outputs["Result"], arms_raw.inputs[1])

    n_wisp = add_node(nt, "ShaderNodeTexNoise", (-20, -340))
    n_wisp.inputs["Scale"].default_value = 10.5; n_wisp.inputs["Detail"].default_value = 5.5
    n_wisp.inputs["Roughness"].default_value = 0.72; n_wisp.inputs["Distortion"].default_value = 0.45
    nt.links.new(tc.outputs["Object"], n_wisp.inputs["Vector"])

    wisp_r = add_node(nt, "ShaderNodeMapRange", (200, -340))
    wisp_r.inputs["From Min"].default_value = 0.34; wisp_r.inputs["From Max"].default_value = 0.78
    wisp_r.inputs["To Min"].default_value = 0.04; wisp_r.inputs["To Max"].default_value = 1.0
    nt.links.new(n_wisp.outputs["Fac"], wisp_r.inputs["Value"])

    rad_env = add_node(nt, "ShaderNodeMapRange", (-480, 320))
    rad_env.interpolation_type = "SMOOTHSTEP"
    rad_env.inputs["From Min"].default_value = 0.10; rad_env.inputs["From Max"].default_value = 0.96
    rad_env.inputs["To Min"].default_value = 1.0; rad_env.inputs["To Max"].default_value = 0.0
    nt.links.new(r.outputs["Value"], rad_env.inputs["Value"])

    a1 = add_node(nt, "ShaderNodeMath", (660, 0)); a1.operation = "MULTIPLY"
    nt.links.new(arms_raw.outputs["Value"], a1.inputs[0]); nt.links.new(wisp_r.outputs["Result"], a1.inputs[1])
    a2 = add_node(nt, "ShaderNodeMath", (820, 40)); a2.operation = "MULTIPLY"
    nt.links.new(a1.outputs["Value"], a2.inputs[0]); nt.links.new(rad_env.outputs["Result"], a2.inputs[1])
    arm_light = add_node(nt, "ShaderNodeMath", (980, 40)); arm_light.operation = "MULTIPLY"
    nt.links.new(a2.outputs["Value"], arm_light.inputs[0]); nt.links.new(disc_zp.outputs["Value"], arm_light.inputs[1])

    # Vibrant H-alpha ruby-magenta star-forming knots along spiral ridges
    n_hii = add_node(nt, "ShaderNodeTexVoronoi", (200, -560))
    n_hii.inputs["Scale"].default_value = 16.0
    nt.links.new(tc.outputs["Object"], n_hii.inputs["Vector"])
    hii_dot = add_node(nt, "ShaderNodeMapRange", (420, -560))
    hii_dot.inputs["From Min"].default_value = 0.0; hii_dot.inputs["From Max"].default_value = 0.28
    hii_dot.inputs["To Min"].default_value = 1.0; hii_dot.inputs["To Max"].default_value = 0.0
    nt.links.new(n_hii.outputs["Distance"], hii_dot.inputs["Value"])
    hii_mask = add_node(nt, "ShaderNodeMath", (980, -240)); hii_mask.operation = "MULTIPLY"
    nt.links.new(hii_dot.outputs["Result"], hii_mask.inputs[0]); nt.links.new(arm_light.outputs["Value"], hii_mask.inputs[1])

    # Strong dark absorbing dust lanes carving across the inner spiral arms & bar
    phi_dust = add_node(nt, "ShaderNodeMath", (-20, -560)); phi_dust.operation = "SUBTRACT"; phi_dust.inputs[1].default_value = 0.62
    nt.links.new(phi2.outputs["Value"], phi_dust.inputs[0])
    dust_wave = add_node(nt, "ShaderNodeMath", (140, -740)); dust_wave.operation = "COSINE"
    nt.links.new(phi_dust.outputs["Value"], dust_wave.inputs[0])
    dust_m = add_node(nt, "ShaderNodeMapRange", (340, -740))
    dust_m.inputs["From Min"].default_value = 0.16; dust_m.inputs["From Max"].default_value = 1.0
    dust_m.inputs["To Min"].default_value = 0.0; dust_m.inputs["To Max"].default_value = 1.0
    nt.links.new(dust_wave.outputs["Value"], dust_m.inputs["Value"])

    dust_z = add_node(nt, "ShaderNodeMapRange", (340, -940))
    dust_z.interpolation_type = "SMOOTHSTEP"
    dust_z.inputs["From Min"].default_value = 0.0; dust_z.inputs["From Max"].default_value = 0.16
    dust_z.inputs["To Min"].default_value = 1.0; dust_z.inputs["To Max"].default_value = 0.0
    nt.links.new(abs_y.outputs["Value"], dust_z.inputs["Value"])

    d1 = add_node(nt, "ShaderNodeMath", (560, -740)); d1.operation = "MULTIPLY"
    nt.links.new(dust_m.outputs["Result"], d1.inputs[0]); nt.links.new(wisp_r.outputs["Result"], d1.inputs[1])
    d2 = add_node(nt, "ShaderNodeMath", (740, -740)); d2.operation = "MULTIPLY"
    nt.links.new(d1.outputs["Value"], d2.inputs[0]); nt.links.new(dust_z.outputs["Result"], d2.inputs[1])
    d3 = add_node(nt, "ShaderNodeMath", (920, -740)); d3.operation = "MULTIPLY"
    nt.links.new(d2.outputs["Value"], d3.inputs[0]); nt.links.new(rad_env.outputs["Result"], d3.inputs[1])
    dust_density = add_node(nt, "ShaderNodeMath", (1100, -740)); dust_density.operation = "MULTIPLY"; dust_density.inputs[1].default_value = 3.2
    nt.links.new(d3.outputs["Value"], dust_density.inputs[0])

    # Color ramp: rich golden-amber core -> cream -> luminous sapphire outer arms
    arm_col = add_node(nt, "ShaderNodeValToRGB", (660, 340))
    ac = arm_col.color_ramp
    ac.elements[0].position = 0.0; ac.elements[0].color = (1.0, 0.74, 0.36, 1.0)
    ac1 = ac.elements.new(0.28); ac1.color = (0.98, 0.68, 0.42, 1.0)
    ac2 = ac.elements.new(0.54); ac2.color = (0.36, 0.66, 1.0, 1.0)
    ac.elements[-1].position = 0.90; ac.elements[-1].color = (0.16, 0.38, 0.94, 1.0)
    nt.links.new(r.outputs["Value"], arm_col.inputs["Fac"])

    col_with_hii = add_node(nt, "ShaderNodeMix", (1180, 260)); col_with_hii.data_type = "RGBA"
    col_with_hii.inputs["B"].default_value = (1.0, 0.14, 0.42, 1.0)
    hii_fac = add_node(nt, "ShaderNodeMath", (1020, 180)); hii_fac.operation = "MULTIPLY"; hii_fac.inputs[1].default_value = 2.4
    nt.links.new(hii_mask.outputs["Value"], hii_fac.inputs[0])
    nt.links.new(hii_fac.outputs["Value"], col_with_hii.inputs["Factor"])
    nt.links.new(arm_col.outputs["Color"], col_with_hii.inputs["A"])

    final_col = add_node(nt, "ShaderNodeMix", (1380, 260)); final_col.data_type = "RGBA"
    final_col.inputs["B"].default_value = (1.0, 0.76, 0.42, 1.0)
    nt.links.new(bulge_pow.outputs["Value"], final_col.inputs["Factor"])
    nt.links.new(col_with_hii.outputs["Result"], final_col.inputs["A"])

    e_arm = add_node(nt, "ShaderNodeMath", (1180, 40)); e_arm.operation = "MULTIPLY"; e_arm.inputs[1].default_value = 1.75
    nt.links.new(arm_light.outputs["Value"], e_arm.inputs[0])
    e_hii = add_node(nt, "ShaderNodeMath", (1180, -140)); e_hii.operation = "MULTIPLY"; e_hii.inputs[1].default_value = 13.5
    nt.links.new(hii_mask.outputs["Value"], e_hii.inputs[0])
    e_bulge = add_node(nt, "ShaderNodeMath", (1180, 460)); e_bulge.operation = "MULTIPLY"; e_bulge.inputs[1].default_value = 1.85
    nt.links.new(bulge_pow.outputs["Value"], e_bulge.inputs[0])

    es1 = add_node(nt, "ShaderNodeMath", (1360, 0)); es1.operation = "ADD"
    nt.links.new(e_arm.outputs["Value"], es1.inputs[0]); nt.links.new(e_hii.outputs["Value"], es1.inputs[1])
    etot0 = add_node(nt, "ShaderNodeMath", (1520, 80)); etot0.operation = "ADD"
    nt.links.new(es1.outputs["Value"], etot0.inputs[0]); nt.links.new(e_bulge.outputs["Value"], etot0.inputs[1])

    # Milky Way emerges smoothly AFTER f52 and fades cleanly to pure #000 OLED sky behind the blazing Sun!
    mw_gain = add_node(nt, "ShaderNodeValue", (1520, -120))
    for f, g in [(50, 0.0), (66, 1.0), (126, 1.0), (142, 0.08), (156, 0.004), (160, 0.002)]:
        mw_gain.outputs[0].default_value = g
        mw_gain.outputs[0].keyframe_insert("default_value", frame=f)

    etot = add_node(nt, "ShaderNodeMath", (1660, 80)); etot.operation = "MULTIPLY"
    nt.links.new(etot0.outputs["Value"], etot.inputs[0]); nt.links.new(mw_gain.outputs[0], etot.inputs[1])

    pv = add_node(nt, "ShaderNodeVolumePrincipled", (1840, 80))
    pv.inputs["Color"].default_value = (0.035, 0.014, 0.010, 1.0)
    nt.links.new(dust_density.outputs["Value"], pv.inputs["Density"])
    nt.links.new(final_col.outputs["Result"], pv.inputs["Emission Color"])
    nt.links.new(etot.outputs["Value"], pv.inputs["Emission Strength"])

    out = add_node(nt, "ShaderNodeOutputMaterial", (2120, 80))
    nt.links.new(pv.outputs["Volume"], out.inputs["Volume"])
    mw.data.materials.append(mat)
    key_visibility(mw, 50, 162)
    make_smooth_fcurves(mat.node_tree)
    return mw


def build_milky_way_stars():
    """42,000 ultra-fine round pinpoint stars (65% smaller than v4 -> zero confetti, zero giant bokeh!)."""
    rng = random.Random(777)
    coords, radii, colors = [], [], []

    for i in range(42000):
        u = rng.random()
        if u < 0.22:
            r = (rng.random() ** 1.8) * 7.5
            ang = rng.uniform(0.0, math.tau)
            x = math.cos(ang) * r * 1.35
            z = math.sin(ang) * r * 0.72
            y = rng.gauss(0.0, 0.80 / (1.0 + r * 0.25))
            base = (1.0, rng.uniform(0.74, 0.90), rng.uniform(0.46, 0.68))
            rad = 0.005 + (rng.random() ** 4.0) * 0.015
            bright = 0.8 + (rng.random() ** 2.8) * 5.0
        elif u < 0.92:
            arm = i % 4
            rn = 0.10 + (rng.random() ** 0.78) * 0.86
            r = rn * MILKY_RADIUS
            base_ang = 3.7 * math.log(rn + 0.12) + (arm * math.pi if arm < 2 else (arm - 2) * math.pi + math.pi * 0.5)
            spread = (0.38 if arm < 2 else 0.55) / (0.35 + rn)
            ang = base_ang + rng.gauss(0.0, spread * 0.42)
            x = math.cos(ang) * r + rng.gauss(0.0, 0.55)
            z = math.sin(ang) * r + rng.gauss(0.0, 0.55)
            y = rng.gauss(0.0, 0.36 / (1.0 + rn * 1.4))
            # Keep 4.5-unit clear bubble around SUN_POS & camera dive path so zero polka-dot bokeh circles!
            if (Vector((x, y, z)) - SUN_POS).length < 4.5:
                continue
            t = rng.random()
            if t < 0.14:
                base = (0.48, 0.78, 1.0)
                bright = 1.6 + (rng.random() ** 2.4) * 5.5
                rad = 0.004 + (rng.random() ** 3.8) * 0.011
            elif t < 0.20:
                base = (1.0, 0.24, 0.44)
                bright = 1.8 + rng.random() * 4.5
                rad = 0.0045 + rng.random() * 0.009
            else:
                warm = max(0.0, 1.0 - rn * 1.4)
                base = (0.72 + 0.28 * warm, 0.80 + 0.12 * warm, 1.0 - 0.38 * warm)
                bright = 0.50 + (rng.random() ** 3.0) * 4.0
                rad = 0.003 + (rng.random() ** 4.0) * 0.008
        else:
            x = SUN_POS.x + rng.gauss(0.0, 7.5)
            y = SUN_POS.y + rng.gauss(0.0, 2.6)
            z = SUN_POS.z + rng.gauss(0.0, 7.5)
            if (Vector((x, y, z)) - SUN_POS).length < 4.8:
                continue
            base = rng.choice([(0.65, 0.84, 1.0), (1.0, 0.96, 0.88), (1.0, 0.80, 0.55)])
            rad = 0.0012 + (rng.random() ** 4.4) * 0.0030
            bright = 0.65 + (rng.random() ** 2.6) * 4.5

        coords.append((x, y, z))
        radii.append(rad)
        colors.extend((base[0] * bright, base[1] * bright, base[2] * bright, 1.0))

    mat = bpy.data.materials.new("MilkyWayStarsMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    attr = add_node(nt, "ShaderNodeAttribute", (-360, 0)); attr.attribute_name = "Col"
    em = add_node(nt, "ShaderNodeEmission", (-120, 0))
    out = add_node(nt, "ShaderNodeOutputMaterial", (140, 0))
    nt.links.new(attr.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])

    # Milky Way stars emerge with the galaxy at f50 and fade cleanly out by f163 so inner Solar System space is pure #000 with crisp distant stars (zero close-up bokeh dots!)
    # #1215: without the Sun dive (see build_camera) nearby Milky Way stars showed as blobs around t=153..164: fade them by t=156.
    mw_fade = [(146, 0.45), (160, 0.12), (163, 0.0)] if os.environ.get("ATLAS_SUN_DIVE") == "1" else [(146, 0.45), (152, 0.12), (156, 0.0)]
    for f, st in [(50, 0.0), (66, 1.4), (126, 1.4)] + mw_fade:
        em.inputs["Strength"].default_value = st
        em.inputs["Strength"].keyframe_insert("default_value", frame=f)
    make_smooth_fcurves(mat.node_tree)

    obj = make_star_pointcloud("MilkyWayStars", coords, radii, colors, mat)
    key_visibility(obj, 50, 163 if os.environ.get("ATLAS_SUN_DIVE") == "1" else 157)
    return obj


def build_hero_sun():
    """Real NASA SDO 304A photographic Sun (sun.jpg) with high-contrast fiery grading & chromospheric limb glow (ZERO Voronoi dot noise!)."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=0.42, location=SUN_POS)
    sun = bpy.context.active_object
    sun.name = "HeroSun"
    sun.rotation_euler = Euler((math.radians(-90.0), 0.0, math.radians(35.0)), "XYZ")
    for p in sun.data.polygons:
        p.use_smooth = True

    mat = bpy.data.materials.new("HeroSunMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    tc = add_node(nt, "ShaderNodeTexCoord", (-1100, 0))

    # Load real smooth photographic NASA SDO Sun texture (zero procedural polka-dot artifacts under WebP!)
    tex_sun = load_tex(nt, "sun.jpg", "sRGB", (-860, 120))
    nt.links.new(tc.outputs["UV"], tex_sun.inputs["Vector"])

    # Convert to luminance to drive crisp high-contrast NASA SDO 304A crimson -> lava-orange -> white-gold grading
    bw = add_node(nt, "ShaderNodeRGBToBW", (-580, 120))
    nt.links.new(tex_sun.outputs["Color"], bw.inputs["Color"])

    # Boost contrast cleanly while keeping smooth organic plasma flow
    con = add_node(nt, "ShaderNodeMapRange", (-380, 120))
    con.inputs["From Min"].default_value = 0.14; con.inputs["From Max"].default_value = 0.88
    con.inputs["To Min"].default_value = 0.0; con.inputs["To Max"].default_value = 1.0
    nt.links.new(bw.outputs["Val"], con.inputs["Value"])

    # Subtle NASA SDO chromospheric limb glow right at the curving edge
    lw = add_node(nt, "ShaderNodeLayerWeight", (-580, -180)); lw.inputs["Blend"].default_value = 0.34
    limb_p = add_node(nt, "ShaderNodeMath", (-380, -180)); limb_p.operation = "POWER"; limb_p.inputs[1].default_value = 2.8
    nt.links.new(lw.outputs["Facing"], limb_p.inputs[0])
    limb_s = add_node(nt, "ShaderNodeMath", (-200, -180)); limb_s.operation = "MULTIPLY"; limb_s.inputs[1].default_value = 0.30
    nt.links.new(limb_p.outputs["Value"], limb_s.inputs[0])

    t_fac = add_node(nt, "ShaderNodeMath", (-20, 40)); t_fac.operation = "ADD"; t_fac.use_clamp = True
    nt.links.new(con.outputs["Result"], t_fac.inputs[0]); nt.links.new(limb_s.outputs["Value"], t_fac.inputs[1])

    # Smooth NASA SDO 304A fiery palette: deep crimson -> rich molten red-orange -> glowing amber -> white-gold active regions
    col_r = add_node(nt, "ShaderNodeValToRGB", (140, 180))
    cr = col_r.color_ramp
    cr.elements[0].position = 0.00; cr.elements[0].color = (0.07, 0.005, 0.001, 1.0)
    c1 = cr.elements.new(0.26); c1.color = (0.46, 0.038, 0.002, 1.0)
    c2 = cr.elements.new(0.56); c2.color = (0.96, 0.24, 0.012, 1.0)
    c3 = cr.elements.new(0.82); c3.color = (1.0, 0.62, 0.09, 1.0)
    cr.elements[-1].position = 0.96; cr.elements[-1].color = (1.0, 0.95, 0.70, 1.0)
    nt.links.new(t_fac.outputs["Value"], col_r.inputs["Fac"])

    em_p = add_node(nt, "ShaderNodeMath", (140, -100)); em_p.operation = "POWER"; em_p.inputs[1].default_value = 1.9
    nt.links.new(t_fac.outputs["Value"], em_p.inputs[0])
    em_str = add_node(nt, "ShaderNodeMapRange", (300, -100))
    em_str.inputs["From Min"].default_value = 0.0; em_str.inputs["From Max"].default_value = 1.0
    em_str.inputs["To Min"].default_value = 0.32; em_str.inputs["To Max"].default_value = 4.6
    nt.links.new(em_p.outputs["Value"], em_str.inputs["Value"])

    em = add_node(nt, "ShaderNodeEmission", (480, 60))
    nt.links.new(col_r.outputs["Color"], em.inputs["Color"])
    nt.links.new(em_str.outputs["Result"], em.inputs["Strength"])
    out = add_node(nt, "ShaderNodeOutputMaterial", (680, 60))
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    sun.data.materials.append(mat)
    key_visibility(sun, 126, TOTAL_FRAMES)
    for f, sc in [(126, 0.08), (144, 0.85), (160, 1.0)]:
        sun.scale = (sc, sc, sc); sun.keyframe_insert("scale", frame=f)
    make_smooth_fcurves(sun)

    # Blazing Volumetric Solar Corona (dissolves the hard sphere boundary into searing optical bloom!)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=2.1, location=SUN_POS)
    cor = bpy.context.active_object
    cor.name = "HeroSunCorona"
    mat_c = bpy.data.materials.new("HeroSunCoronaMat")
    mat_c.use_nodes = True
    nt = mat_c.node_tree
    nt.nodes.clear()
    tc = add_node(nt, "ShaderNodeTexCoord", (-900, 0))
    vl = add_node(nt, "ShaderNodeVectorMath", (-680, 120)); vl.operation = "LENGTH"
    nt.links.new(tc.outputs["Object"], vl.inputs[0])
    vn = add_node(nt, "ShaderNodeVectorMath", (-680, -120)); vn.operation = "NORMALIZE"
    nt.links.new(tc.outputs["Object"], vn.inputs[0])
    plume = add_node(nt, "ShaderNodeTexNoise", (-460, -120))
    plume.inputs["Scale"].default_value = 4.5; plume.inputs["Detail"].default_value = 4.0
    nt.links.new(vn.outputs["Vector"], plume.inputs["Vector"])
    pl_m = add_node(nt, "ShaderNodeMapRange", (-240, -120))
    pl_m.inputs["From Min"].default_value = 0.25; pl_m.inputs["From Max"].default_value = 0.85
    pl_m.inputs["To Min"].default_value = 0.55; pl_m.inputs["To Max"].default_value = 1.45
    nt.links.new(plume.outputs["Fac"], pl_m.inputs["Value"])

    mr = add_node(nt, "ShaderNodeMapRange", (-460, 120)); mr.interpolation_type = "SMOOTHSTEP"
    mr.inputs["From Min"].default_value = 0.18; mr.inputs["From Max"].default_value = 0.96
    mr.inputs["To Min"].default_value = 1.0; mr.inputs["To Max"].default_value = 0.0
    nt.links.new(vl.outputs["Value"], mr.inputs["Value"])
    pw = add_node(nt, "ShaderNodeMath", (-240, 120)); pw.operation = "POWER"; pw.inputs[1].default_value = 4.2
    nt.links.new(mr.outputs["Result"], pw.inputs[0])
    comb = add_node(nt, "ShaderNodeMath", (-40, 40)); comb.operation = "MULTIPLY"
    nt.links.new(pw.outputs["Value"], comb.inputs[0]); nt.links.new(pl_m.outputs["Result"], comb.inputs[1])
    st = add_node(nt, "ShaderNodeMath", (140, 40)); st.operation = "MULTIPLY"; st.inputs[1].default_value = 5.2
    nt.links.new(comb.outputs["Value"], st.inputs[0])
    em_c = add_node(nt, "ShaderNodeEmission", (340, 40))
    em_c.inputs["Color"].default_value = (1.0, 0.48, 0.08, 1.0)
    nt.links.new(st.outputs["Value"], em_c.inputs["Strength"])
    out_c = add_node(nt, "ShaderNodeOutputMaterial", (560, 40))
    nt.links.new(em_c.outputs["Emission"], out_c.inputs["Volume"])
    cor.data.materials.append(mat_c)
    # Fade out the wide interstellar bloom sphere once we arrive at the crisp photosphere (f161) so there is zero thick orange wall!
    key_visibility(cor, 130, 160)
    for f, sc in [(130, 1.0), (156, 0.55), (160, 0.28)]:
        cor.scale = (sc, sc, sc); cor.keyframe_insert("scale", frame=f)
    make_smooth_fcurves(cor)
    return sun, cor


# ---------------------------------------------------------------------------
# 4b. ACT 5 — TRUE 109:1 SCALE: SUN RIGHT-LIMB FLARES -> MERCURY -> VENUS -> EARTH
#     Sun radius = 0.42, Earth radius = 0.42 / 109 = 0.003853 (true real-world ratio!).
#     As you scroll past the Sun's far-right limb, the colossal Sun sweeps LEFT while
#     delicate solar flares lick into pure #000 space and tiny true-scale Mercury, Venus,
#     and Earth appear beside it before zooming smoothly into pixel-matched Earth!
# ---------------------------------------------------------------------------
SUN_R = 0.42
EARTH_R   = SUN_R / 109.1       # 0.00385 — TRUE 1:109 Sun-to-Earth diameter ratio!
MERCURY_R = SUN_R / 285.0       # 0.00147
VENUS_R   = SUN_R / 115.0       # 0.00365
MARS_R    = SUN_R / 205.0       # 0.00205
JUPITER_R = SUN_R / 9.95        # 0.04221
SATURN_R  = SUN_R / 11.9        # 0.03529
URANUS_R  = SUN_R / 27.4        # 0.01533
NEPTUNE_R = SUN_R / 28.2        # 0.01489

# All 8 planets lined up at TRUE 109:1 scale beside the colossal Sun's right (+X) limb!
MERCURY_POS = SUN_POS + Vector((0.48, 0.0, 0.0))
VENUS_POS   = SUN_POS + Vector((0.54, 0.0, 0.0))
EARTH_POS   = SUN_POS + Vector((0.61, 0.0, 0.0))
MARS_POS    = SUN_POS + Vector((0.67, 0.0, 0.0))
JUPITER_POS = SUN_POS + Vector((0.78, 0.0, 0.0))
SATURN_POS  = SUN_POS + Vector((0.93, 0.0, 0.0))
URANUS_POS  = SUN_POS + Vector((1.06, 0.0, 0.0))
NEPTUNE_POS = SUN_POS + Vector((1.15, 0.0, 0.0))


def load_tex(nt, filename, colorspace="sRGB", loc=(-900, 0)):
    img_path = os.path.join(ASSETS_DIR, filename)
    img = bpy.data.images.load(img_path, check_existing=True)
    try:
        img.colorspace_settings.name = colorspace
    except Exception:
        pass
    node = add_node(nt, "ShaderNodeTexImage", loc)
    node.image = img
    return node


def build_solar_flares():
    """Real 3D arching magnetic solar prominence loops & wispy plasma filaments erupting off the Sun's right (+X) limb
    into 100% pure OLED #000 black space (ZERO muddy bounding sphere or haze shell!)."""
    mat = bpy.data.materials.new("SolarProminenceMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    tc = add_node(nt, "ShaderNodeTexCoord", (-1100, 0))
    lw = add_node(nt, "ShaderNodeLayerWeight", (-900, 220)); lw.inputs["Blend"].default_value = 0.42
    # Soft feathery edge falloff so plasma arches look gaseous, never like solid wires
    edge_soft = add_node(nt, "ShaderNodeMath", (-680, 220)); edge_soft.operation = "SUBTRACT"; edge_soft.inputs[0].default_value = 1.0
    nt.links.new(lw.outputs["Facing"], edge_soft.inputs[1])
    edge_pow = add_node(nt, "ShaderNodeMath", (-500, 220)); edge_pow.operation = "POWER"; edge_pow.inputs[1].default_value = 3.0
    nt.links.new(edge_soft.outputs["Value"], edge_pow.inputs[0])

    # Delicate gossamer filament erosion along each prominence loop (wispy plasma, zero solid tubes!)
    n1 = add_node(nt, "ShaderNodeTexNoise", (-900, -80))
    n1.inputs["Scale"].default_value = 55.0; n1.inputs["Detail"].default_value = 10.0
    n1.inputs["Roughness"].default_value = 0.78; n1.inputs["Distortion"].default_value = 3.2
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"])
    wisp = add_node(nt, "ShaderNodeMapRange", (-660, -80)); wisp.interpolation_type = "SMOOTHSTEP"
    wisp.inputs["From Min"].default_value = 0.44; wisp.inputs["From Max"].default_value = 0.84
    wisp.inputs["To Min"].default_value = 0.0; wisp.inputs["To Max"].default_value = 1.0
    nt.links.new(n1.outputs["Fac"], wisp.inputs["Value"])

    alpha = add_node(nt, "ShaderNodeMath", (-320, 60)); alpha.operation = "MULTIPLY"
    nt.links.new(edge_pow.outputs["Value"], alpha.inputs[0]); nt.links.new(wisp.outputs["Result"], alpha.inputs[1])

    # Fiery NASA SDO prominence color: deep crimson-orange wisps -> warm amber-gold filaments
    col_r = add_node(nt, "ShaderNodeValToRGB", (-320, 280))
    col_r.color_ramp.elements[0].position = 0.08; col_r.color_ramp.elements[0].color = (0.75, 0.12, 0.01, 1.0)
    c1 = col_r.color_ramp.elements.new(0.55); c1.color = (1.0, 0.40, 0.05, 1.0)
    col_r.color_ramp.elements[-1].position = 0.92; col_r.color_ramp.elements[-1].color = (1.0, 0.78, 0.32, 1.0)
    nt.links.new(alpha.outputs["Value"], col_r.inputs["Fac"])

    st = add_node(nt, "ShaderNodeMath", (-100, 60)); st.operation = "MULTIPLY"; st.inputs[1].default_value = 2.4
    nt.links.new(alpha.outputs["Value"], st.inputs[0])

    em = add_node(nt, "ShaderNodeEmission", (100, 140))
    nt.links.new(col_r.outputs["Color"], em.inputs["Color"])
    nt.links.new(st.outputs["Value"], em.inputs["Strength"])
    tr = add_node(nt, "ShaderNodeBsdfTransparent", (100, -80))
    add_s = add_node(nt, "ShaderNodeAddShader", (320, 40))
    nt.links.new(tr.outputs["BSDF"], add_s.inputs[0]); nt.links.new(em.outputs["Emission"], add_s.inputs[1])
    out = add_node(nt, "ShaderNodeOutputMaterial", (540, 40))
    nt.links.new(add_s.outputs["Shader"], out.inputs["Surface"])

    # Sculpt braided hair-thin magnetic prominence filaments tucked cleanly behind the Sun's right (+X) limb!
    # (lat_deg, span_deg, arch_height, thickness, z_tilt_deg)
    loops = [
        (  5.5, 10.5, 0.044, 0.0028,  10.0),
        ( -9.0,  8.0, 0.032, 0.0024, -14.0),
        ( 16.5,  7.0, 0.028, 0.0022,  18.0),
        (-19.0,  6.5, 0.024, 0.0020, -10.0),
        ( 26.0,  5.5, 0.022, 0.0018, -16.0),
        (-28.0,  5.0, 0.018, 0.0018,  14.0),
    ]
    rng_f = random.Random(509)
    for idx, (lat_d, span_d, height, thick, tilt_d) in enumerate(loops):
        for strand in range(3):
            cd = bpy.data.curves.new(f"SolarProm_{idx}_{strand}", type="CURVE")
            cd.dimensions = "3D"
            cd.bevel_depth = thick * (1.0 - 0.22 * strand)
            cd.bevel_resolution = 4
            cd.resolution_u = 20
            sp = cd.splines.new("POLY")
            n_pts = 26
            sp.points.add(n_pts - 1)
            a0 = math.radians(lat_d - span_d * 0.5 + (strand - 1) * 0.55)
            a1 = math.radians(lat_d + span_d * 0.5 + (strand - 1) * 0.55)
            h_s = height * (0.84 + 0.16 * strand)
            tilt = math.radians(tilt_d + (strand - 1) * 6.0)
            for k in range(n_pts):
                u = k / (n_pts - 1)
                ang = a0 + (a1 - a0) * u
                h = h_s * (math.sin(u * math.pi) ** 0.78)
                # Tucked behind the limb (z = -0.014) so roots emerge cleanly from behind the curved horizon!
                r = (SUN_R - 0.010) + h
                jitter = (rng_f.random() - 0.5) * 0.005 * math.sin(u * math.pi)
                px = math.cos(ang) * r
                py = math.sin(ang) * r + jitter
                pz = -0.014 + math.sin(u * math.pi) * math.sin(tilt) * h_s * 0.65
                sp.points[k].co = (SUN_POS.x + px, SUN_POS.y + py, SUN_POS.z + pz, 1.0)
                sp.points[k].radius = 0.28 + 0.85 * math.sin(u * math.pi)
            obj = bpy.data.objects.new(f"SolarProm_{idx}_{strand}", cd)
            scene.collection.objects.link(obj)
            obj.data.materials.append(mat)
            key_visibility(obj, 152, 185)


def make_planet_mesh(name, tex_file, radius, location, roughness=0.82):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=radius, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = Euler((math.radians(-90.0), 0.0, 0.0), "XYZ")
    for p in obj.data.polygons:
        p.use_smooth = True
    mat = bpy.data.materials.new(name + "Mat")
    mat.use_nodes = True
    nt = mat.node_tree; nt.nodes.clear()
    tx = load_tex(nt, tex_file, "sRGB", (-500, 0))
    bs = add_node(nt, "ShaderNodeBsdfPrincipled", (-180, 0)); bs.inputs["Roughness"].default_value = roughness
    nt.links.new(tx.outputs["Color"], bs.inputs["Base Color"])
    om = add_node(nt, "ShaderNodeOutputMaterial", (120, 0)); nt.links.new(bs.outputs["BSDF"], om.inputs["Surface"])
    obj.data.materials.append(mat)
    key_visibility(obj, 155, TOTAL_FRAMES)
    return obj


def animate_planet_inward(obj, final_pos, real_au, z_offset=0.0):
    """At t=167 (wide Sun + Planets shot), planets sit stretched far out across the right side of the frame
    in real-feel spacing (all visible as tiny dots alongside the whole Sun!), then as you scroll (t=167..185)
    we zoom in to the giant Sun slice and pull all 8 planets smoothly inward into the true-size lineup!"""
    # At t=167, wide camera spans x = SUN_POS.x - 0.55 .. SUN_POS.x + 3.45 (width = 4.0)
    # Sun sits on left (-0.42..+0.42), planets stretch out across +0.72 .. +3.25!
    stretch_map = {
        0.39: 0.72,  # Mercury
        0.72: 0.92,  # Venus
        1.00: 1.12,  # Earth
        1.52: 1.38,  # Mars
        5.20: 1.92,  # Jupiter
        9.54: 2.38,  # Saturn
        19.2: 2.84,  # Uranus
        30.1: 3.22,  # Neptune
    }
    far_x = SUN_POS.x + stretch_map.get(real_au, 0.72 + real_au * 0.08)
    far_pos = Vector((far_x, final_pos.y, final_pos.z + z_offset))
    obj.location = far_pos
    obj.keyframe_insert("location", frame=155)
    obj.keyframe_insert("location", frame=167)
    mid_pos = far_pos.lerp(final_pos, 0.58)
    obj.location = mid_pos
    obj.keyframe_insert("location", frame=176)
    obj.location = final_pos
    obj.keyframe_insert("location", frame=185)
    obj.keyframe_insert("location", frame=TOTAL_FRAMES)
    make_smooth_fcurves(obj)


def build_earth_and_planets():
    build_solar_flares()

    # All 8 Solar System planets at TRUE 109:1 proportion — animated sliding INWARD from real astronomical spacing!
    p_merc = make_planet_mesh("HeroMercury", "mercury.jpg", MERCURY_R, MERCURY_POS, roughness=0.92)
    p_ven  = make_planet_mesh("HeroVenus",   "venus.jpg",   VENUS_R,   VENUS_POS,   roughness=0.68)
    p_mars = make_planet_mesh("HeroMars",    "mars.jpg",    MARS_R,    MARS_POS,    roughness=0.88)
    p_jup  = make_planet_mesh("HeroJupiter", "jupiter.jpg", JUPITER_R, JUPITER_POS, roughness=0.72)
    p_sat  = make_planet_mesh("HeroSaturn",  "saturn.jpg",  SATURN_R,  SATURN_POS,  roughness=0.74)
    p_ura  = make_planet_mesh("HeroUranus",  "uranus.jpg",  URANUS_R,  URANUS_POS,  roughness=0.70)
    p_nep  = make_planet_mesh("HeroNeptune", "neptune.jpg", NEPTUNE_R, NEPTUNE_POS, roughness=0.70)

    animate_planet_inward(p_merc, MERCURY_POS, 0.39)
    animate_planet_inward(p_ven,  VENUS_POS,   0.72)
    animate_planet_inward(p_mars, MARS_POS,    1.52)
    animate_planet_inward(p_jup,  JUPITER_POS, 5.20)
    animate_planet_inward(p_sat,  SATURN_POS,  9.54)
    animate_planet_inward(p_ura,  URANUS_POS,  19.2)
    animate_planet_inward(p_nep,  NEPTUNE_POS, 30.1)

    # Translucent Saturn Ring (parented to HeroSaturn so it slides inward smoothly with Saturn!)
    bpy.ops.mesh.primitive_circle_add(vertices=96, radius=1.0, fill_type="NGON", location=(0.0, 0.0, 0.0))
    sring = bpy.context.active_object
    sring.name = "HeroSaturnRing"
    sring.parent = p_sat
    sring.scale = (SATURN_R * 2.32, SATURN_R * 2.32, 1.0)
    sring.rotation_euler = Euler((math.radians(158.0), math.radians(-14.0), 0.0), "XYZ")
    mat_sr = bpy.data.materials.new("HeroSaturnRingMat")
    mat_sr.use_nodes = True
    nt = mat_sr.node_tree; nt.nodes.clear()
    tc_r = add_node(nt, "ShaderNodeTexCoord", (-900, 0))
    vl_r = add_node(nt, "ShaderNodeVectorMath", (-680, 0)); vl_r.operation = "LENGTH"
    nt.links.new(tc_r.outputs["Object"], vl_r.inputs[0])
    # Ring spans r = 1.25*SATURN_R .. 2.30*SATURN_R -> 0.54 .. 0.99 in normalized circle radius
    r_m = add_node(nt, "ShaderNodeValToRGB", (-440, 0))
    rc = r_m.color_ramp
    rc.elements[0].position = 0.52; rc.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    e1 = rc.elements.new(0.56); e1.color = (0.72, 0.72, 0.72, 1.0)
    e2 = rc.elements.new(0.76); e2.color = (0.18, 0.18, 0.18, 1.0)   # Cassini division!
    e3 = rc.elements.new(0.80); e3.color = (0.65, 0.65, 0.65, 1.0)
    rc.elements[-1].position = 0.98; rc.elements[-1].color = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(vl_r.outputs["Value"], r_m.inputs["Fac"])
    bs_r = add_node(nt, "ShaderNodeBsdfPrincipled", (-180, 120))
    bs_r.inputs["Base Color"].default_value = (0.86, 0.78, 0.62, 1.0)
    bs_r.inputs["Roughness"].default_value = 0.75
    tr_r = add_node(nt, "ShaderNodeBsdfTransparent", (-180, -80))
    mx_r = add_node(nt, "ShaderNodeMixShader", (120, 40))
    nt.links.new(r_m.outputs["Color"], mx_r.inputs["Fac"])
    nt.links.new(tr_r.outputs["BSDF"], mx_r.inputs[1]); nt.links.new(bs_r.outputs["BSDF"], mx_r.inputs[2])
    om_r = add_node(nt, "ShaderNodeOutputMaterial", (340, 40))
    nt.links.new(mx_r.outputs["Shader"], om_r.inputs["Surface"])
    sring.data.materials.append(mat_sr)
    key_visibility(sring, 155, 200)

    # Match earth.js sun direction (0.9, 0.35, 0.75) relative to camera looking down -Z at EARTH_POS
    sun_dir = Vector((0.9, 0.35, 0.75)).normalized()

    # Directional Sun light for Act 5 Mercury, Venus, Earth & Moon
    ld = bpy.data.lights.new("EarthSunLight", type="SUN")
    ld.energy = 3.8
    ld.color = (1.0, 0.96, 0.90)
    lobj = bpy.data.objects.new("EarthSunLight", ld)
    scene.collection.objects.link(lobj)
    lobj.rotation_euler = (-sun_dir).to_track_quat("-Z", "Y").to_euler()
    key_visibility(lobj, 155, TOTAL_FRAMES)

    # Two-level rig matching Three.js globe.rotation.set(pitch=0.5, yaw=yawFor(-6), 0):
    # Outer pitch tilts North (+Y) toward camera (+Z) by +28.6 deg; inner yaw spins around Earth's polar axis;
    # UV spheres have poles on +Z/-Z, so rotating mesh X by -90 deg puts North Pole at +Y!
    eg_pitch = bpy.data.objects.new("EarthPitch", None)
    eg_pitch.location = EARTH_POS
    eg_pitch.rotation_euler = Euler((0.5, 0.0, 0.0), "XYZ")   # exact earth.js pitch = 0.5 rad
    scene.collection.objects.link(eg_pitch)
    animate_planet_inward(eg_pitch, EARTH_POS, 1.00)

    eg = bpy.data.objects.new("EarthGroup", None)
    eg.parent = eg_pitch
    # Blender UV sphere has lon=0 at -Y (which after X=-90 becomes +Z? or -X? -> -84 deg puts lon=-6 dead front!)
    eg.rotation_euler = Euler((0.0, math.radians(-84.0), 0.0), "XYZ")
    scene.collection.objects.link(eg)

    # 1. Earth surface (day + night lights blended along terminator)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=EARTH_R, location=(0, 0, 0))
    earth = bpy.context.active_object
    earth.name = "HeroEarth"
    earth.parent = eg
    earth.rotation_euler = Euler((math.radians(-90.0), 0.0, 0.0), "XYZ")
    for poly in earth.data.polygons:
        poly.use_smooth = True

    mat_e = bpy.data.materials.new("HeroEarthMat")
    mat_e.use_nodes = True
    nt = mat_e.node_tree
    nt.nodes.clear()

    tex_day = load_tex(nt, "earth_day.jpg", "sRGB", (-950, 260))
    tex_night = load_tex(nt, "earth_night.jpg", "sRGB", (-950, -60))

    # Terminator blend using world-space Normal dot sun_dir
    geom = add_node(nt, "ShaderNodeNewGeometry", (-950, -340))
    v_sun = add_node(nt, "ShaderNodeCombineXYZ", (-950, -520))
    v_sun.inputs["X"].default_value = sun_dir.x
    v_sun.inputs["Y"].default_value = sun_dir.y
    v_sun.inputs["Z"].default_value = sun_dir.z
    vdot = add_node(nt, "ShaderNodeVectorMath", (-700, -380)); vdot.operation = "DOT_PRODUCT"
    nt.links.new(geom.outputs["Normal"], vdot.inputs[0]); nt.links.new(v_sun.outputs["Vector"], vdot.inputs[1])

    # Day factor k = smoothstep(-0.12, 0.28, l)
    day_k = add_node(nt, "ShaderNodeMapRange", (-480, -380)); day_k.interpolation_type = "SMOOTHSTEP"
    day_k.inputs["From Min"].default_value = -0.12; day_k.inputs["From Max"].default_value = 0.28
    day_k.inputs["To Min"].default_value = 0.0; day_k.inputs["To Max"].default_value = 1.0
    nt.links.new(vdot.outputs["Value"], day_k.inputs["Value"])

    # Night mask = 1 - day_k
    night_k = add_node(nt, "ShaderNodeMath", (-260, -380)); night_k.operation = "SUBTRACT"; night_k.inputs[0].default_value = 1.0
    nt.links.new(day_k.outputs["Result"], night_k.inputs[1])

    # Day shading: Principled BSDF (subtle ocean sheen, crisp NASA Blue Marble)
    bsdf = add_node(nt, "ShaderNodeBsdfPrincipled", (-220, 220))
    bsdf.inputs["Roughness"].default_value = 0.62
    bsdf.inputs["Specular IOR Level"].default_value = 0.35
    nt.links.new(tex_day.outputs["Color"], bsdf.inputs["Base Color"])

    # Night lights emission on dark side
    em_n = add_node(nt, "ShaderNodeEmission", (-220, -100))
    nt.links.new(tex_night.outputs["Color"], em_n.inputs["Color"])
    n_str = add_node(nt, "ShaderNodeMath", (-40, -320)); n_str.operation = "MULTIPLY"; n_str.inputs[1].default_value = 1.6
    nt.links.new(night_k.outputs["Value"], n_str.inputs[0])
    nt.links.new(n_str.outputs["Value"], em_n.inputs["Strength"])

    add_s = add_node(nt, "ShaderNodeAddShader", (160, 80))
    nt.links.new(bsdf.outputs["BSDF"], add_s.inputs[0]); nt.links.new(em_n.outputs["Emission"], add_s.inputs[1])
    out_e = add_node(nt, "ShaderNodeOutputMaterial", (400, 80))
    nt.links.new(add_s.outputs["Shader"], out_e.inputs["Surface"])
    earth.data.materials.append(mat_e)
    key_visibility(earth, 152, TOTAL_FRAMES)

    # 2. Cloud layer (r = 1.008 * EARTH_R, alpha from earth_clouds.jpg)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=EARTH_R * 1.009, location=(0, 0, 0))
    clouds = bpy.context.active_object
    clouds.name = "HeroEarthClouds"
    clouds.parent = eg
    clouds.rotation_euler = Euler((math.radians(-90.0), 0.0, 0.0), "XYZ")
    for poly in clouds.data.polygons:
        poly.use_smooth = True

    mat_c = bpy.data.materials.new("HeroEarthCloudsMat")
    mat_c.use_nodes = True
    nt = mat_c.node_tree
    nt.nodes.clear()
    tex_cl = load_tex(nt, "earth_clouds.jpg", "Non-Color", (-760, 100))
    cl_a = add_node(nt, "ShaderNodeMapRange", (-460, 100)); cl_a.interpolation_type = "SMOOTHSTEP"
    cl_a.inputs["From Min"].default_value = 0.16; cl_a.inputs["From Max"].default_value = 0.90
    cl_a.inputs["To Min"].default_value = 0.0; cl_a.inputs["To Max"].default_value = 0.86
    nt.links.new(tex_cl.outputs["Color"], cl_a.inputs["Value"])
    bsdf_c = add_node(nt, "ShaderNodeBsdfPrincipled", (-180, 180))
    bsdf_c.inputs["Base Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    bsdf_c.inputs["Roughness"].default_value = 0.92
    tr_c = add_node(nt, "ShaderNodeBsdfTransparent", (-180, -80))
    mix_c = add_node(nt, "ShaderNodeMixShader", (120, 60))
    nt.links.new(cl_a.outputs["Result"], mix_c.inputs["Fac"])
    nt.links.new(tr_c.outputs["BSDF"], mix_c.inputs[1]); nt.links.new(bsdf_c.outputs["BSDF"], mix_c.inputs[2])
    out_c = add_node(nt, "ShaderNodeOutputMaterial", (340, 60))
    nt.links.new(mix_c.outputs["Shader"], out_c.inputs["Surface"])
    clouds.data.materials.append(mat_c)
    key_visibility(clouds, 152, TOTAL_FRAMES)

    # 3. Rayleigh Fresnel Blue Atmosphere Rim (r = 1.045 * EARTH_R, additive glowing edge!)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=EARTH_R * 1.045, location=(0, 0, 0))
    atmo = bpy.context.active_object
    atmo.name = "HeroEarthAtmo"
    atmo.parent = eg
    for poly in atmo.data.polygons:
        poly.use_smooth = True

    mat_a = bpy.data.materials.new("HeroEarthAtmoMat")
    mat_a.use_nodes = True
    nt = mat_a.node_tree
    nt.nodes.clear()
    lw = add_node(nt, "ShaderNodeLayerWeight", (-600, 100)); lw.inputs["Blend"].default_value = 0.35
    pw = add_node(nt, "ShaderNodeMath", (-360, 100)); pw.operation = "POWER"; pw.inputs[1].default_value = 3.6
    nt.links.new(lw.outputs["Facing"], pw.inputs[0])
    st = add_node(nt, "ShaderNodeMath", (-160, 100)); st.operation = "MULTIPLY"; st.inputs[1].default_value = 1.6
    nt.links.new(pw.outputs["Value"], st.inputs[0])
    em_a = add_node(nt, "ShaderNodeEmission", (40, 120))
    em_a.inputs["Color"].default_value = (0.24, 0.56, 1.0, 1.0)
    nt.links.new(st.outputs["Value"], em_a.inputs["Strength"])
    tr_a = add_node(nt, "ShaderNodeBsdfTransparent", (40, -80))
    add_a = add_node(nt, "ShaderNodeAddShader", (260, 20))
    nt.links.new(tr_a.outputs["BSDF"], add_a.inputs[0]); nt.links.new(em_a.outputs["Emission"], add_a.inputs[1])
    out_a = add_node(nt, "ShaderNodeOutputMaterial", (480, 20))
    nt.links.new(add_a.outputs["Shader"], out_a.inputs["Surface"])
    atmo.data.materials.append(mat_a)
    key_visibility(atmo, 152, TOTAL_FRAMES)

    # 4. Distant Moon parented to EarthPitch so it slides inward alongside Earth and drifts past before f220
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=24, radius=EARTH_R * 0.27, location=(-EARTH_R * 4.5, EARTH_R * 1.4, EARTH_R * 3.2))
    moon = bpy.context.active_object
    moon.name = "HeroMoon"
    moon.parent = eg_pitch
    for poly in moon.data.polygons:
        poly.use_smooth = True
    mat_m = bpy.data.materials.new("HeroMoonMat")
    mat_m.use_nodes = True
    nt = mat_m.node_tree; nt.nodes.clear()
    tm = load_tex(nt, "moon.jpg", "sRGB", (-500, 0))
    bm = add_node(nt, "ShaderNodeBsdfPrincipled", (-180, 0)); bm.inputs["Roughness"].default_value = 0.95
    nt.links.new(tm.outputs["Color"], bm.inputs["Base Color"])
    om = add_node(nt, "ShaderNodeOutputMaterial", (120, 0)); nt.links.new(bm.outputs["BSDF"], om.inputs["Surface"])
    moon.data.materials.append(mat_m)
    key_visibility(moon, 152, TOTAL_FRAMES)
    return eg, earth, clouds, atmo, moon


# ---------------------------------------------------------------------------
# 5. CAMERA CHOREOGRAPHY (Frames 1..220: Big Bang -> Milky Way -> Sun -> Earth!)
# ---------------------------------------------------------------------------
def build_camera():
    cam_data = bpy.data.cameras.new("CosmosCam")
    cam_data.lens = 34.0
    cam_data.clip_start = 0.0004
    cam_data.clip_end = 1200.0
    cam = bpy.data.objects.new("CosmosCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    tgt = bpy.data.objects.new("CamTarget", None)
    scene.collection.objects.link(tgt)
    track = cam.constraints.new("TRACK_TO")
    track.target = tgt
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"

    cam_keys = [
        (1,   (0.0,  0.0,  281.0), (0.0, 0.0, 265.0), 36.0),
        (14,  (0.0,  1.2,  302.0), (0.0, 0.0, 265.0), 28.0),
        (28,  (2.5,  4.0,  270.0), (0.0, 2.0, 200.0), 26.0),
        (45,  (-4.0, 8.5,  212.0), (1.0, 4.0, 145.0), 28.0),
        (68,  (5.5,  14.0, 142.0), (0.0, 3.0,  60.0), 30.0),
        (92,  (2.0,  32.0,  98.0), (0.0, 0.0,   0.0), 33.0),
        (114, (-6.0, 38.0,  70.0), (0.0, 0.0,   0.0), 34.0),   # Unclipped majestic 3/4 view!
        (132, (6.0,  18.0,  34.0), (SUN_POS.x * 0.55, 0.1, SUN_POS.z * 0.55), 36.0),
        (148, (SUN_POS.x + 2.8, 4.2, SUN_POS.z + 8.5), (SUN_POS.x, SUN_POS.y, SUN_POS.z), 40.0),
        # #1215: the old t=160 key sat 1.52 above the Sun, closer than t=167 (4.40), so the camera dived into the Sun and
        # pulled back out (owner: "zooms in on the sun, then zooms out"). Now it stays between t=148 and t=167, still looking
        # straight down (the roll fix below relies on that). ATLAS_SUN_DIVE=1 brings the old dive back for comparison.
        ((160, (SUN_POS.x, SUN_POS.y, SUN_POS.z + 1.52), (SUN_POS.x, SUN_POS.y, SUN_POS.z), 42.0)
         if os.environ.get("ATLAS_SUN_DIVE") == "1" else
         (160, (SUN_POS.x + 1.0, SUN_POS.y, SUN_POS.z + 6.2), (SUN_POS.x + 1.0, SUN_POS.y, SUN_POS.z), 41.0)),
        # Act 5 (f161..220):
        #  t=167: Wide establishing shot — WHOLE Sun on the left + ALL 8 planets stretched out as tiny dots on the same screen!
        #  t=167..185: Scroll zooms in to the giant curving Sun slice while pulling all 8 true-size planets smoothly inward!
        #  t=185..191: Hero beat with all 8 planets locked in place beside the Sun slice (Orbiting Planets pop-up!)
        #  t=191..220: Unbroken dive straight into pixel-matched Earth!
        (167, (SUN_POS.x + 1.45, SUN_POS.y, SUN_POS.z + 4.40), (SUN_POS.x + 1.45, SUN_POS.y, SUN_POS.z), 40.0),
        (185, (SUN_POS.x + 0.74, SUN_POS.y, SUN_POS.z + 1.12), (SUN_POS.x + 0.74, SUN_POS.y, SUN_POS.z), 40.0),
        (191, (SUN_POS.x + 0.72, SUN_POS.y, SUN_POS.z + 0.96), (SUN_POS.x + 0.72, SUN_POS.y, SUN_POS.z), 40.0),
        (200, (EARTH_POS.x + 0.03, EARTH_POS.y, EARTH_POS.z + 0.34), (EARTH_POS.x + 0.03, EARTH_POS.y, EARTH_POS.z), 37.5),
        (208, (EARTH_POS.x, EARTH_POS.y, EARTH_POS.z + 0.10), (EARTH_POS.x, EARTH_POS.y, EARTH_POS.z), 35.0),
        (214, (EARTH_POS.x, EARTH_POS.y, EARTH_POS.z + EARTH_R * 10.5), (EARTH_POS.x, EARTH_POS.y, EARTH_POS.z), 33.2),
        (220, (EARTH_POS.x, EARTH_POS.y, EARTH_POS.z + EARTH_R * 4.2), (EARTH_POS.x, EARTH_POS.y, EARTH_POS.z), 32.11),
    ]

    for f, cpos, tpos, lens in cam_keys:
        cam.location = cpos; cam.keyframe_insert("location", frame=f)
        tgt.location = tpos; tgt.keyframe_insert("location", frame=f)
        cam_data.lens = lens; cam_data.keyframe_insert("lens", frame=f)

    make_smooth_fcurves(cam); make_smooth_fcurves(tgt); make_smooth_fcurves(cam_data)

    # #1215: with world-Z as "up", TRACK_TO snaps the roll by ~122 deg at t=160, where the camera ends up looking straight
    # down at the Sun (f158 -> f159 popped). Use the target's Z axis as "up" instead and tilt it from world +Z (t<=148, same
    # as before) to world +Y (t>=160, what TRACK_TO already falls back to there), so the view spirals smoothly onto the
    # t>=160 framing. ATLAS_ROLL_FIX=0 turns it off (to compare with the old camera).
    if os.environ.get("ATLAS_ROLL_FIX", "1") != "0":
        track.use_target_z = True
        for f, deg in [(148.0, 0.0), (160.0, -90.0)]:
            tgt.rotation_euler = (math.radians(deg), 0.0, 0.0)
            tgt.keyframe_insert("rotation_euler", index=0, frame=f)
    return cam, tgt



# ---------------------------------------------------------------------------
# 6. COMPOSITOR (High-Threshold Anamorphic Streaks >= 14.0 -> ZERO star scanlines!)
# ---------------------------------------------------------------------------
def build_compositor():
    ng = bpy.data.node_groups.new("CosmosComp", "CompositorNodeTree")
    scene.compositing_node_group = ng
    ng.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")

    rl = add_node(ng, "CompositorNodeRLayers", (-500, 0))

    glow = add_node(ng, "CompositorNodeGlare", (-200, 80))
    glow.inputs["Type"].default_value = "Fog Glow"
    glow.inputs["Quality"].default_value = "High"
    glow.inputs["Threshold"].default_value = 1.8
    glow.inputs["Strength"].default_value = 0.24
    glow.inputs["Size"].default_value = 0.72

    # High threshold (14.0) + Iterations=5: ONLY Singularity casts a long, graceful tapered anamorphic glint!
    streak = add_node(ng, "CompositorNodeGlare", (80, 80))
    streak.inputs["Type"].default_value = "Streaks"
    streak.inputs["Quality"].default_value = "High"
    streak.inputs["Threshold"].default_value = 14.0
    streak.inputs["Strength"].default_value = 0.42
    streak.inputs["Streaks"].default_value = 2
    streak.inputs["Streaks Angle"].default_value = 0.0
    streak.inputs["Iterations"].default_value = 5
    streak.inputs["Fade"].default_value = 0.96

    out = add_node(ng, "NodeGroupOutput", (360, 80))
    ng.links.new(rl.outputs["Image"], glow.inputs["Image"])
    ng.links.new(glow.outputs["Image"], streak.inputs["Image"])
    ng.links.new(streak.outputs["Image"], out.inputs["Image"])


print("[Cosmos] Building scene (v9: Big Bang -> Earth)...")
build_background_stars()
build_big_bang()
build_cosmic_web()
build_galaxy_cluster()
build_milky_way_volume()
build_milky_way_stars()
build_hero_sun()
build_earth_and_planets()
build_camera()
build_compositor()
print("[Cosmos] Scene ready!")

if args.mode == "lookdev":
    jobs = [(f, 0.0, f"frame_{f:04d}.png") for f in [1, 14, 45, 72, 114, 156, 178, 220]]
elif args.mode == "frames":
    jobs = [(int(x.strip()), 0.0, f"frame_{int(x.strip()):04d}.png") for x in args.frames.split(",") if x.strip()]
elif args.schedule == "sun110":
    # Unbroken 110-frame continuous shot (f140..f249): 20 frames Milky Way -> Sun approach (t=137..160)
    # + 90 frames Sun slice -> All 8 Planets -> direct Earth dive (t=160.8..220), eliminating any f159->f160 seam!
    jobs = []
    for k in range(20):
        t = 137.0 + (160.0 - 137.0) * (k / 19.0)
        fi = int(math.floor(t))
        jobs.append((fi, t - fi, f"frame_{140 + k:03d}.png"))
    for k in range(90):
        t = 160.8 + (220.0 - 160.8) * (k / 89.0)
        fi = int(math.floor(t))
        jobs.append((fi, t - fi, f"frame_{160 + k:03d}.png"))
elif args.schedule == "earth90":
    # 90 silky frames (f160..f249) from t=160.8 (full Sun) -> Sun slice + all 8 planets -> smooth dive straight into Earth!
    jobs = []
    for k in range(90):
        t = 160.8 + (220.0 - 160.8) * (k / 89.0)
        fi = int(math.floor(t))
        jobs.append((fi, t - fi, f"frame_{160 + k:03d}.png"))
elif args.schedule == "earth50":
    # Append 50 smooth frames (f160..f209) from t=161.2 (giant Sun) -> t=220.0 (pixel-matched Earth!)
    jobs = []
    for k in range(50):
        t = 161.2 + (220.0 - 161.2) * (k / 49.0)
        fi = int(math.floor(t))
        jobs.append((fi, t - fi, f"frame_{160 + k:03d}.png"))
elif args.schedule == "smooth200":
    # 200 frames total: 55 Big Bang (t=1..28), 28 Cosmic Web (28.5..59), 18 Cluster (60..81),
    # 34 Milky Way (82..136), 25 Sun flyby (137..168), 40 Solar->Earth arrival (169..220)
    segs = [(55, 1.0, 28.0), (28, 28.5, 59.0), (18, 60.0, 81.0), (34, 82.0, 136.0), (25, 137.0, 168.0), (40, 169.0, 220.0)]
    jobs = []
    idx = 0
    for n, t0, t1 in segs:
        for k in range(n):
            t = t0 + (t1 - t0) * (k / max(1, n - 1))
            fi = int(math.floor(t))
            jobs.append((fi, t - fi, f"frame_{idx:03d}.png"))
            idx += 1
elif args.schedule == "smooth160":
    # Piecewise dense sampling (160 frames total): 55 silky frames for Big Bang (t=1..28),
    # 30 for Cosmic Web (28.5..59), 20 for Galaxy Cluster (60..81), 35 for Milky Way (82..136), 20 for Sun dive (137..160)
    segs = [(55, 1.0, 28.0), (30, 28.5, 59.0), (20, 60.0, 81.0), (35, 82.0, 136.0), (20, 137.0, 160.0)]
    jobs = []
    idx = 0
    for n, t0, t1 in segs:
        for k in range(n):
            t = t0 + (t1 - t0) * (k / max(1, n - 1))
            fi = int(math.floor(t))
            jobs.append((fi, t - fi, f"frame_{idx:03d}.png"))
            idx += 1
elif args.dense:
    # Blender time of each live WebP frame: f000..f139 = smooth160 (rendered at edbea5d, an older scene: midpoints there may
    # not match the look), f140..f249 = sun110 (rendered with this script at 3e98bb1).
    def webp_t(i):
        if i >= 160:
            return 160.8 + 59.2 * (i - 160) / 89.0
        if i >= 140:
            return 137.0 + 23.0 * (i - 140) / 19.0
        base = 0
        for n, t0, t1 in [(55, 1.0, 28.0), (30, 28.5, 59.0), (20, 60.0, 81.0), (35, 82.0, 136.0)]:
            if i < base + n:
                return t0 + (t1 - t0) * ((i - base) / max(1, n - 1))
            base += n
        raise ValueError(i)
    a, b, level = (int(x) for x in args.dense.split(":"))
    step = 16 >> level
    subs = list(range(step, 16, 2 * step))          # only the new ones of this level, e.g. L2 -> [4, 12]
    if level == 0:                                  # level 0 = the live frames' own times (only for low-res previews)
        subs, b = [0], b + 1
    jobs = []
    for i in range(a, b):
        for k in subs:
            t = webp_t(i) + (webp_t(i + 1) - webp_t(i)) * k / 16.0
            fi = int(math.floor(t))
            jobs.append((fi, t - fi, f"frame_{i:03d}_{k:02d}.png"))
elif args.count > 0:
    jobs = []
    for i in range(args.count):
        t = args.start + (args.end - args.start) * (i / max(1, args.count - 1))
        fi = int(math.floor(t))
        sub = t - fi
        jobs.append((fi, sub, f"frame_{i:03d}.png"))
else:
    jobs = [(f, 0.0, f"frame_{f:04d}.png") for f in range(args.start, args.end + 1)]

import json
from bpy_extras.object_utils import world_to_camera_view

track_data = {}
planets_to_track = [
    ("mercury", "HeroMercury", MERCURY_R),
    ("venus",   "HeroVenus",   VENUS_R),
    ("earth",   "EarthPitch",  EARTH_R),
    ("mars",    "HeroMars",    MARS_R),
    ("jupiter", "HeroJupiter", JUPITER_R),
    ("saturn",  "HeroSaturn",  SATURN_R),
    ("uranus",  "HeroUranus",  URANUS_R),
    ("neptune", "HeroNeptune", NEPTUNE_R),
]

if args.skip_existing:
    jobs = [j for j in jobs if not os.path.exists(os.path.join(args.out, j[2]))]
for fi, sub, fname in jobs:
    scene.frame_set(fi, subframe=sub)
    bpy.context.view_layer.update()
    track_key = None
    if args.schedule in ("earth50", "earth90", "sun110") and fname.startswith("frame_"):
        fnum = int(fname.replace("frame_", "").replace(".png", ""))
        track_key = str(fnum)
    elif args.dense:
        i_s, k_s = fname[len("frame_"):-len(".png")].split("_")
        fnum = int(i_s) + int(k_s) / 16.0          # live-frame units, e.g. 160.5 for frame_160_08
        track_key = f"{fnum:g}"
    if track_key is not None:
        if fnum >= 160:
            entry = {}
            cam_obj = scene.camera
            for pname, obj_name, prad in planets_to_track:
                pobj = bpy.data.objects.get(obj_name)
                if not pobj:
                    continue
                ppos = pobj.matrix_world.translation.copy()
                co = world_to_camera_view(scene, cam_obj, ppos)
                co_top = world_to_camera_view(scene, cam_obj, ppos + Vector((0.0, prad, 0.0)))
                if co.z > 0.0 and -0.05 <= co.x <= 1.05 and -0.05 <= co.y <= 1.05:
                    px = round(co.x * 1920.0, 1)
                    py = round((1.0 - co.y) * 1080.0, 1)
                    rpx = round(abs(co_top.y - co.y) * 1080.0, 1)
                    entry[pname] = [px, py, rpx]
            if entry:
                track_data[track_key] = entry
    out_path = os.path.join(args.out, fname)
    scene.render.filepath = out_path
    print(f"[Cosmos] Rendering {fname} (t={fi + sub:.2f}) -> {out_path}")
    bpy.ops.render.render(write_still=True)

if track_data and (args.tracks or not args.dense):   # dense runs never touch the live tracks file
    tracks_path = args.tracks or os.path.join(ASSETS_DIR, "cosmos", "planet_tracks.json")
    os.makedirs(os.path.dirname(tracks_path), exist_ok=True)
    if args.tracks and os.path.exists(tracks_path):
        with open(tracks_path) as tf:
            track_data = {**json.load(tf), **track_data}
    with open(tracks_path, "w") as tf:
        json.dump(track_data, tf, separators=(",", ":"))
    print(f"[Cosmos] Exported planet_tracks.json ({len(track_data)} frames) -> {tracks_path}")

print(f"[Cosmos] Done! Rendered {len(jobs)} frames to {args.out}")
