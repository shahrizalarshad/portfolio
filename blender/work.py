"""Bina tiga objek "Selected work" dan blok penutup: telefon, bouquet, peta kampung, blok.

    python blender/work.py glb phone            -> public/3d/phone.glb
    python blender/work.py still phone 1200     -> /tmp/work-phone.png

Nama: phone, bouquet, map, outro. Setiap objek ada nod kosong "core": di situlah kiub
kuning duduk. Browser gerakkan satu kiub yang sama dari objek ke objek.
"""

import math
import os
import random
import sys

import bpy  # isort: skip  (bmesh cuma wujud selepas bpy dimuat)
import bmesh
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import hero  # noqa: E402
import textures  # noqa: E402

END = 60
smooth = hero.smooth
rad = math.radians


# ---------- alat ----------


def seg(f, a, b):
    return smooth((f - a) / (b - a))


def back(t, k=1.4):
    """Sampai dengan sedikit lajak, macam bata yang ditekan masuk."""
    t = max(0.0, min(1.0, t))
    return 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2


class Kit:
    """Kumpul bentuk kecil jadi satu mesh supaya browser lukis sikit panggilan sahaja."""

    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.mats = []

    def _slot(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def add(self, src, mat, m=None):
        slot = self._slot(mat)
        suv = src.loops.layers.uv.active
        vs = {v: self.bm.verts.new((m @ v.co) if m else v.co) for v in src.verts}
        for f in src.faces:
            nf = self.bm.faces.new([vs[v] for v in f.verts])
            nf.material_index = slot
            nf.smooth = True
            if suv:
                for a, b in zip(nf.loops, f.loops):
                    a[self.uv].uv = b[suv].uv
        src.free()
        return self

    def box(self, size, at, mat, bevel=0.03, rot=None, segs=2):
        b = bmesh.new()
        bmesh.ops.create_cube(b, size=1)
        bmesh.ops.scale(b, vec=size, verts=b.verts)
        if bevel:
            bmesh.ops.bevel(b, geom=b.edges[:], offset=min(bevel, min(size) * 0.49), segments=segs, profile=0.5, affect="EDGES")
        return self.add(b, mat, Matrix.LocRotScale(Vector(at), Euler(rot or (0, 0, 0)), None))

    def cyl(self, r, h, at, mat, n=16, r2=None, rot=None, bevel=0.0):
        b = bmesh.new()
        bmesh.ops.create_cone(b, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
        if bevel:
            rim = [e for e in b.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5]
            bmesh.ops.bevel(b, geom=rim, offset=bevel, segments=2, profile=0.5, affect="EDGES")
        return self.add(b, mat, Matrix.LocRotScale(Vector(at), Euler(rot or (0, 0, 0)), None))

    def ball(self, r, at, mat):
        b = bmesh.new()
        bmesh.ops.create_uvsphere(b, u_segments=20, v_segments=12, radius=r)
        return self.add(b, mat, Matrix.Translation(at))

    def plate(self, w, h, d, r, at, mat, bevel=0.02, front=None, uvrect=(0, 0, 1, 1), hole=None):
        """Plat bucu bulat dalam satah xy. `front` ialah bahan muka atas dengan UV penuh."""
        pts = hero.outline(w / 2, h / 2, r)
        b = bmesh.new()
        uv = b.loops.layers.uv.new("UVMap")
        rings = []
        for inset, z in ((bevel, -d / 2), (0, -d / 2 + bevel), (0, d / 2 - bevel), (bevel, d / 2)):
            o = hero.outline(w / 2 - inset, h / 2 - inset, max(r - inset, 0.001))
            rings.append([b.verts.new((x, y, z)) for x, y in o])
        n = len(pts)
        for a, c in zip(rings, rings[1:]):
            for i in range(n):
                b.faces.new((a[i], a[(i + 1) % n], c[(i + 1) % n], c[i]))
        b.faces.new(list(reversed(rings[0])))
        top = b.faces.new(rings[-1])
        u0, v0, u1, v1 = uvrect
        for lp in top.loops:
            x, y = lp.vert.co.x / w + 0.5, lp.vert.co.y / h + 0.5
            lp[uv].uv = (u0 + x * (u1 - u0), v0 + y * (v1 - v0))
        m = Matrix.Translation(at)
        if front:
            slot = self._slot(front)
            self.add(b, mat, m)
            self.bm.faces.ensure_lookup_table()
            self.bm.faces[-1].material_index = slot
            self.bm.faces[-1].smooth = False
        else:
            self.add(b, mat, m)
        return self

    def done(self, name, parent=None, angle=38):
        me = bpy.data.meshes.new(name)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        me.set_sharp_from_angle(angle=rad(angle))
        ob = bpy.data.objects.new(name, me)
        ob.rotation_mode = "QUATERNION"
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = parent
        return ob


def empty(name, parent=None):
    ob = bpy.data.objects.new(name, None)
    ob.rotation_mode = "QUATERNION"
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = parent
    return ob


_prev = {}


def key(ob, f, loc=None, rot=None, scale=None):
    if loc is not None:
        ob.location = loc
        ob.keyframe_insert("location", frame=f)
    if rot is not None:
        q = rot if hasattr(rot, "w") else Euler(rot).to_quaternion()
        if ob.name in _prev and _prev[ob.name].dot(q) < 0:
            q = -q
        _prev[ob.name] = q.copy()
        ob.rotation_quaternion = q
        ob.keyframe_insert("rotation_quaternion", frame=f)
    if scale is not None:
        ob.scale = scale if hasattr(scale, "__len__") else (scale,) * 3
        ob.keyframe_insert("scale", frame=f)


def frames():
    return range(0, END + 1, 2)


def mat(name, tone, rough=0.5, metal=0.0, coat=0.0, tex=None):
    m = hero.material(name, rough, tex, None if tex else (tone, tone, tone, 1), coat)
    m.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = metal
    m.use_backface_culling = True
    return m


def image(draw, w, h, name):
    path = f"/tmp/{name}.png"
    draw(w, h).save(path)
    img = bpy.data.images.load(path)
    img.name = name
    return img


# ---------- telefon: tertutup, kemudian terbuka berlapis ----------


def phone():
    root = empty("root")
    W, H, R = 2.3, 4.72, 0.36
    glass = mat("glass", 0.012, 0.12, coat=0.6)
    shell = mat("shell", 0.045, 0.32, 0.6)
    steel = mat("steel", 0.55, 0.3, 1.0)
    pcb = mat("pcb", 0.022, 0.5)
    chip = mat("chip", 0.008, 0.42)
    light = mat("light", 0.72, 0.5)
    screen = mat("screen", 1, 0.25, tex=image(textures.job_screen, 700, 1436, "job-screen"))

    front = empty("l-front", root)
    k = Kit()
    k.plate(W, H, 0.07, R, (0, 0, 0), glass, 0.025)
    k.plate(W - 0.13, H - 0.13, 0.012, R - 0.06, (0, 0, 0.036), glass, 0.004, front=screen)
    k.cyl(0.055, 0.012, (0, H / 2 - 0.2, 0.046), glass, 20)
    k.done("front", front)

    panel = empty("l-panel", root)
    k = Kit()
    k.plate(W - 0.1, H - 0.1, 0.05, R - 0.05, (0, 0, 0), light, 0.015)
    k.plate(W - 0.3, H - 1.2, 0.03, 0.1, (0, 0.2, 0.035), steel, 0.01)
    k.box((0.7, 0.9, 0.03), (0.2, -1.75, 0.04), pcb, 0.01)
    k.box((0.24, 0.5, 0.05), (0.55, -1.55, 0.06), chip, 0.015)
    k.done("panel", panel)

    mid = empty("l-mid", root)
    k = Kit()
    # rangka: empat sisi, lantai dan tulang
    k.plate(W, H, 0.06, R, (0, 0, -0.1), steel, 0.02)
    o = hero.outline(W / 2, H / 2, R)
    i_ = hero.outline(W / 2 - 0.09, H / 2 - 0.09, R - 0.09)
    b = bmesh.new()
    n = len(o)
    rings = [[b.verts.new((x, y, z)) for x, y in pts] for pts, z in ((o, -0.12), (o, 0.12), (i_, 0.12), (i_, -0.12))]
    for a, c in zip(rings, rings[1:] + rings[:1]):
        for j in range(n):
            b.faces.new((a[j], a[(j + 1) % n], c[(j + 1) % n], c[j]))
    k.add(b, shell)
    for y in (0.55, 0.95):
        k.box((0.05, 0.3, 0.09), (W / 2 + 0.015, y, 0), shell, 0.02)
    k.box((W - 0.2, 0.05, 0.16), (0, 0.62, 0), steel, 0.01)
    k.box((W - 0.2, 0.05, 0.16), (0, -1.75, 0), steel, 0.01)
    for x, y in ((-0.85, -2.05), (0.85, -2.05), (-0.95, 0.75), (0.95, 0.75), (-0.95, 2.05), (0.95, 2.05)):
        k.cyl(0.055, 0.1, (x, y, 0.02), steel, 12, bevel=0.012)
    k.box((0.95, 0.3, 0.14), (0.25, -2.02, 0), chip, 0.03)
    k.box((0.42, 0.3, 0.12), (-0.55, -2.02, 0), light, 0.03)
    k.done("mid", mid)

    board = empty("l-board", root)
    k = Kit()
    k.box((1.02, 1.42, 0.05), (-0.48, 1.42, 0), pcb, 0.015)
    k.box((0.9, 0.46, 0.05), (0.42, 0.95, 0), pcb, 0.015)
    k.box((0.5, 0.5, 0.09), (-0.55, 1.62, 0.06), chip, 0.02)
    k.box((0.34, 0.3, 0.07), (-0.2, 1.08, 0.055), steel, 0.015)
    k.box((0.3, 0.42, 0.07), (-0.78, 1.02, 0.055), steel, 0.015)
    k.box((0.42, 0.26, 0.07), (0.45, 0.96, 0.055), chip, 0.015)
    random.seed(7)
    for _ in range(26):
        x, y = random.uniform(-0.92, -0.05), random.uniform(0.8, 2.05)
        if abs(x + 0.55) < 0.32 and abs(y - 1.62) < 0.32:
            continue
        s = random.choice((0.04, 0.055, 0.075))
        k.box((s, s * 1.6, 0.035), (x, y, 0.045), light if random.random() < 0.4 else steel, 0)
    k.box((0.8, 0.86, 0.1), (0.52, 1.72, 0), chip, 0.05)
    for x, y in ((0.32, 1.9), (0.72, 1.9), (0.52, 1.53)):
        k.cyl(0.18, 0.12, (x, y, -0.05), steel, 28, bevel=0.015)
        k.cyl(0.12, 0.13, (x, y, -0.055), glass, 24, bevel=0.015)
    k.box((0.16, 1.5, 0.018), (0.98, 0.1, 0), pcb, 0)
    k.done("board", board)

    rear = empty("l-rear", root)
    k = Kit()
    k.plate(W, H, 0.09, R, (0, 0, 0), shell, 0.035)
    k.plate(1.06, 1.14, 0.09, 0.26, (0.5, 1.68, -0.05), glass, 0.025)
    for x, y in ((0.32, 1.9), (0.72, 1.9), (0.52, 1.5)):
        k.cyl(0.19, 0.08, (x, y, -0.11), steel, 28, bevel=0.015)
    for r in (0.62, 0.5, 0.38):
        b = bmesh.new()
        prev = None
        ring0 = None
        N, M = 48, 6
        for a in range(N):
            ca, sa = math.cos(2 * math.pi * a / N), math.sin(2 * math.pi * a / N)
            ring = [b.verts.new(((r + 0.035 * math.cos(2 * math.pi * q / M)) * ca, (r + 0.035 * math.cos(2 * math.pi * q / M)) * sa - 0.5, 0.05 + 0.02 * math.sin(2 * math.pi * q / M))) for q in range(M)]
            if prev:
                for q in range(M):
                    b.faces.new((prev[q], ring[q], ring[(q + 1) % M], prev[(q + 1) % M]))
            else:
                ring0 = ring
            prev = ring
        for q in range(M):
            b.faces.new((prev[q], ring0[q], ring0[(q + 1) % M], prev[(q + 1) % M]))
        k.add(b, steel)
    k.done("rear", rear)

    core = empty("core", root)
    # [nod, tinggi tertutup, tinggi terbuka, mula]
    layers = [(front, 0.17, 2.35, 8), (panel, 0.11, 1.45, 11), (core, 0.02, 0.62, 14), (board, 0.02, 0.62, 14), (mid, 0, -0.5, 16), (rear, -0.17, -1.6, 10)]
    q0 = Euler((rad(82), 0, rad(-16))).to_quaternion()
    q1 = Euler((rad(40), rad(4), rad(-36))).to_quaternion()
    for f in frames():
        t = seg(f, 0, 50)
        key(root, f, (0, 0, -0.25 * t), q0.slerp(q1, t), 1.2 - 0.3 * t)
        for ob, z0, z1, a in layers:
            u = seg(f, a, a + 44)
            loc = Vector((0, 0, z0 + (z1 - z0) * u))
            if ob is core:
                loc += Vector((-0.12, -0.56, 0.1 * u))
                key(ob, f, loc, (0, 0, 0), (1.62, 2.2, 0.16 + 0.1 * u))
            else:
                key(ob, f, loc, (0, 0, 0))


# ---------- bouquet bata ----------


def bouquet():
    root = empty("root")
    white = mat("white", 0.78, 0.34, coat=0.15)
    grey = mat("grey", 0.3, 0.4, coat=0.15)
    black = mat("black", 0.02, 0.36, coat=0.15)
    leaf = mat("leaf", 0.05, 0.42, coat=0.1)
    paper = mat("wrap", 0.36, 0.85)
    ribbon = mat("ribbon", 0.012, 0.4)
    for m in (paper, ribbon):
        m.use_backface_culling = False

    def stud(k, at, m, r=0.095, rot=None):
        v = Vector((0, 0, 0.035))
        if rot:
            v.rotate(Euler(rot))
        k.cyl(r, 0.07, Vector(at) + v, m, 14, rot=rot, bevel=0.012)

    def daisy(name, s, m, centre, petals=8):
        """Kelopak plat bata, muka bunga menghadap +z."""
        k = Kit()
        for ring, (n, r, tilt, ln) in enumerate(((petals, 0.62, 0.32, 0.62), (petals, 0.46, 0.75, 0.44))):
            for i in range(n):
                a = 2 * math.pi * (i + 0.5 * ring) / n
                mt = Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((r * s, 0, (0.02 + 0.12 * ring) * s)) @ Matrix.Rotation(-tilt, 4, "Y")
                b = bmesh.new()
                bmesh.ops.create_cube(b, size=1)
                bmesh.ops.scale(b, vec=(ln * s, 0.36 * s, 0.13 * s), verts=b.verts)
                bmesh.ops.bevel(b, geom=b.edges[:], offset=0.022 * s, segments=2, profile=0.5, affect="EDGES")
                k.add(b, m, mt)
                b = bmesh.new()
                bmesh.ops.create_cone(b, cap_ends=True, segments=14, radius1=0.1 * s, radius2=0.1 * s, depth=0.07 * s)
                k.add(b, m, mt @ Matrix.Translation((0.13 * s, 0, 0.095 * s)))
        k.cyl(0.34 * s, 0.2 * s, (0, 0, 0.0), black, 20, bevel=0.03)
        if centre:
            k.cyl(0.27 * s, 0.24 * s, (0, 0, 0.16 * s), centre, 20, bevel=0.03)
            for i in range(5):
                a = 2 * math.pi * i / 5
                stud(k, (0.15 * s * math.cos(a), 0.15 * s * math.sin(a), 0.27 * s), centre, 0.055 * s)
        k.cyl(0.06, 2.6, (0, 0, -1.35), leaf, 8)
        return k.done(name, root)

    def rose(name, s, m):
        """Bata bertindih, setiap tingkat pusing sedikit."""
        k = Kit()
        for lv, (r, h, n, tilt) in enumerate(((0.5, 0.5, 5, 0.42), (0.34, 0.58, 4, 0.2), (0.17, 0.6, 3, 0.06))):
            for i in range(n):
                a = 2 * math.pi * i / n + lv * 0.6
                mt = Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((r * s, 0, (0.18 + lv * 0.12) * s)) @ Matrix.Rotation(tilt, 4, "Y")
                b = bmesh.new()
                bmesh.ops.create_cube(b, size=1)
                bmesh.ops.scale(b, vec=(0.13 * s, (0.62 - lv * 0.16) * s, h * s), verts=b.verts)
                bmesh.ops.bevel(b, geom=b.edges[:], offset=0.03 * s, segments=2, profile=0.5, affect="EDGES")
                k.add(b, m, mt)
        k.box((0.2 * s, 0.2 * s, 0.6 * s), (0, 0, 0.46 * s), m, 0.03)
        stud(k, (0, 0, 0.76 * s), m, 0.07 * s)
        k.cyl(0.42 * s, 0.14 * s, (0, 0, -0.08 * s), leaf, 16, bevel=0.03)
        k.cyl(0.06, 2.4, (0, 0, -1.3), leaf, 8)
        return k.done(name, root)

    def spike(name, m, n=8):
        k = Kit()
        for i in range(n):
            r = 0.17 * (1 - 0.55 * i / n)
            k.cyl(r, 0.13, (0, 0, i * 0.19), m, 14, r2=r * 0.72, bevel=0.012)
            for j in range(3):
                a = i * 0.9 + j * 2.094
                k.box((0.15, 0.1, 0.1), (r * 1.1 * math.cos(a), r * 1.1 * math.sin(a), i * 0.19 + 0.03), m, 0.02, (0, 0, a))
        k.cyl(0.05, 2.6, (0, 0, -1.3), leaf, 8)
        return k.done(name, root)

    def frond(name, m):
        k = Kit()
        k.box((0.09, 0.07, 1.7), (0, 0, 0.1), m, 0.02)
        for i in range(6):
            w = 0.5 * math.sin(math.pi * (i + 1.2) / 7.6)
            for sgn in (-1, 1):
                k.box((w, 0.06, 0.15), (sgn * w * 0.48, 0, -0.45 + i * 0.26), m, 0.02, (0, -sgn * 0.6, 0))
        return k.done(name, root)

    # kepala bunga: (objek, tempat akhir, arah condong)
    main = daisy("f-main", 1.28, white, None, 8)
    heads = [
        (main, (0.02, -0.98, 1.02), (1.0, 0, 0.0)),
        (daisy("f-daisy2", 0.86, grey, black, 7), (-1.12, -0.42, 1.42), (0.75, -0.42, 0)),
        (daisy("f-daisy3", 0.8, white, black, 7), (0.98, 0.1, 2.3), (0.62, 0.3, 0)),
        (rose("f-rose1", 0.98, white), (-0.42, 0.05, 2.22), (0.5, -0.16, 0)),
        (rose("f-rose2", 0.92, black), (1.18, -0.52, 1.32), (0.62, 0.45, 0)),
        (rose("f-rose3", 0.74, grey), (0.36, 0.35, 2.95), (0.3, 0.08, 0)),
        (spike("f-spike1", black), (-1.12, 0.3, 2.3), (0.1, -0.42, 0)),
        (spike("f-spike2", grey), (1.68, 0.35, 2.05), (0.1, 0.52, 0)),
        (spike("f-spike3", white, 7), (-0.5, 0.6, 2.95), (0, -0.16, 0)),
        (frond("f-leaf1", leaf), (-1.75, 0.05, 1.75), (0.15, -0.72, 0.2)),
        (frond("f-leaf2", leaf), (1.62, -0.1, 2.75), (0.05, 0.4, -0.2)),
        (frond("f-leaf3", leaf), (-0.02, 0.75, 3.2), (0, 0.0, 0)),
    ]

    def sheet(name, a0, a1, top, r0, r1, flare, z0=-2.55):
        """Kertas balut: kon terbuka dengan bucu, dilipat ke depan."""
        k = Kit()
        b = bmesh.new()
        N, M = 30, 12
        g = []
        for j in range(M + 1):
            v = j / M
            row = []
            for i in range(N + 1):
                u = i / N
                a = rad(a0 + (a1 - a0) * u)
                peak = top(u)
                z = z0 + (peak - z0) * v
                h = (z - z0) / 4.2
                r = r0 + (r1 - r0) * h ** 1.15 + flare * max(0, v - 0.75) ** 2 * 6
                r += 0.035 * math.sin(u * 17) * h
                row.append(b.verts.new((r * math.sin(a), -r * math.cos(a) * 0.86, z)))
            g.append(row)
        for j in range(M):
            for i in range(N):
                b.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        k.add(b, paper)
        ob = k.done(name, root, 60)
        md = ob.modifiers.new("tebal", "SOLIDIFY")
        md.thickness = 0.035
        md.offset = 1
        return ob

    rear = sheet("wrap-rear", 62, 298, lambda u: 1.2 + 1.9 * math.sin(math.pi * u) ** 0.8, 0.42, 2.0, 0.12)
    left = sheet("wrap-left", -118, 42, lambda u: 1.75 - 2.0 * u ** 1.4, 0.44, 1.98, 0.16)
    right = sheet("wrap-right", -40, 120, lambda u: -0.25 + 2.0 * (u ** 0.75), 0.52, 2.12, 0.2)

    bow = Kit()
    bow.cyl(0.66, 0.26, (0, 0, -1.72), ribbon, 32, r2=0.76, bevel=0.03)
    bow.box((0.26, 0.18, 0.26), (0.05, -0.72, -1.7), ribbon, 0.06)
    for sgn in (-1, 1):
        b = bmesh.new()
        N = 18
        rows = []
        for i in range(N + 1):
            a = 2 * math.pi * i / N
            x, z = 0.42 * (1 - math.cos(a)) * 0.95, 0.2 * math.sin(a)
            rows.append([b.verts.new((sgn * x + 0.05, -0.76 + y - 0.08 * x, -1.7 + z + 0.1 * x)) for y in (-0.1, 0.1)])
        for p, q in zip(rows, rows[1:]):
            b.faces.new((p[0], p[1], q[1], q[0]))
        bow.add(b, ribbon)
        b = bmesh.new()
        rows = []
        for i in range(9):
            t = i / 8
            rows.append([b.verts.new((sgn * (0.06 + 0.55 * t) + 0.05 + w, -0.8 - 0.1 * math.sin(t * 5), -1.75 - 1.0 * t + (0.12 * sgn * w if t == 1 else 0))) for w in (-0.1, 0.1)])
        for p, q in zip(rows, rows[1:]):
            b.faces.new((p[0], p[1], q[1], q[0]))
        bow.add(b, ribbon)
    bow = bow.done("bow", root, 60)
    md = bow.modifiers.new("tebal", "SOLIDIFY")
    md.thickness = 0.02

    core = empty("core", main)
    core.location = (0, 0, 0.3)
    core.scale = (0.56, 0.56, 0.42)
    for f in frames():
        t = seg(f, 0, END)
        key(root, f, (-0.05, 0, -0.42), Euler((rad(14), 0, rad(-50 + 62 * t))).to_quaternion(), 0.84)
        for i, (ob, at, lean) in enumerate(heads):
            a = 4 + (i * 5 % len(heads)) * 2.3
            u = max(0, min(1, (f - a) / 28))
            e = back(u, 1.1)
            at_v = Vector(at)
            start = Vector((at[0] * 0.12, at[1] * 0.12, -1.3 + at[2] * 0.12))
            key(ob, f, start.lerp(at_v, e), Euler((lean[0] * u, lean[1] * u, lean[2] + (1 - smooth(u)) * 2.2)).to_quaternion(), 0.22 + 0.78 * smooth(u))
        o = seg(f, 0, 30)
        key(rear, f, scale=(0.62 + 0.38 * o, 0.62 + 0.38 * o, 1))
        key(left, f, scale=(0.62 + 0.38 * o, 0.62 + 0.38 * o, 1))
        key(right, f, scale=(0.62 + 0.38 * o, 0.62 + 0.38 * o, 1))


# ---------- peta kampung ----------


def village():
    root = empty("root")
    sheet_mat = mat("map", 1, 0.85, tex=image(textures.village_map, 2048, 1240, "village-map"))
    edge = mat("map-edge", 0.7, 0.9)
    white = mat("white", 0.78, 0.55)
    roof = mat("roof", 0.03, 0.55)
    grey = mat("grey", 0.32, 0.55)
    steel = mat("steel", 0.55, 0.25, 1.0)
    black = mat("black", 0.012, 0.22, coat=0.6)
    PW, PH, N = 1.5, 3.65, 4
    # engsel: panel seterusnya duduk di hujung panel sebelumnya
    hinges, panels = [], []
    for i in range(N):
        h = empty(f"hinge-{i}", hinges[-1] if hinges else root)
        hinges.append(h)
        k = Kit()
        k.plate(PW, PH, 0.03, 0.012, (PW / 2, 0, 0), edge, 0.004, front=sheet_mat, uvrect=(i / N, 0, (i + 1) / N, 1))
        panels.append(k.done(f"panel-{i}", h))

    def house(k, x, y, s, a, dark):
        w, l, h = 0.3 * s, 0.4 * s, 0.22 * s
        m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, "Z")
        b = bmesh.new()
        bmesh.ops.create_cube(b, size=1)
        bmesh.ops.scale(b, vec=(w, l, h), verts=b.verts)
        bmesh.ops.bevel(b, geom=b.edges[:], offset=0.01, segments=1, affect="EDGES")
        k.add(b, grey if dark else white, m @ Matrix.Translation((0, 0, h / 2)))
        b = bmesh.new()
        o, r = 0.035, 0.17 * s
        X, Y = w / 2 + o, l / 2 + o
        v = [b.verts.new(p) for p in ((-X, -Y, 0), (X, -Y, 0), (X, Y, 0), (-X, Y, 0), (0, -Y, r), (0, Y, r))]
        for q in ((0, 1, 4), (2, 3, 5), (1, 2, 5, 4), (3, 0, 4, 5), (3, 2, 1, 0)):
            b.faces.new([v[j] for j in q])
        k.add(b, roof, m @ Matrix.Translation((0, 0, h - 0.004)))

    groups = []
    for i in range(N):
        k = Kit()
        for hx, hy, hs, ha, dark in textures.HOUSES:
            x = hx * PW * N
            if int(x // PW) == i:
                house(k, x - i * PW, (0.5 - hy) * PH, hs, -ha, dark)
        groups.append(k.done(f"houses-{i}", hinges[i]))

    def pin(name, i, x, y, h, head=True):
        g = empty(name, hinges[i])
        k = Kit()
        k.cyl(0.03, h, (0, 0, h / 2), steel, 10)
        if head:
            k.ball(0.17, (0, 0, h + 0.1), black)
        k.done(name + "-body", g)
        return g, Vector((x, y, 0.01))

    pins = [pin("pin-a", 0, 0.92, 0.72, 0.72), pin("pin-b", 1, 0.3, -1.05, 0.62), pin("pin-c", 3, 0.75, 0.9, 0.72), pin("pin-d", 3, 0.42, -0.95, 0.62)]
    lead = pin("pin-core", 2, 0.5, 0.12, 1.0, False)
    pins.append(lead)
    core = empty("core", lead[0])
    core.location = (0, 0, 1.2)
    core.scale = (0.46,) * 3

    fold = 0.24
    for f in frames():
        t = seg(f, 0, 44)
        # pusing atas meja dulu, kemudian condong ke kamera
        u = seg(f, 0, END)
        q = Euler((rad(30 + 18 * u), 0, 0)).to_quaternion() @ Euler((0, 0, rad(-50 + 30 * u))).to_quaternion()
        width = PW * (1 + (N - 1) * t)
        off = Vector((-width / 2, 0, 0))
        off.rotate(q)
        key(root, f, off * 0.93 + Vector((0.0, 0, -0.85)), q, 0.93)
        for i, h in enumerate(hinges):
            sgn = -1 if i % 2 == 0 else 1
            closed = -sgn * (math.pi - 0.05)
            opened = -sgn * fold * 2
            if i == 0:
                key(h, f, (0, 0, 0), (0, -fold * t, 0))
            else:
                u = seg(f, 2 + i * 4, 30 + i * 4)
                key(h, f, (PW, 0, 0.035 * (1 - u) * (1 if i % 2 else -1)), (0, closed * (1 - u) + opened * u, 0))
            s = back(max(0, min(1, (f - 26 - i * 4) / 16)), 1.2)
            key(groups[i], f, scale=(max(s, 0.01),) * 3 if s < 0.01 else (1, 1, max(s, 0.01)))
        for i, (g, at) in enumerate(pins):
            u = max(0, min(1, (f - 34 - i * 2.6) / 14))
            e = u * u * (3 - 2 * u)
            key(g, f, at + Vector((0, 0, 2.6 * (1 - e))), (0.12 * (1 - e), 0, 0), max(0.001, min(1, u * 4)))


# ---------- penutup: 26 kiub balik jadi satu blok ----------


def outro():
    root = empty("root")
    black = hero.material("block", 0.34, color=(0.011, 0.011, 0.011, 1))
    me = None
    grid = [(x, y, z) for z in (1, 0, -1) for y in (-1, 0, 1) for x in (-1, 0, 1) if (x, y, z) != (0, 0, 0)]
    random.seed(5)
    random.shuffle(grid)
    obs = []
    for i, g in enumerate(grid):
        if me is None:
            ob = Kit().box((1, 1, 1), (0, 0, 0), black, 0.055, segs=3).done(f"cube-{i:02d}", root)
            me = ob.data
        else:
            ob = bpy.data.objects.new(f"cube-{i:02d}", me)
            ob.rotation_mode = "QUATERNION"
            bpy.context.scene.collection.objects.link(ob)
            ob.parent = root
        a = i * 2.39996 + 0.4
        r = 5.2 + 3.4 * random.random()
        spot = Vector((math.cos(a) * r * 1.25, random.uniform(-2.5, 2.5), math.sin(a) * r * 0.85))
        rot = Euler([random.uniform(-2.4, 2.4) for _ in range(3)]).to_quaternion()
        obs.append((ob, spot, rot, Vector(g) * hero.GAP, i))
    core = empty("core", root)
    for f in frames():
        key(root, f, (0, 0, 0), hero.BLOCK_Q0.slerp(hero.BLOCK_Q1, seg(f, 0, END)))
        for ob, p, q, g, i in obs:
            a = i / 26 * 20
            u = seg(f, a, a + 38)
            key(ob, f, p.lerp(g, u), q.slerp(Euler((0, 0, 0)).to_quaternion(), u), 0.55 + 0.45 * u)
        key(core, f, (0, 0, 0), (0, 0, 0), 0.9 + 0.12 * seg(f, 0, 50))


BUILD = {"phone": phone, "bouquet": bouquet, "map": village, "outro": outro}


def build(name):
    s = hero.reset()
    s.frame_end = END
    _prev.clear()
    BUILD[name]()
    return s


def camera(s):
    cam = bpy.data.cameras.new("cam")
    cam.sensor_fit = "VERTICAL"
    cam.angle = rad(26)
    ob = bpy.data.objects.new("cam", cam)
    ob.location = (0, -14.8, 0)
    ob.rotation_euler = (rad(90), 0, 0)
    s.collection.objects.link(ob)
    s.camera = ob


def still(name, size, frame=END):
    s = build(name)
    s.frame_set(frame)
    camera(s)
    glow = hero.material("core", 0.3, color=(1.0, 0.76, 0.05, 1))
    p = glow.node_tree.nodes["Principled BSDF"]
    p.inputs["Emission Color"].default_value = (1.0, 0.72, 0.03, 1)
    p.inputs["Emission Strength"].default_value = 0.35 if name != "outro" else 3.2
    cube = Kit().box((1, 1, 1), (0, 0, 0), glow, 0.055, segs=3).done("core-cube", bpy.data.objects["core"])
    cube.rotation_quaternion = (1, 0, 0, 0)
    dark = name == "outro"
    hero.softbox(s, "key", (-6, -8, 11), (6, 6), 1900 if dark else 1500)
    hero.softbox(s, "rim-r", (11, 3, 5), (2, 10), 1500 if dark else 700)
    hero.softbox(s, "rim-l", (-11, 5, -1), (2, 10), 900 if dark else 300)
    hero.softbox(s, "fill", (5, -14, -5), (9, 5), 260 if dark else 420)
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    v = 0.02 if dark else 0.42
    w.node_tree.nodes["Background"].inputs[0].default_value = (v, v, v, 1)
    s.render.engine = "CYCLES"
    s.cycles.samples = int(os.environ.get("SAMPLES", 64))
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = size
    s.view_settings.view_transform = "Standard"
    s.render.image_settings.color_mode = "RGBA"
    s.render.filepath = f"/tmp/work-{name}{'' if frame == END else f'-{frame}'}.png"
    bpy.ops.render.render(write_still=True)


def glb(name):
    build(name)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(HERE, f"../public/3d/{name}.glb"),
        export_format="GLB",
        export_apply=True,
        export_animations=True,
        export_animation_mode="SCENE",
        export_force_sampling=True,
        export_frame_step=2,
        export_image_format="WEBP",
        export_image_quality=84,
        export_yup=True,
    )


if __name__ == "__main__":
    if sys.argv[1] == "glb":
        glb(sys.argv[2])
    else:
        still(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1200, int(sys.argv[4]) if len(sys.argv) > 4 else END)
