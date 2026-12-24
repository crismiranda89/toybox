# Santa, his sleigh and two reindeer, modelled and animated here (no downloaded models).
# blender -b --factory-startup -P tools/santa3d.py -- <outdir> [still|loop|idle] [width] [first] [step]
import bpy, math, sys, random
from mathutils import Vector, Matrix, Euler
A = sys.argv[sys.argv.index('--') + 1:]
OUT, WHAT, W = A[0], (A[1] if len(A) > 1 else 'still'), int(A[2]) if len(A) > 2 else 960
import resource, subprocess, os
def mem(tag): print('MEM', tag, subprocess.run(['ps','-o','rss=','-p',str(os.getpid())],capture_output=True,text=True).stdout.strip()[:-3], 'MB', flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; pi = math.pi; random.seed(4)
DEER = bpy.data.collections.new('deer'); SL = bpy.data.collections.new('sleigh')
sc.collection.children.link(DEER); sc.collection.children.link(SL)
COL = [SL]

# ---------- materials ----------
def rgb(h): return tuple(((int(h[i:i+2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
def mat(name, col, rough=.5, metal=0, sheen=0, sss=0, coat=0, emit=0, bump=0, bscale=60, col2=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); I = b.inputs
    I['Base Color'].default_value = rgb(col); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal
    I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .4; I['Coat Weight'].default_value = coat
    I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (.12, .05, .03)
    if emit: I['Emission Color'].default_value = rgb(col); I['Emission Strength'].default_value = emit
    if bump or col2:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 4
        c = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(c.outputs['Object'], n.inputs['Vector'])
        if bump:
            bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02
            nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], I['Normal'])
    return m
M = dict(
    red=mat('red', 'd3141f', .75, sheen=.6, bump=.35, bscale=55), white=mat('white', 'fffaf3', .9, sss=.1, emit=.22),
    skin=mat('skin', 'f6b48e', .45, sss=.25), cheek=mat('cheek', 'f07a66', .5, sss=.25), eye=mat('eye', '15100e', .08, coat=1), spark=mat('spark', 'ffffff', .3, emit=2.5),
    mouth=mat('mouth', '8a1a20', .5), black=mat('black', '1c1a1f', .35, coat=.4), gold=mat('gold', 'ffb23e', .3, metal=1), glove=mat('glove', '1f7a3d', .8, sheen=.5, bump=.4, bscale=70),
    sled=mat('sled', 'a30513', .42, coat=.25), sled2=mat('sled2', '7c0a14', .4), sack=mat('sack', '8d5a2b', .9, sheen=.3, bump=.6, bscale=30), rope=mat('rope', 'e8c27a', .8),
    fur=mat('fur', 'a9672f', .85, sheen=.45, bump=.4, bscale=45), cream=mat('cream', 'f0d3a4', .85, sheen=.4, bump=.3, bscale=45), hoof=mat('hoof', '3a2418', .5), antler=mat('antler', 'd9b27c', .6, bump=.3, bscale=25),
    nose=mat('nose', 'f0100c', .15, coat=1, emit=.35), nose2=mat('nose2', '3b2017', .2, coat=1), leather=mat('leather', 'c4161f', .45, coat=.3), inner=mat('inner', 'e9a58a', .7),
    gG=mat('gG', '1fa34a', .35, coat=.6), gB=mat('gB', '2b6fe0', .35, coat=.6), gP=mat('gP', 'a045d8', .35, coat=.6), gY=mat('gY', 'ffcf3a', .35, coat=.6), rib=mat('rib', 'fff4e0', .35, coat=.5), ribR=mat('ribR', 'e0202c', .35, coat=.5))

# ---------- shapes ----------
def reg(o, m, parent=None, smooth=True):
    for c in list(o.users_collection): c.objects.unlink(o)
    COL[0].objects.link(o)
    if m: o.data.materials.clear(); o.data.materials.append(M[m])
    if parent: o.parent = parent
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o
def empty(loc=(0, 0, 0), parent=None, rot=(0, 0, 0)):
    e = bpy.data.objects.new('e', None); COL[0].objects.link(e); e.location = loc; e.rotation_euler = rot; e.parent = parent; return e
def ball(loc, s, m, parent=None, rot=(0, 0, 0), seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1); o = bpy.context.object
    o.scale = (s, s, s) if isinstance(s, (int, float)) else s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.location = loc; o.rotation_euler = rot; return reg(o, m, parent)
def tube(pts, r, m, parent=None, cyclic=False, radii=None, res=6):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.resolution_u = 12; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1); sp.use_cyclic_u = cyclic
    for i, p in enumerate(pts):
        b = sp.bezier_points[i]; b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'; b.radius = radii[i] if radii else 1
    o = bpy.data.objects.new('t', cu); COL[0].objects.link(o); cu.materials.append(M[m]); o.parent = parent
    if radii or True:   # round ends
        for q, k in ((pts[0], 0), (pts[-1], -1)):
            if not cyclic: ball(q, r * (radii[k] if radii else 1) * .99, m, parent, seg=20)
    return o
def ring(loc, R, r, m, parent=None, rot=(0, 0, 0), sc_=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=56, minor_segments=16); o = bpy.context.object
    o.scale = sc_; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.location = loc; o.rotation_euler = rot; return reg(o, m, parent)
def box(loc, s, m, parent=None, rot=(0, 0, 0), bev=.03):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 4; o.location = loc; o.rotation_euler = rot; return reg(o, m, parent)
def blend(objs, voxel=.025, smooth=8):   # melt several shapes into one skin
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.object
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5; return o
def fluff(o, n, length, r=.006, m=0, clump=.1, seed=1, rough=.05, droop=0):   # short soft hair
    bpy.context.view_layer.objects.active = o; ps = o.modifiers.new('h', 'PARTICLE_SYSTEM').particle_system; st = ps.settings; ps.seed = seed
    st.type = 'HAIR'; st.count = n; st.hair_length = length; st.hair_step = 4; st.render_step = 4; st.use_modifier_stack = True
    st.child_type = 'INTERPOLATED'; st.rendered_child_count = 22; st.clump_factor = clump; st.roughness_1 = rough; st.roughness_1_size = .3; st.roughness_endpoint = rough * .8; st.child_length = 1
    st.root_radius = r / .01 * .42; st.tip_radius = .2; st.radius_scale = .01; st.brownian_factor = length * .25; st.factor_random = length * .25
    if droop: st.object_align_factor = (0, 0, -droop)

# ---------- sleigh ----------
mem('sleigh')
root = empty()
prof = [(-.62, .52), (-.95, .72), (-1.16, 1.08), (-1.30, 1.46), (-1.52, 1.56), (-1.60, 1.36), (-1.47, 1.28)]   # front curl, bottom to top
def side(points, depth, m, bev=.05):
    cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = depth; cu.bevel_depth = bev; cu.bevel_resolution = 5; cu.resolution_u = 16
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1); sp.use_cyclic_u = True
    for b, p in zip(sp.bezier_points, points): b.co = (p[0], p[1], 0); b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('s', cu); COL[0].objects.link(o); o.rotation_euler = (pi / 2, 0, 0); cu.materials.append(M[m]); o.parent = root; return o
hull = [(-1.18, 1.42), (-1.02, 1.12), (-.72, .98), (-.2, .92), (.45, .98), (.95, 1.22), (1.28, 1.66), (1.5, 1.72), (1.52, 1.42), (1.34, .92), (1.0, .54), (.3, .42), (-.5, .44), (-1.02, .66), (-1.26, 1.1), (-1.34, 1.42)]
side(hull, .56, 'sled')
top = [(-1.62, 1.30), (-1.52, 1.22), (-1.42, 1.32), (-1.46, 1.48), (-1.30, 1.54), (-1.14, 1.36), (-1.0, 1.14), (-.72, 1.0), (-.2, .94), (.45, 1.0), (.95, 1.24), (1.26, 1.66), (1.44, 1.82), (1.62, 1.74), (1.60, 1.56), (1.48, 1.58)]
for y in (-.62, .62):
    tube([(x, y, z) for x, z in top], .05, 'gold', root)
    # runner
    tube([(-1.86, y, .52), (-1.98, y, .40), (-1.98, y, .20), (-1.78, y, .06), (-1.3, y, .02), (0, y, .02), (1.2, y, .02), (1.75, y, .06)], .052, 'gold', root)
    for x, zt in ((-.72, .5), (.1, .46), (.95, .55)):
        tube([(x, y, zt), (x - .05, y, .26), (x + .06, y, .03)], .035, 'gold', root)
# swirls on the side facing us
for cx, cz, s in ((-.55, .70, .16), (.95, .92, .2), (.2, .68, .13)):
    tube([(cx + s * k * math.cos(a), -.63, cz + s * k * math.sin(a)) for a, k in [(i * .7, .12 + i * .065) for i in range(15)]], .017, 'gold', root)
def edge(x):
    q = [(-1.0, 1.14), (-.72, 1.0), (-.2, .94), (.45, 1.0), (.95, 1.24), (1.26, 1.66)]
    for (a, b), (c, d) in zip(q, q[1:]):
        if a <= x <= c: return b + (d - b) * (x - a) / (c - a)
for i in range(7): ball((-.8 + i * .29, -.66, edge(-.8 + i * .29) - .088), .04, 'gold', root, seg=16)

# ---------- sack and presents ----------
mem('sack and presents')
sk = empty((1.06, .1, .98), root)
sack = blend([ball((0, 0, .3), (.52, .5, .56), 'sack', sk), ball((.05, 0, .72), (.36, .35, .34), 'sack', sk), ball((.08, 0, 1.0), (.2, .2, .2), 'sack', sk)], .03, 10)
def gift(loc, s, m, rm, rot, parent):
    e = empty(loc, parent, rot); box((0, 0, 0), s, m, e, bev=.025); a, b, c = s
    box((0, 0, 0), (a * .2, b * 1.03, c * 1.03), rm, e, bev=.01); box((0, 0, 0), (a * 1.03, b * .2, c * 1.03), rm, e, bev=.01)
    for d in (-1, 1): ring((d * a * .17, 0, c * .5 + a * .12), a * .15, a * .045, rm, e, (pi / 2, d * .5, 0), (1, .8, 1))
    ball((0, 0, c * .5 + a * .05), a * .08, rm, e, seg=16)
gift((.02, -.2, 1.13), (.4, .4, .36), 'gY', 'ribR', (.15, -.25, .35), sk)
gift((.42, .0, .98), (.36, .36, .42), 'gB', 'rib', (.1, .45, .1), sk)
gift((-.3, .22, 1.08), (.32, .32, .3), 'gP', 'gY', (0, -.35, .2), sk)
gift((.52, -.3, .62), (.3, .3, .3), 'gG', 'ribR', (.2, .6, .4), sk)
# candy cane
cc = empty((.2, .16, 1.12), sk, (0, .12, 0))
for i in range(12):
    def P(t): return (0, 0, t) if t < .42 else (-.12 + .12 * math.cos((t - .42) / .12), 0, .42 + .12 * math.sin((t - .42) / .12))
    tube([P(i * .065), P(i * .065 + .033), P(i * .065 + .066)], .04, 'ribR' if i % 2 else 'white', cc)

# ---------- Santa ----------
mem('Santa')
sa = empty((.0, 0, .98), root); body = empty((0, 0, 0), sa)
b_ = blend([ball((0, 0, .32), (.5, .5, .52), 'red', body), ball((-.02, 0, .72), (.36, .4, .32), 'red', body)], .025, 12)
ring((-.01, 0, .3), .49, .055, 'black', body, (0, .06, 0), (1.0, 1.0, 1.5)); 
bk = empty((0, 0, .3), body, (0, 0, .95)); box((-.53, 0, 0), (.07, .26, .22), 'gold', bk, bev=.03); box((-.56, 0, 0), (.05, .14, .11), 'black', bk, bev=.02)
fr = empty((0, 0, 0), body, (0, 0, .95))
tr = tube([(-.50, 0, .42), (-.47, 0, .62), (-.38, 0, .82)], .075, 'white', fr); 
head = empty((-.04, 0, 1.0), sa)
H = empty((0, 0, 0), head, (0, 0, .92))   # face looks along -X, turned to us
ball((0, 0, .27), (.35, .345, .35), 'skin', H)
for d in (-1, 1):
    ball((-.285, d * .185, .20), (.09, .1, .085), 'cheek', H)
    ball((-.318, d * .118, .345), (.036, .046, .062), 'eye', H); ball((-.35, d * .118 - .016, .37), .0145, 'spark', H, seg=12)
    e = tube([(-.33, d * .055, .455), (-.335, d * .13, .485), (-.285, d * .205, .455)], .032, 'white', H, radii=[.8, 1.1, .6])
    ball((-.02, d * .345, .25), (.06, .045, .085), 'skin', H)
ball((-.385, 0, .235), (.075, .078, .068), 'cheek', H)
# beard and moustache
beard = blend([ball((-.19, 0, -.02), (.2, .3, .18), 'white', H), ball((-.23, 0, -.16), (.16, .22, .2), 'white', H), ball((-.24, 0, -.32), (.1, .12, .14), 'white', H),
    ball((-.10, .25, .10), (.16, .1, .2), 'white', H), ball((-.10, -.25, .10), (.16, .1, .2), 'white', H)], .022, 8)
fluff(beard, 1500, .05, seed=2, rough=.015, droop=.03)
for d in (-1, 1):
    mo = ball((-.385, d * .115, .135), (.075, .15, .062), 'white', H, (d * .30, 0, d * -.35)); fluff(mo, 260, .022, seed=5 + d, rough=.008)
tube([(-.372, -.105, .075), (-.398, -.05, .035), (-.405, 0, .022), (-.398, .05, .035), (-.372, .105, .075)], .03, 'mouth', H, radii=[.35, 1, 1.35, 1, .35])
# hat: a soft cone that falls back, moving a little
hat = empty((.03, 0, .50), H, (0, .16, 0))
hc = tube([(0, 0, .0), (.02, 0, .2), (.10, 0, .4), (.26, 0, .52), (.44, 0, .46)], .1, 'red', hat, radii=[3.35, 2.75, 1.85, 1.1, .6])
tr2 = ring((0, 0, .02), .325, .068, 'white', hat, (0, 0, 0), (1, 1, 1.05)); fluff(tr2, 1700, .032, seed=7, rough=.012)
pom = ball((.5, 0, .40), .105, 'white', hat); fluff(pom, 500, .04, seed=8, rough=.015)
fluff(tr, 10, .01) if False else None
# arms
def arm(shoulder, elbow, hand, parent):
    tube([shoulder, elbow, hand], .15, 'red', parent, radii=[1.1, 1.0, .85])
    d = (Vector(hand) - Vector(elbow)).normalized(); q = d.to_track_quat('Z', 'Y').to_euler()
    c = ring(Vector(hand) + d * .02, .115, .062, 'white', parent, q); fluff(c, 600, .028, seed=9, rough=.012)
    g = blend([ball(Vector(hand) + d * .17, (.125, .115, .15), 'glove', parent, q), ball(Vector(hand) + d * .15 + Vector((-.09, 0, .05)), (.055, .055, .09), 'glove', parent, q)], .018, 6); return g
wave = empty((.27, -.24, .76), sa); arm((0, 0, 0), (.24, -.20, .02), (.33, -.26, .33), wave)
rein = empty((-.27, .16, .74), sa); arm((0, 0, 0), (-.24, -.06, -.16), (-.48, -.14, -.05), rein)

# ---------- reindeer ----------
mem('reindeer')
def deer(x, y, phase, red):
    COL[0] = DEER
    r = empty((x, y, 1.12)); b = empty((0, 0, 0), r)
    skin = blend([ball((.42, 0, 0), (.33, .27, .29), 'fur', b), ball((0, 0, -.01), (.46, .25, .26), 'fur', b), ball((-.36, 0, .03), (.31, .26, .31), 'fur', b),
        ball((-.52, 0, .24), (.2, .17, .26), 'fur', b, (0, -.5, 0)), ball((-.64, 0, .46), (.155, .14, .22), 'fur', b, (0, -.45, 0))], .024, 10)
    ch = ball((-.56, 0, .06), (.18, .19, .3), 'cream', b, (0, -.35, 0)); fluff(ch, 900, .05, seed=3, rough=.015, droop=.03)
    tl = ball((.73, 0, .16), (.12, .07, .075), 'cream', b, (0, -.7, 0)); fluff(tl, 300, .03, seed=4, rough=.012)
    h = empty((-.74, 0, .68), b); hh = empty((0, 0, 0), h, (0, 0, .42))
    blend([ball((0, 0, .06), (.24, .21, .225), 'fur', hh), ball((-.2, 0, -.03), (.17, .145, .135), 'fur', hh)], .02, 8)
    ball((-.285, 0, -.055), (.115, .125, .1), 'cream', hh)
    ball((-.405, 0, .0), .085 if red else .062, 'nose' if red else 'nose2', hh)
    tube([(-.375, -.055, -.105), (-.39, 0, -.122), (-.375, .055, -.105)], .009, 'nose2', hh)
    for d in (-1, 1):
        ball((-.165, d * .135, .125), (.047, .04, .068), 'eye', hh); ball((-.203, d * .148 - .012, .152), .0145, 'spark', hh, seg=12)
        ea = empty((.06, d * .17, .16), hh, (d * -.95, -.2, 0)); ball((0, 0, .13), (.045, .075, .16), 'fur', ea); ball((-.025, 0, .13), (.03, .05, .115), 'inner', ea)
        P = lambda *q: [(a, d * c, e) for a, c, e in q]
        tube(P((.02, .08, .24), (.06, .16, .42), (.10, .27, .58), (.02, .34, .78)), .034, 'antler', hh, radii=[1.15, 1, .85, .5])
        tube(P((.055, .15, .40), (-.06, .2, .5), (-.12, .22, .62)), .026, 'antler', hh, radii=[1, .9, .5])
        tube(P((.10, .27, .58), (.2, .33, .68), (.22, .36, .8)), .026, 'antler', hh, radii=[1, .8, .5])
    # harness
    ring((-.13, 0, 0), .272, .034, 'leather', b, (0, pi / 2, 0), (1.03, .97, 1.4)); ring((-.60, 0, .30), .185, .036, 'leather', b, (0, -.62, 0), (1.05, .95, 1.3))
    for a in (-1.0, -.5, 0, .5): ball((-.13, -.30 * math.cos(a), .29 * math.sin(a)), .036, 'gold', b, seg=16)
    ball((-.70, -.10, .10), .062, 'gold', b, seg=20)
    legs = []
    for lx, front in ((-.36, 1), (.45, 0)):
        for d in (-1, 1):
            hip = empty((lx, d * .14, -.08), b); L1, L2 = .36, .36
            tube([(0, 0, .02), (0, 0, -L1 * .5), (0, 0, -L1)], .1, 'fur', hip, radii=[1.25, .85, .56])
            kn = empty((0, 0, -L1), hip); tube([(0, 0, 0), (0, 0, -L2 * .5), (0, 0, -L2)], .055, 'fur', kn, radii=[1, .8, .85])
            ring((0, 0, -L2 + .02), .04, .026, 'cream', kn)
            ball((-.015, 0, -L2 - .05), (.07, .058, .062), 'hoof', kn)
            legs.append((hip, kn, front, d))
    def pose(t):   # t 0..1, one gallop
        if WHAT == 'idle':   # standing on a roof: breathing, looking about
            v = 2 * pi * (t + phase); r.location.z = .93; b.rotation_euler = (0, .012 * math.sin(v), 0); h.rotation_euler = (.05 * math.sin(v), .07 * math.sin(v + 1), .16 * math.sin(v))
            for hip, kn, front, d in legs: hip.rotation_euler = (0, .05 * d, 0); kn.rotation_euler = (0, -.05 * d, 0)
            return
        w = 2 * pi * (t + phase)
        r.location.z = 1.12 + .075 * math.sin(w + .4); b.rotation_euler = (0, .10 * math.sin(w), 0); h.rotation_euler = (0, -.10 * math.sin(w + .5), 0)
        for hip, kn, front, d in legs:
            a = w + (0 if front else 2.7) + d * .38; s = math.sin(a)
            hip.rotation_euler = (0, (.12 if front else -.1) + .82 * s, 0)   # + swings the hoof forward (-X)
            up = max(0, math.cos(a)); kn.rotation_euler = (0, -(.18 + 1.25 * up) if front else -(.25 + 1.0 * up), 0)
    COL[0] = SL; return pose
poses = [deer(-2.75, .42, .3, False), deer(-3.15, -.42, 0, True)]
# reins: from the hands to both harnesses
for y0, y1, x1 in ((.22, .13, -2.38), (.30, -.72, -2.78)):
    tube([(-.86, .04, 1.72), (-1.5, y1 * .5, 1.46), (x1 + .5, y1, 1.30), (x1 - .5, y1, 1.24)], .016, 'leather', None)
for y in (.42, -.42): tube([(-1.75, y, .5), (-2.0, y, .86), (-2.3 - (.4 if y < 0 else 0), y, .98)], .022, 'gold', None)

def sleighpose(t):
    w = 2 * pi * t
    root.rotation_euler = (0, .022 * math.sin(w), 0); root.location.z = .03 * math.sin(w + .8)
    wave.rotation_euler = (.28 * math.sin(2 * w), 0, .10 * math.sin(2 * w)); head.rotation_euler = (.05 * math.sin(w), .03 * math.sin(2 * w), .07 * math.sin(w))
    body.scale = (1, 1, 1 + .012 * math.sin(2 * w)); hat.rotation_euler = (.07 * math.sin(w - .7), .16 + .05 * math.sin(2 * w - .6), 0); sk.rotation_euler = (0, .02 * math.sin(w - .5), 0)

# ---------- light, camera, render ----------
mem('light, camera, render')
def area(loc, tgt, size, e, col):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = e; l.color = col; o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
C = (-1.12, 0, 1.40)
area((-6, -8, 7), C, 4, 1150, (1, .93, .82)); area((3, -8, 2), C, 6, 330, (1, .85, .75)); area((4, 7, 6), C, 3, 1300, (.62, .78, 1)); area((-7, 5, 4), C, 3, 700, (.7, .85, 1))
wo = bpy.data.worlds.new('w'); sc.world = wo; wo.use_nodes = True; bg = next(n for n in wo.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .65, .9, 1); bg.inputs[1].default_value = .45
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 90; cam.data.sensor_width = 36
d = Vector((-.42, -1, .16)).normalized(); cam.location = Vector(C) + d * 17.6; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = 24 if WHAT == 'still' else 48; cy.use_denoising = True; cy.max_bounces = 5; cy.use_adaptive_sampling = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences; pass
    pass
    cy.device = 'CPU'
except Exception as ex: print('GPU off', ex)
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = .1
sc.render.resolution_x = W; sc.render.resolution_y = W // 2; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.use_persistent_data = True
def shoot(name): sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); mem('evaluated')
for o in sc.objects:
    if o.type == 'MESH':
        n = len(o.evaluated_get(dg).data.polygons)
        if n > 60000: print('BIG', o.name, n, [round(v, 2) for v in o.dimensions])
if WHAT == 'measure': sys.exit()
if WHAT == 'still':
    for p in poses: p(.1)
    sleighpose(.1); shoot('still')
else:   # loop|idle <first> <step>: every <step>-th of 24 frames, two gallops in one loop
    N = 24; first, step = int(A[3]), int(A[4])
    for i in range(first, N, step):
        for p in poses: p((2 * i / N) % 1 if WHAT == 'loop' else i / N)
        sleighpose(i / N)
        if WHAT == 'idle': root.location.z = 0; root.rotation_euler = (0, 0, 0)
        shoot(f'{WHAT[0]}-{i:02d}')
