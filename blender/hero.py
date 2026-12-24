"""Bina adegan 3D hero dalam Blender: 26 kepingan berselerak jadi satu blok keliling teras kuning.

    python blender/hero.py glb              -> public/3d/hero.glb
    python blender/hero.py still scatter    -> /tmp/hero-scatter.png
    python blender/hero.py still block      -> /tmp/hero-block.png

Perlu Python 3.13 dengan `pip install bpy pillow fonttools brotli`.
Setiap kepingan ada shape key "block" yang menukarnya jadi kiub, dan seluruh gerakan
dibakar sebagai animasi supaya browser cuma perlu gerakkan masa ikut scroll.
"""

import math
import os
import random
import sys

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import textures  # noqa: E402

ATLAS = "/tmp/hero-atlas.png"
END = 100  # frame akhir
HOVER = 78  # kepingan terakhir terapung, teras nampak
GAP = 1.045
CORNER, EDGE = 6, 5  # titik outline setiap bucu dan sisi

random.seed(26)


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (6 * t - 15) + 10)


# ---------- geometri: prisma bucu bulat, topologi sama untuk semua bentuk ----------


def outline(hw, hh, r, spots=None):
    """Titik keliling segi empat bucu bulat, lawan arah jam bermula bucu kanan bawah."""
    pts = []
    centres = [(hw - r, -hh + r, -90), (hw - r, hh - r, 0), (-hw + r, hh - r, 90), (-hw + r, -hh + r, 180)]
    for k, (cx, cy, a0) in enumerate(centres):
        arc = [
            (cx + r * math.cos(math.radians(a0 + 90 * i / (CORNER - 1))), cy + r * math.sin(math.radians(a0 + 90 * i / (CORNER - 1))))
            for i in range(CORNER)
        ]
        pts += arc
        nx, ny, na = centres[(k + 1) % 4]
        end = (nx + r * math.cos(math.radians(na)), ny + r * math.sin(math.radians(na)))
        fr = [(i + 1) / (EDGE + 1) for i in range(EDGE)]
        if k == 3 and spots:
            fr = spots
        pts += [(arc[-1][0] + (end[0] - arc[-1][0]) * f, arc[-1][1] + (end[1] - arc[-1][1]) * f) for f in fr]
    return pts


CAPS = [0.0, 0.35, 0.68, 0.9]
BEV = [0, 30, 60, 90]


def solid(w, h, d, r, b, curl=0.0, tail=False):
    """Bucu dalam koordinat (x kanan, y atas, z ke kamera)."""
    hw, hh, hd = w / 2, h / 2, d / 2
    spots = [0.1, 0.17, 0.3, 0.55, 0.8] if tail else None
    rings = []

    def ring(inset, z, k=1.0):
        pts = outline(hw - inset, hh - inset, max(r - inset, 0.0005), spots)
        if tail:
            i = 3 * (CORNER + EDGE) + CORNER + 1
            pts[i] = (pts[i][0] - 0.12, pts[i][1] - 0.34 * h)
        rings.append([(x * k, y * k, z) for x, y in pts])

    for k in CAPS:
        ring(b, -hd, k)
    for a in BEV:
        ring(b * (1 - math.sin(math.radians(a))), -hd + b * (1 - math.cos(math.radians(a))))
    for f in (0.04, 0.96):
        ring(0, -hd + b + (d - 2 * b) * f)
    for a in reversed(BEV):
        ring(b * (1 - math.sin(math.radians(a))), hd - b * (1 - math.cos(math.radians(a))))
    for k in reversed(CAPS):
        ring(b, hd, k)
    out = []
    for rg in rings:
        for x, y, z in rg:
            if curl:
                z += curl * ((x / hw) ** 2 * 0.6 + (y / hh) ** 3 * 0.5 + (x / hw) * (y / hh) * 0.5)
            out.append((x, -z, y))
    return out, len(rings)


KINDS = {
    # w, h, tebal, jejari bucu, serong, lengkung, ekor, bahan
    "invoice": (1.42, 1.94, 0.022, 0.02, 0.008, 0.16, False, "paper"),
    "stockcount": (1.42, 1.94, 0.022, 0.02, 0.008, -0.13, False, "paper"),
    "stock": (2.05, 1.42, 0.022, 0.02, 0.008, 0.12, False, "paper"),
    "payroll": (2.05, 1.42, 0.022, 0.02, 0.008, -0.14, False, "paper"),
    "chat-a": (1.95, 1.03, 0.2, 0.26, 0.06, 0, True, "chat"),
    "chat-b": (1.95, 1.03, 0.2, 0.26, 0.06, 0, True, "chat"),
    "phone-a": (0.98, 1.96, 0.13, 0.17, 0.035, 0, False, "phone"),
    "phone-b": (0.98, 1.96, 0.13, 0.17, 0.035, 0, False, "phone"),
}
CUBE = (1, 1, 1, 0.055, 0.055)


def material(name, rough, tex=None, color=None, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    if color:
        p.inputs["Base Color"].default_value = color
    if tex:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = tex
        m.node_tree.links.new(t.outputs["Color"], p.inputs["Base Color"])
    return m


def build_mesh(name, tile, dims, mat):
    w, h, d, r, b, curl, tail, _ = dims
    base, nr = solid(w, h, d, r, b, curl, tail)
    n = len(base) // nr
    faces, front = [], []
    for k in range(nr - 1):
        for i in range(n):
            j = (i + 1) % n
            if k == 0:  # cincin pertama runtuh jadi satu titik
                faces.append((0, k * n + n + j, k * n + n + i))
            elif k == nr - 2:
                faces.append((k * n + i, k * n + j, (nr - 1) * n))
            else:
                faces.append((k * n + i, k * n + j, k * n + n + j, k * n + n + i))
            front.append(k >= nr - 1 - len(CAPS) - 1)
    me = bpy.data.meshes.new(name)
    me.from_pydata(base, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    idx, tw, th = tile[0], tile[1], tile[2]
    T, AW, AH = textures.T, textures.T * 4, textures.T * 2
    ox, oy = (idx % 4) * T, (idx // 4) * T
    uv = me.uv_layers.new(name="UVMap")
    for p, is_front in zip(me.polygons, front):
        for li in p.loop_indices:
            v = base[me.loops[li].vertex_index]
            if is_front:
                px = ox + T / 2 + v[0] / w * (tw - 4)
                py = oy + T / 2 - v[2] / h * (th - 4)
                py = min(max(py, oy + 2), oy + T - 2)
            else:
                px, py = ox + 6, oy + 6
            uv.data[li].uv = (px / AW, 1 - py / AH)
    me.materials.append(mat)
    return me, solid(*CUBE)[0]


# ---------- adegan ----------


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.frame_start, s.frame_end = 0, END
    s.render.fps = 25
    return s


BLOCK_Q0 = Euler((math.radians(-8), 0, math.radians(-95))).to_quaternion()
BLOCK_Q1 = Euler((math.radians(24), 0, math.radians(-34))).to_quaternion()


def block_q(t):
    return BLOCK_Q0.slerp(BLOCK_Q1, smooth(t))


# Tempat setiap kepingan bermula: (x, tinggi, dekat kamera). Disusun tangan supaya
# yang boleh dibaca berada di depan dan tengah tinggal ruang untuk teras.
KIND_ORDER = ["chat-a", "stock", "phone-a", "invoice", "payroll", "chat-b", "stockcount", "phone-b"]


def scatter_spots():
    spots = []
    front = [(-2.55, 1.75, 2.2), (2.15, 2.45, 1.7), (2.95, -0.75, 2.4), (-2.75, -1.35, 2.3), (0.55, -2.75, 2.2), (-0.2, 3.35, 1.2), (-0.95, -3.7, 0.9), (4.05, 1.0, 0.6)]
    spots += front
    k = 0
    while len(spots) < 26:
        a = k * 2.39996 + 0.5
        r = 2.0 + 2.9 * math.sqrt((k % 18 + 0.5) / 18)
        spots.append((math.cos(a) * r, math.sin(a) * r * 0.95, -1.2 - 3.6 * ((k * 0.618) % 1)))
        k += 1
    return spots


def build():
    s = reset()
    textures.build(ATLAS)
    img = bpy.data.images.load(ATLAS)
    img.name = "hero-atlas"
    mats = {
        "paper": material("paper", 0.85, img),
        "chat": material("chat", 0.42, img),
        "phone": material("phone", 0.2, img, coat=0.6),
    }
    meshes = {}
    for name, dims in KINDS.items():
        meshes[name] = build_mesh(name, textures.TILES[name], dims, mats[dims[7]])

    grid = [(x, y, z) for z in (1, 0, -1) for y in (-1, 0, 1) for x in (-1, 0, 1) if (x, y, z) != (0, 0, 0)]
    last = grid.index((0, -1, 0))  # muka depan, dimasukkan paling akhir
    order = [g for i, g in enumerate(grid) if i != last]
    random.shuffle(order)
    order.insert(2, grid[last])  # phone-a, kepingan terakhir

    spots = scatter_spots()
    pieces = []
    for i in range(26):
        kind = KIND_ORDER[i % 8]
        me, cube = meshes[kind]
        ob = bpy.data.objects.new(f"piece-{i:02d}-{kind}", me.copy())
        s.collection.objects.link(ob)
        ob.shape_key_add(name="Basis")
        sk = ob.shape_key_add(name="block")
        for v, c in zip(sk.data, cube):
            v.co = c
        ob.rotation_mode = "QUATERNION"
        near = i < 8
        a = 0.34 if near else 0.75
        q0 = Euler((random.uniform(-a, a), random.uniform(-a, a) * 0.8, random.uniform(-a, a))).to_quaternion()
        x, z, y = spots[i]
        pieces.append((ob, Vector((x, -y, z)), q0, Vector(order[i]) * GAP, sk, i))

    glow = material("core", 0.3, color=(1.0, 0.76, 0.05, 1))
    bsdf = glow.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Emission Color"].default_value = (1.0, 0.72, 0.03, 1)
    bsdf.inputs["Emission Strength"].default_value = 0.35
    cm = bpy.data.meshes.new("core")
    base, nr = solid(*CUBE)
    src = meshes["invoice"][0]
    cm.from_pydata(base, [], [tuple(p.vertices) for p in src.polygons])
    cm.polygons.foreach_set("use_smooth", [True] * len(cm.polygons))
    cm.materials.append(glow)
    core = bpy.data.objects.new("core", cm)
    core.rotation_mode = "QUATERNION"
    s.collection.objects.link(core)

    cam = bpy.data.cameras.new("cam")
    cam.sensor_fit = "VERTICAL"
    cam.angle = math.radians(26)
    co = bpy.data.objects.new("cam", cam)
    co.rotation_mode = "QUATERNION"
    s.collection.objects.link(co)
    s.camera = co

    prev = {}

    def key(ob, f, loc, q, scale=None):
        if ob.name in prev and prev[ob.name].dot(q) < 0:
            q = -q
        prev[ob.name] = q.copy()
        ob.location, ob.rotation_quaternion = loc, q
        ob.keyframe_insert("location", frame=f)
        ob.keyframe_insert("rotation_quaternion", frame=f)
        if scale is not None:
            ob.scale = (scale,) * 3
            ob.keyframe_insert("scale", frame=f)

    for f in range(0, END + 1, 2):
        bq = block_q(f / 92)
        for ob, p0, q0, g, sk, i in pieces:
            if i == 2:  # terapung di luar lubangnya, kemudian masuk
                u = smooth(f / 66)
                lock = smooth((f - 82) / 14)
                target = bq @ g.lerp(Vector((2.55, -2.35, -0.95)), 1 - lock)
                m = smooth((f - 26) / 36)
                tq = bq @ Euler((0.35 * (1 - lock), 0.2 * (1 - lock), 0.45 * (1 - lock))).to_quaternion()
            else:
                delay = (i * 7 % 26) / 26 * 20
                u = smooth((f - delay) / 50)
                target = bq @ g
                m = smooth((f - delay - 14) / 30)
                tq = bq
            swirl = Matrix.Rotation(-1.5 * u, 3, "Y")
            loc = (swirl @ p0).lerp(target, u)
            key(ob, f, loc, q0.slerp(tq, u))
            sk.value = m
            sk.keyframe_insert("value", frame=f)
        u = smooth(f / 60)
        q = Euler((0.55, 0.0, 0.7)).to_quaternion().slerp(bq, u)
        key(core, f, Vector((0.1, -1.2, 0.1)).lerp(Vector((0, 0, 0)), u), q, 0.92 + 0.1 * u)
        dist = 23.5 - 8.7 * smooth(f / 62)
        key(co, f, Vector((0, -dist, 0)), Euler((math.radians(90), 0, 0)).to_quaternion())
        cam_obj = co
    return s, cam_obj


def softbox(s, name, loc, size, power):
    li = bpy.data.lights.new(name, "AREA")
    li.shape = "RECTANGLE"
    li.size, li.size_y = size
    li.energy = power
    ob = bpy.data.objects.new(name, li)
    ob.location = loc
    ob.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(ob)


def still(which, size):
    s, _ = build()
    s.frame_set(0 if which == "scatter" else HOVER)
    # bahan jadi hitam satin bila kepingan dah jadi kiub
    if which == "block":
        for name, rough in (("paper", 0.36), ("chat", 0.36), ("phone", 0.36)):
            m = bpy.data.materials[name]
            p = m.node_tree.nodes["Principled BSDF"]
            for l in list(p.inputs["Base Color"].links):
                m.node_tree.links.remove(l)
            p.inputs["Base Color"].default_value = (0.012, 0.012, 0.012, 1)
            p.inputs["Roughness"].default_value = rough
            p.inputs["Coat Weight"].default_value = 0
        glow = bpy.data.materials["core"].node_tree.nodes["Principled BSDF"]
        glow.inputs["Emission Strength"].default_value = 3.2
    softbox(s, "key", (-7, -9, 11), (7, 7), 2400 if which == "scatter" else 1900)
    softbox(s, "rim-r", (11, 3, 5), (2, 10), 1500)
    softbox(s, "rim-l", (-11, 5, -1), (2, 10), 900)
    softbox(s, "fill", (5, -14, -5), (9, 5), 900 if which == "scatter" else 260)
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.02, 0.02, 0.02, 1)
    s.render.engine = "CYCLES"
    s.cycles.samples = 72
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = size
    s.view_settings.view_transform = "Standard"
    s.render.image_settings.color_mode = "RGBA"
    s.render.filepath = f"/tmp/hero-{which}.png"
    bpy.ops.render.render(write_still=True)


def glb():
    build()
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(HERE, "../public/3d/hero.glb"),
        export_format="GLB",
        export_cameras=True,
        export_animations=True,
        export_animation_mode="SCENE",
        export_force_sampling=True,
        export_frame_step=4,
        export_morph=True,
        export_morph_normal=True,
        export_image_format="WEBP",
        export_image_quality=82,
        export_yup=True,
    )


if __name__ == "__main__":
    if sys.argv[1] == "glb":
        glb()
    else:
        still(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1280)
