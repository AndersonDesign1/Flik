"""The home page's props: a maker's tools, shelf props, witty objects and the
sample shop's best sellers. `python life.py <name> [draft]`; see studio.py."""

import random
import tempfile

from studio import *  # First: it loads bpy, which brings the next two.

import bmesh
from mathutils import Matrix
from PIL import ImageChops, ImageDraw, ImageFilter

PI = math.pi
FRONT = (PI / 2, 0, 0)
DRAFT = "draft" in sys.argv[2:]
TMP = tempfile.mkdtemp()


# Materials

def satin(c):
    return mat(c, .36)


def gloss(c):
    return mat(c, .22, coat=1)


def paper(c):
    return mat(c, .8)


def steel(c="white", rough=.24):
    return mat(c, rough, 1)


def cord(color, scale=60, strength=.35, axis="X", rough=.85):
    """Woven or ribbed cloth: ribs run along the other axis."""
    m = mat(color, rough)
    t = m.node_tree
    co, w, b = (t.nodes.new(n) for n in ("ShaderNodeTexCoord", "ShaderNodeTexWave", "ShaderNodeBump"))
    w.bands_direction = axis
    w.inputs["Scale"].default_value = scale
    b.inputs["Strength"].default_value = strength
    b.inputs["Distance"].default_value = .02
    t.links.new(co.outputs["Object"], w.inputs["Vector"])
    t.links.new(w.outputs["Fac"], b.inputs["Height"])
    t.links.new(b.outputs[0], t.nodes["Principled BSDF"].inputs["Normal"])
    return m


def print_(w, h, draw, rough=.55, coat=0.0, px=1000):
    """A printed material. `draw(d, box, dot, poly)` works in units, origin bottom left."""
    k = 2 * px / max(w, h)
    im = Image.new("RGB", (round(w * k), round(h * k)), C["paper"])
    d = ImageDraw.Draw(im)

    def at(p):
        return (p[0] * k, im.height - p[1] * k)

    class Pen:
        def box(self, x0, y0, x1, y1, c, r=0):
            a, b = at((x0, y1)), at((x1, y0))
            d.rounded_rectangle((*a, *b), r * k, C[c])

        def dot(self, x, y, r, c):
            a, b = at((x - r, y + r)), at((x + r, y - r))
            d.ellipse((*a, *b), C[c])

        def poly(self, pts, c):
            d.polygon([at(p) for p in pts], C[c])

        def line(self, pts, width, c):
            d.line([at(p) for p in pts], C[c], round(width * k), "curve")
            for p in pts:
                self.dot(*p, width / 2, c)
    draw(Pen())
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    f = os.path.join(TMP, f"{random.random()}.png")
    im.save(f)
    return picture(f, rough, coat)


# Shapes

def mesh(verts, faces, m, uv=None, flat=False):
    me = bpy.data.meshes.new("mesh")
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if uv:
        u = me.uv_layers.new()
        for loop in me.loops:
            u.data[loop.index].uv = uv[loop.vertex_index]
    o = bpy.data.objects.new("mesh", me)
    bpy.context.collection.objects.link(o)
    b = bmesh.new()
    b.from_mesh(me)
    if not uv:
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(me)
    b.free()
    return finish(o, m, smooth=not flat)


def soft(profile, r, n=6, closed=False):
    """Rounds the corners of a polyline."""
    out, k = [], len(profile)
    for i, p in enumerate(profile):
        if not closed and i in (0, k - 1):
            out.append(tuple(p))
            continue
        p, a, b = Vector(p), Vector(profile[i - 1]), Vector(profile[(i + 1) % k])
        da, db = a - p, b - p
        ra, rb = min(r, da.length * .49), min(r, db.length * .49)
        q0, q1 = p + da.normalized() * ra, p + db.normalized() * rb
        for j in range(n + 1):
            t = j / n
            out.append(tuple(q0 * (1 - t) ** 2 + p * 2 * t * (1 - t) + q1 * t * t))
    return out


def lathe(profile, m, at=(0, 0, 0), rot=(0, 0, 0), r=.02, n=128, scale=(1, 1, 1)):
    """Turns (radius, height) pairs round the Z axis, corners softened by `r`."""
    p = soft(profile, r) if r else profile
    v = [(q * math.cos(2 * PI * i / n), q * math.sin(2 * PI * i / n), z) for q, z in p for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
         for j in range(len(p) - 1) for i in range(n)]
    o = mesh(v, f, m)
    o.location, o.rotation_euler, o.scale = at, rot, scale
    return o


def wrap(r, z0, z1, m, mid=-90, arc=360, n=128, at=(0, 0, 0)):
    """A label round a can: UVs run left to right as you look at it."""
    v, uv, f = [], [], []
    for i in range(n + 1):
        t = math.radians(mid - arc / 2 + arc * i / n)
        for z in (z0, z1):
            v.append((r * math.cos(t), r * math.sin(t), z))
            uv.append((i / n, (z - z0) / (z1 - z0)))
        if i < n:
            f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    o = mesh(v, f, m, uv)
    o.location = at
    return o


def sweep(path, section, m, up=(0, 0, 1), closed=False, caps=True):
    """Runs a flat outline (side, up) along a path. `path` items may carry a scale: (point, s)."""
    pts = [(Vector(p[0]), p[1]) if len(p) == 2 else (Vector(p), 1) for p in path]
    k, n, v, f = len(pts), len(section), [], []
    for i, (p, s) in enumerate(pts):
        a = pts[i - 1][0] if closed or i else p
        b = pts[(i + 1) % k][0] if closed or i < k - 1 else p
        d = (b - a).normalized()
        side = d.cross(Vector(up)).normalized()
        top = side.cross(d)
        v += [p + side * x * s + top * y * s for x, y in section]
    for i in range(k if closed else k - 1):
        for j in range(n):
            a, b = i * n, ((i + 1) % k) * n
            f.append((a + j, a + (j + 1) % n, b + (j + 1) % n, b + j))
    if caps and not closed:
        f += [tuple(range(n)), tuple(range((k - 1) * n, k * n))]
    return mesh(v, f, m)


def arc(r, a0, a1, n=48, at=(0, 0)):
    return [(at[0] + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             at[1] + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def cut(o, *cutters):
    """Takes the cutters out of a mesh, before its bevel, so the new edges are rounded too."""
    for c in cutters:
        b = o.modifiers.new("cut", "BOOLEAN")
        b.object, b.operation, b.solver = c, "DIFFERENCE", "EXACT"
        c.hide_render = c.hide_viewport = True
        with bpy.context.temp_override(object=o):
            bpy.ops.object.modifier_move_to_index(modifier=b.name, index=0)
    return o


def melt(objects, m, voxel=.03, smooth=12):
    """Joins meshes into one skin with soft creases, like a moulding."""
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = o = objects[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    o = bpy.context.object
    r = o.modifiers.new("melt", "REMESH")
    r.mode, r.voxel_size, r.use_smooth_shade = "VOXEL", voxel, True
    s = o.modifiers.new("soften", "SMOOTH")
    s.factor, s.iterations = .5, smooth
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


def pose(objects, rot=(0, 0, 0), at=(0, 0, 0), scale=1):
    """Turns things that were built together. Works on groups too."""
    e = join([o for o in objects if o])
    e.rotation_euler, e.location, e.scale = rot, at, (scale,) * 3
    return e


def settle(name):
    """Evens out the grain that see-through glass leaves in the clear channel."""
    f = os.path.join(OUT, f"{name}.webp")
    im = Image.open(f).convert("RGBA")
    a = im.getchannel("A")
    flat = a.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MedianFilter(7))
    span = ImageChops.subtract(flat.filter(ImageFilter.MaxFilter(9)), flat.filter(ImageFilter.MinFilter(9)))
    calm = span.point(lambda v: 255 if v < 40 else 0)
    glass = ImageChops.darker(calm, flat.point(lambda v: 255 if 25 < v < 238 else 0)).filter(ImageFilter.MaxFilter(5))
    im.putalpha(Image.composite(flat.filter(ImageFilter.GaussianBlur(1.5)), a, glass.filter(ImageFilter.GaussianBlur(1))))
    im.save(f, quality=74, method=6)


def everything():
    return [o for o in bpy.context.scene.objects if not o.parent]


def frame(turn, tilt, px):
    """The studio size that leaves the cropped picture about `px` on its long side."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    a, b = math.radians(turn), math.radians(tilt)
    side = Vector((math.cos(a), math.sin(a), 0))
    up = Vector((-math.sin(a) * math.sin(b), math.cos(a) * math.sin(b), math.cos(b)))
    pts, box_ = [], []
    for o in bpy.context.scene.objects:
        if o.type in {"MESH", "CURVE", "FONT"} and not o.hide_render:
            e = o.evaluated_get(dg)
            box_ += [e.matrix_world @ Vector(c) for c in e.bound_box]
            me = e.to_mesh()
            pts += [e.matrix_world @ v.co for v in me.vertices]
            e.to_mesh_clear()
    span = Vector([max(p[i] for p in box_) - min(p[i] for p in box_) for i in range(3)]).length
    ext = max(max(p.dot(d) for p in pts) - min(p.dot(d) for p in pts) for d in (side, up))
    return px * 1.12 * span / ext / 1.15


def stand(name, turn=20, tilt=8, px=640, **k):
    """Feet on the picture's bottom edge."""
    shoot(name, turn=turn, tilt=tilt, size=frame(turn, tilt, px), pad=.003, draft=DRAFT, **k)


def fly(name, turn=20, tilt=12, px=640, **k):
    shoot(name, turn=turn, tilt=tilt, size=frame(turn, tilt, px), pad=.01, draft=DRAFT, **k)


# The maker's tools

def headphones():
    v = satin("pink")
    band = arc(1.15, 0, 180, 72) + arc(1.0, 180, 0, 72)
    shape(band, .30, m=v, bevel=.05)
    pad = satin("orange")
    # The inner band is quilted: seven fat pads.
    for i in range(7):
        a0 = 27 + i * 18
        shape(arc(.955, a0 + 4.6, a0 + 13.4, 12) + arc(.90, a0 + 13.4, a0 + 4.6, 12), .2, m=pad, bevel=.07)
    shape(arc(.99, 24, 156, 60) + arc(.92, 156, 24, 60), .2, m=satin("orange"), bevel=.02)
    for s in (-1, 1):
        box((.17, .42, .34), (s * 1.06, 0, -.08), v, .06)
        cyl(.055, .06, (s * 1.15, 0, -.08), steel(), .015, (0, PI / 2, 0))
        box((.05, .2, .5), (s * 1.06, 0, -.38), steel(), .02)
        box((.13, .32, .16), (s * 1.09, 0, -.56), v, .05)
        parts = []
        turn = (0, s * PI / 2, 0)
        parts.append(lathe([(0, .02), (.6, .02), (.64, .06), (.64, .2), (.56, .33), (.42, .36), (.4, .30), (0, .30)], v, rot=turn, r=.05))
        parts.append(lathe([(.645, .085), (.655, .1), (.655, .13), (.645, .145)], gloss("orange"), rot=turn, r=.01))
        parts.append(lathe([(.39, .29), (.39, .325), (.27, .325), (.26, .30), (.24, .30), (.23, .325), (.13, .325), (.12, .345), (0, .35)],
                           gloss("orange"), rot=turn, r=.012))
        c = mat("sun", .5)
        parts.append(lathe([(0, -.02), (.3, -.02), (.3, -.2), (.36, -.29), (.5, -.29), (.62, -.2), (.62, -.02), (.55, .03), (0, .03)], c, rot=turn, r=.12))
        parts.append(lathe([(0, -.06), (.31, -.06)], mat("orange", .9), rot=turn, r=0))
        cup = pose(parts, at=(0, 0, 0))
        cup.scale = (1, 1, 1.12)
        yoke = [(.17, .73 * math.cos(math.radians(a)), .8 * math.sin(math.radians(a))) for a in range(0, 181, 6)]
        sec = [(x * .5, y) for x, y in rounded(.15, .17, .04, 5)]
        y = sweep([(s * a, b, c) for a, b, c in yoke], [(x * 1.1, z) for x, z in sec], v, up=(1, 0, 0))
        pins = [cyl(.06, .2, (s * .17, q * .72, 0), steel(), .015, (PI / 2, 0, 0)) for q in (-1, 1)]
        pins += [cyl(.115, .13, (s * .17, q * .73, 0), v, .035, (PI / 2, 0, 0)) for q in (-1, 1)]
        pose([cup, y, *pins], rot=(0, s * -.1, s * -.12), at=(s * .98, 0, -1.5), scale=1.13)
    pose(everything(), rot=(.0, .13, 0))
    fly("headphones", turn=38, tilt=8, px=820)


def camera():
    w, y, o, k = mat("paper", .42), satin("sun"), gloss("orange"), satin("ink")
    # Shell: a paper top half on a yellow base, with a parting line between.
    shape(rounded(2.5, 1.42, .3), .86, (0, 0, 1.62), w, .06)
    shape(rounded(2.56, .9, .2), .98, (0, 0, .55), y, .06)
    box((2.44, .84, .05), (0, 0, 1.035), k, .01)
    # Yellow jaw with the photo slot
    box((1.62, .2, .46), (0, -.56, .82), y, .09)
    box((1.36, .12, .1), (0, -.63, .82), k, .03)
    # Photo, curling out of the slot
    pw, ph, n = 1.2, 1.1, 24

    def pic(p):
        class Sub:
            pass
        p.box(0, 0, pw, ph, "white")
        x0, y0, x1 = .08, .27, pw - .08
        q = 1.06
        p.box(x0, y0, x1, ph, "peach")
        p.dot(.75, .62, .23, "orange")
        W = x1 - x0
        p.poly([(x0, y0)] + [(x0 + W * i / 60, y0 + .2 + .1 * math.sin(i / 60 * 5.2 + .4)) for i in range(61)] + [(x1, y0)], "violet")
        p.poly([(x0, y0)] + [(x0 + W * i / 60, y0 + .08 + .06 * math.sin(i / 60 * 4.6 + 3.2)) for i in range(61)] + [(x1, y0)], "violet_ink")
        p.box(0, 0, pw, y0, "white")
        p.box(0, 0, x0, ph, "white")
        p.box(x1, 0, pw, ph, "white")
    path, a, pos = [], math.radians(8), Vector((0, -.56, .825))
    for i in range(n + 1):
        path.append(pos.copy())
        a2 = math.radians(8 + 72 * min(1, i / 9))
        pos += Vector((0, -math.cos(a2), -math.sin(a2))) * (.85 / n)
    vs, uv, f = [], [], []
    for i, p in enumerate(path):
        for x in (-1, 1):
            vs.append((x * pw / 2, p.y, p.z))
            uv.append(((x + 1) / 2, .92 / ph * (1 - i / n)))
        if i < n:
            f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    ph_ = mesh(vs, f, print_(pw, ph, pic, .3), uv)
    t = ph_.modifiers.new("t", "SOLIDIFY")
    t.thickness = .022
    # Lens: a stack of rings, a dark well, two pieces of glass
    at = (-.12, -.44, 1.7)
    lathe([(.0, 0), (.74, 0), (.74, .13), (.66, .16), (0, .16)], y, at, FRONT, .035)
    lathe([(.0, .1), (.63, .1), (.63, .34), (.58, .38), (.5, .38), (.5, .1)], k, at, FRONT, .02)
    for i in range(48):
        t = 2 * PI * i / 48
        box((.022, .17, .035), (at[0] + .632 * math.cos(t), at[1] - .25, at[2] + .632 * math.sin(t)), k, .006, (0, -t + PI / 2, 0))
    lathe([(.52, .3), (.52, .46), (.47, .5), (.42, .5), (.36, .3), (.36, .22), (0, .22)], w, at, FRONT, .025)
    lathe([(.425, .485), (.425, .5), (.37, .37), (.33, .33), (.27, .33), (.25, .27), (.2, .27), (0, .27)], mat("ink", .5), (at[0], at[1] - .004, at[2]), FRONT, .01)
    lathe([(.43, .49), (.445, .515), (.46, .49)], gloss("violet"), at, FRONT, .006)
    ball(.2, (at[0], at[1] - .25, at[2]), mat("violet_deep", .04, coat=1), (1, .4, 1))
    ball(.40, (at[0], at[1] - .36, at[2]), mat("white", .0, glass=1), (1, .28, 1))
    # Flash with ribs, viewfinder, shutter, light meter
    fl = (.88, -.47, 1.99)
    shape(rounded(.5, .42, .1), .1, fl, k, .03)
    shape(rounded(.38, .30, .06), .06, (fl[0], fl[1] - .06, fl[2]), mat("white", .3, glow=.25), .015)
    for i in range(6):
        cyl(.018, .29, (fl[0] - .16 + i * .064, fl[1] - .115, fl[2]), mat("paper", .15), .005, verts=20)
    cyl(.17, .12, (.88, -.5, 1.42), k, .03, FRONT)
    cyl(.135, .16, (.88, -.55, 1.42), o, .045, FRONT)
    box((.62, .5, .2), (-.75, .02, 2.42), w, .06)
    shape(rounded(.3, .11, .04), .02, (-.75, -.24, 2.425), mat("violet_ink", .05, coat=1), .012)
    cyl(.2, .1, (.8, 0, 2.4), k, .03)
    cyl(.16, .16, (.8, 0, 2.46), gloss("violet"), .04)
    # Strap lugs, screws
    for s in (-1, 1):
        box((.12, .2, .2), (s * 1.33, 0, 1.95), steel(), .04)
        ring(.11, .025, (s * 1.45, 0, 1.87), steel(), (PI / 2, 0, .4))
        cyl(.045, .03, (s * 1.12, -.56, .3), steel(), .01, FRONT)
        box((.06, .012, .014), (s * 1.12, -.578, .3), k, .002, (0, .6, 0))
    for x in (-.85, .85):
        box((.5, .7, .1), (x, 0, .05), k, .03)
    stand("camera", turn=22, tilt=9, px=820)


def pencil():
    R, k, z0, tip = .5, .38, .95, 4.05
    n = 180

    def rad(t):
        u = (t % 60) - 30
        q = R / math.cos(math.radians(u))
        return min(q, R * 1.115 - .02 * (abs(u) / 30) ** 8)
    ang = [360 * i / n for i in range(n)]

    def skin(levels, m):
        v = [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), z) for lv in levels for a, (r, z) in zip(ang, lv)]
        f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(levels) - 1) for i in range(n)]
        return mesh(v, f, m)
    edge = [(rad(a), tip - rad(a) / k) for a in ang]
    body = skin([[(rad(a) * .96, z0) for a in ang], [(rad(a), z0 + .03) for a in ang],
                 [(r, z - .03) for r, z in edge], [(r - .012, z) for r, z in edge]], gloss("sun"))
    # Two stripes near the ferrule
    for a0, a1 in ((1.06, 1.2), (1.27, 1.33)):
        skin([[(rad(a) + q, z) for a in ang] for q, z in ((-.01, a0), (.006, a0 + .01), (.006, a1 - .01), (-.01, a1))], gloss("violet"))
    skin([[(r - .012, z - .002) for r, z in edge]] + [[((r - .01) * (1 - q) + .15 * q, z * (1 - q) + (tip - .15 / k) * q) for r, z in edge] for q in (.02, .25, .5, .75, 1)],
         mat("sand", .7, bump=.15))
    lathe([(.158, tip - .16 / k), (.15, tip - .16 / k + .03), (.055, tip - .055 / k), (.03, tip - .1), (0, tip - .085)], mat("violet", .3, coat=.6), r=.03)
    st = steel(rough=.2)
    pts = [(.53, .42), (.555, .45)]
    for z in (.5, .575, .65):
        pts += [(.555, z), (.525, z + .02), (.525, z + .04), (.555, z + .06)]
    lathe(pts + [(.555, .8), (.56, .82), (.56, .93), (.545, .99), (.5, 1.0)], st, r=.012)
    for i in range(3):
        t = math.radians(-100 + i * 120)
        ball(.035, (.55 * math.cos(t), .55 * math.sin(t), .88), st)
    lathe([(0, 0), (.42, 0), (.5, .08), (.505, .5), (0, .5)], mat("pink", .62), r=.09)
    e = pose(everything(), rot=(0, .1, 0))
    e.location.z = .044
    stand("pencil", turn=14, tilt=7, px=820)


def zines():
    def book(w, d, t, cover, spine=None):
        """Lies flat; the spine faces the camera. w along x, d back along y."""
        s = [(-d / 2, 0), (d / 2, 0), (d / 2, .035), (-d / 2 + .05, .035), (-d / 2 + .05, t - .035), (d / 2, t - .035), (d / 2, t), (-d / 2, t)]
        r = soft(s, .017, 3, True)
        n = len(r)
        v = [(x, y, z) for x in (-w / 2, w / 2) for y, z in r]
        parts = [finish(mesh(v, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))], paper(cover)), None)]
        # Pages: slim sheets, each a hair different
        k = max(6, int((t - .07) / .022))
        for i in range(k):
            z = .035 + (t - .07) * (i + .5) / k
            random.seed(i + int(t * 1000))
            q = random.uniform(0, .02)
            parts.append(box((w - .05 - q, d - .07 - q, (t - .07) / k * .86), (0, .005 - q / 2, z), paper("paper" if i % 5 else "white"), .004))
        if spine:
            for x, l in spine[1]:
                parts.append(box((l, .008, t * .42), (x, -d / 2 - .001, t / 2), paper(spine[0]), .003))
        return parts
    z = 0
    for w, d, t, c, s, r, dx in ((2.3, 1.6, .34, "violet", ("sun", [(-.75, .5), (.95, .12)]), .06, 0),
                                 (2.16, 1.55, .28, "sun", ("ink", [(-.2, 1.1)]), -.1, .05),
                                 (2.2, 1.5, .36, "pink", ("orange", [(.8, .3), (.35, .3)]), .13, -.04)):
        pose(book(w, d, t, c, s), (0, 0, r), (dx, 0, z))
        z += t

    def art(p):
        W, H = 1.5, 1.98
        p.box(0, 0, W, H, "orange")
        p.poly([(0, 0)] + arc(W * .98, 90, 0, 60), "peach")
        p.poly([(0, 0)] + arc(1.05, 90, 0, 60, (0, 0)), "violet")
        p.poly([(0, 0)] + arc(.6, 90, 0, 60, (0, 0)), "sun")
        p.dot(1.08, 1.52, .27, "violet_ink")
        p.box(.14, 1.68, .55, 1.80, "paper")
    parts = book(1.8, 1.36, .3, "orange")
    c = card(1.36, 1.8, print_(1.5, 1.98, art, .5), (0, .0, .3015), (0, 0, PI / 2))
    pose(parts + [c], (0, 0, 0))
    g = c.parent
    # Stood on its short edge, leaning on the pile
    g.rotation_euler = Matrix.Rotation(.12, 3, "Z").to_4x4().to_3x3().__matmul__(
        Matrix.Rotation(-.24, 3, "X") @ Matrix.Rotation(PI / 2, 3, "X") @ Matrix.Rotation(-PI / 2, 3, "Z")).to_euler()
    g.location = (-.5, -1.2, .905)
    stand("zines", turn=24, tilt=10, px=820)


def spray():
    pk = gloss("pink")
    lathe([(0, .02), (.6, .02), (.64, .0), (.665, .03), (.665, .08), (.64, .11), (.64, 2.35), (.66, 2.37), (.665, 2.41), (.64, 2.45)], pk, r=.025)
    st = steel(rough=.2)
    lathe([(.645, 2.43), (.62, 2.47), (.5, 2.62), (.36, 2.71), (.34, 2.69), (.32, 2.70), (.30, 2.74), (.27, 2.75), (.25, 2.68), (.0, 2.68)], st, r=.03)
    lathe([(.668, .02), (.68, .05), (.668, .09), (.64, .1)], st, r=.012)
    lathe([(.14, 2.66), (.14, 2.76), (.1, 2.8), (0, 2.8)], mat("ink", .4), r=.02)
    lathe([(0, 2.78), (.17, 2.78), (.175, 2.98), (.15, 3.04), (.1, 3.02), (0, 3.02)], mat("paper", .35), r=.03)
    t = math.radians(-68)
    cyl(.045, .05, (.165 * math.cos(t), .165 * math.sin(t), 2.92), gloss("orange"), .01, (PI / 2, 0, t + PI / 2))

    W, H = 2 * PI * .645, 1.72

    def lab(p):
        p.box(0, 0, W, H, "paper")
        p.box(0, 0, W, .24, "violet")
        for i in range(26):
            p.dot(W * (i + .5) / 26, .12, .035, "sun")
        x = W / 2 + .02
        p.poly([(x + .47 * math.cos(t / 30 * PI), .98 + .46 * math.sin(t / 30 * PI)) for t in range(60)], "orange")
        p.box(0, 1.62, W, H, "violet")
        for q in (-1, 1):
            p.box(x + q * 1.25 - .3, .95, x + q * 1.25 + .3, 1.42, "sun", .06)
            for j in range(3):
                p.box(x + q * 1.25 - .3, .74 - j * .14, x + q * 1.25 + .3 - j * .12, .80 - j * .14, "ink")
    o = wrap(.648, .3, .3 + H, print_(W, H, lab, .62, px=1500), mid=-72)
    s = o.modifiers.new("t", "SOLIDIFY")
    s.thickness, s.offset = .012, 1
    # Its cap, with grip ribs
    v = satin("violet")
    at = (1.22, .2, 0)
    lathe([(.46, .0), (.5, .0), (.5, .62), (.42, .72), (0, .72)], v, at, r=.07)
    lathe([(.505, .0), (.52, .02), (.52, .09), (.5, .11)], v, at, r=.015)
    for i in range(40):
        a = 2 * PI * i / 40
        box((.03, .035, .36), (at[0] + .5 * math.cos(a), at[1] + .5 * math.sin(a), .36), v, .012, (0, 0, a))
    lathe([(0, .715), (.24, .715), (.23, .735), (0, .735)], gloss("violet_light"), at, r=.01)
    stand("spray", turn=18, tilt=9, px=820)


def rot2(pts, a, at=(0, 0), k=1):
    c, s = math.cos(a), math.sin(a)
    return [(at[0] + k * (x * c - y * s), at[1] + k * (x * s + y * c)) for x, y in pts]


def star(n, R, r, soften=.1):
    p = [((R if i % 2 == 0 else r) * math.sin(PI * i / n), (R if i % 2 == 0 else r) * math.cos(PI * i / n)) for i in range(2 * n)]
    return soft(p, soften, 6, True)


def petals(n, r, wave):
    """A flower or splat outline."""
    return [((r + wave * math.cos(n * t)) * math.sin(t), (r + wave * math.cos(n * t)) * math.cos(t)) for t in [2 * PI * i / 180 for i in range(180)]]


def grow(pts, d):
    n, out = len(pts), []
    area = sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(n))
    for i in range(n):
        t = Vector(pts[(i + 1) % n]) - Vector(pts[i - 1])
        nrm = Vector((t.y, -t.x)).normalized() * (d if area > 0 else -d)
        out.append((pts[i][0] + nrm.x, pts[i][1] + nrm.y))
    return out


# Shelf props

def stickers():
    W, H, R = 2.1, 2.7, .22
    d = Vector((1, 1)).normalized()

    def curl(x, y):
        """The top right corner rolls towards us."""
        s = Vector((x, y)).dot(d) - 1.0
        if s <= 0:
            return (x, y, 0)
        e = R * math.sin(s / R) - s
        return (x + d.x * e, y + d.y * e, R * (1 - math.cos(s / R)))
    n = 110
    v, uv, f = [], [], []
    q = .18
    for j in range(n + 1):
        y = -H / 2 + H * j / n
        c = max(0, abs(y) - (H / 2 - q))
        w = W / 2 - q + math.sqrt(max(0, q * q - c * c))
        for i in range(n + 1):
            v.append(curl(-w + 2 * w * i / n, y))
            uv.append((0, 0))
            if i < n and j < n:
                a = j * (n + 1) + i
                f.append((a, a + 1, a + n + 2, a + n + 1))
    sheet = mesh(v, f, paper("paper"), uv)
    sheet.data.materials.append(paper("violet"))
    t = sheet.modifiers.new("t", "SOLIDIFY")
    t.thickness, t.offset, t.material_offset = .025, -1, 1
    all_ = [sheet]

    def put(pts, c, x, y, a=0, z=0, tip=(0, 0), white=True, back=None):
        g = [shape(pts, .012, (0, 0, .055), gloss(c), .008, (0, 0, 0))]
        if white:
            g.append(shape(back or grow(pts, .065), .008, (0, 0, .033), mat("white", .4), .006, (0, 0, 0)))
        all_.append(pose(g, (tip[0], tip[1], a), (x, y, z)))
    put(star(5, .5, .27, .13), "sun", -.42, .72, .15)
    put(petals(6, .32, .08), "peach", .5, -.12, .2, back=petals(6, .39, .065))
    put(star(12, .13, .13), "orange", .5, -.12, 0, .02, white=False)
    ar = soft([(-.45, -.11), (.08, -.11), (.08, -.32), (.5, 0), (.08, .32), (.08, .11), (-.45, .11)], .07, 5, True)
    put(ar, "orange", -.42, -.15, .35)
    put(soft([(-.3, -.3), (.1, -.42), (.42, -.1), (.3, .32), (-.02, .16), (-.36, .3)], .2, 8, True), "leaf", .52, -.92, .2)
    bars = [rounded(.8, .2, .1, 8)] * 3
    for k in range(3):
        a = k * PI / 3 + .2
        all_.append(shape(grow(bars[k], .065), .008, (-.45, -.88, .033 + k * .001), mat("white", .4), .006, (0, 0, a)))
        all_.append(shape(bars[k], .012, (-.45, -.88, .055 + k * .003), gloss("royal"), .008, (0, 0, a)))
    # One is already half off, on its way somewhere
    put(petals(4, .3, .07), "pink", .33, .56, .5, .27, (-.42, -.42), back=petals(4, .37, .06))
    pose(all_, (PI / 2, 0, 0))
    pose(everything(), (0, -.16, 0))
    fly("stickers", turn=-24, tilt=10)


def swatches():
    cols = ["royal", "leaf", "sun", "orange", "pink", "peach", "violet"]
    n = len(cols)
    ps = []
    for i, c in enumerate(cols):
        a = math.radians(62 - 124 * i / (n - 1))
        z = i * .075
        pts = [(x, y + .98) for x, y in rounded(.66, 2.5, .16)]
        g = [shape(pts, .045, (0, 0, 0), paper("paper"), .012, (0, 0, 0))]
        top = [(x, y + 1.32) for x, y in rounded(.66, 1.82, .16)]
        g.append(shape(top, .052, (0, 0, 0), mat(c, .5), .014, (0, 0, 0)))
        for j, l in enumerate((.3, .2)):
            g.append(shape([(x - .22 + l / 2, y + .27 - j * .09) for x, y in rounded(l, .035, .015, 3)], .006, (0, 0, .034), paper("ink"), .002, (0, 0, 0)))
        if i == n - 1:
            g.append(shape([(x, y + 1.95) for x, y in rounded(.3, .3, .148)], .006, (0, 0, .038), paper("sun"), .003, (0, 0, 0)))
        ps.append(pose(g, (0, 0, a), (0, 0, z)))
    z = n * .075
    ps.append(lathe([(0, .0), (.17, 0), (.17, .03), (.13, .05), (.08, .05), (.07, .02), (0, .02)], steel(), (0, 0, z - .045), r=.02))
    ps.append(lathe([(0, -.1), (.15, -.1), (.15, -.06), (0, -.06)], steel(), r=.02))
    pose(ps, (PI / 2, 0, 0))
    pose(everything(), (.0, .1, 0))
    fly("swatches", turn=22, tilt=14)


def shades():
    o = gloss("orange")
    eye = soft([(-.62, .36), (.62, .42), (.56, -.2), (.3, -.46), (-.22, -.46), (-.5, -.22)], .3, 14, True)
    parts, lens = [], []
    for s in (-1, 1):
        e = [(s * x, y) for x, y in eye]
        if s < 0:
            e = e[::-1]
        out = grow(e, .15)
        g = [shape(out, .1, (s * .84, 0, 0), o, .05, holes=[e[::-1]])]
        # The flick at the outer top corner
        g.append(shape(soft([(s * -.3, .5), (s * .7, .5), (s * .98, .68), (s * .5, .6)], .1, 6, True), .1, (s * .84, 0, 0), o, .05))
        parts += g
        m = mat("violet", .06, glass=.25, coat=1)
        l = shape(grow(e, .02), .02, (s * .84, .02, 0), m, .02)
        lens.append(l)
    parts.append(shape(soft([(-.19, .36), (.19, .36), (.17, .1), (.1, .08), (0, .14), (-.1, .08), (-.17, .1)], .08, 6, True), .11, (0, 0, 0), o, .05))
    front = melt(parts, o, .018, 6)
    arms = []
    for s in (-1, 1):
        x = s * 1.68
        path = [(x, .06, .42), (x, .3, .43), (x, 1.0, .42), (x * .99, 1.6, .38), (x * .975, 1.9, .26), (x * .96, 2.15, .02), (x * .955, 2.25, -.14)]
        c = [Vector(p) for p in path]
        fine = []
        for i in range(len(c) - 1):
            a, b, p, q = c[max(0, i - 1)], c[min(len(c) - 1, i + 2)], c[i], c[i + 1]
            for j in range(10):
                t = j / 10
                fine.append(tuple(.5 * ((2 * p) + (q - a) * t + (2 * a - 5 * p + 4 * q - b) * t * t + (3 * p - a - 3 * q + b) * t ** 3)))
        fine.append(path[-1])
        arms.append(finish(sweep(fine, rounded(.12, .26, .05, 6), o), None, .02))
        arms.append(box((.05, .16, .16), (s * 1.61, .12, .42), steel(), .015))
        for q in (-1, 1):
            arms.append(ball(.035, (s * (1.47 + q * .055), -.106, .44), steel(), (1, .5, 1)))
    pose([front, *lens, *arms], (-.12, .1, 0))
    fly("shades", turn=26, tilt=14)


def sun():
    y, o = gloss("sun"), gloss("orange")
    lathe([(0, -.3), (.72, -.3), (.86, -.16), (.86, .16), (.72, .3), (0, .36)], y, rot=FRONT, r=.2)
    lathe([(.60, .30), (.62, .36), (.68, .36), (.70, .28)], y, rot=FRONT, r=.03)
    for i in range(12):
        a = 2 * PI * i / 12
        big = i % 2 == 0
        R = 1.24 if big else 1.18
        l, w = (.46, .185) if big else (.3, .155)
        pts = [(w * .75 * math.cos(t), -l / 2 + w * .75 * math.sin(t)) for t in [PI + PI * j / 16 for j in range(17)]] + \
              [(w * math.cos(t), l / 2 + w * math.sin(t)) for t in [PI * j / 16 for j in range(17)]]
        shape(rot2(pts, -a, (R * math.sin(a), R * math.cos(a))), .1, (0, 0, 0), y if big else o, .085)
    pose(everything(), (0, .1, 0))
    fly("sun", turn=26, tilt=12)


def vinyl():
    S = 2.4

    def art(p):
        p.box(0, 0, S, S, "royal")
        for i, c in enumerate(("paper", "orange", "sun", "royal")):
            r = 1.05 - i * .24
            p.poly([(S / 2 + r * math.cos(t), .55 + r * math.sin(t)) for t in [PI * j / 60 for j in range(61)]], c)
        p.box(0, 0, S, .55, "violet_ink")
        p.dot(2.0, 2.02, .16, "sun")
        p.box(.2, .22, .95, .30, "paper")
    k = paper("royal")
    for y in (-.05, .05):
        box((S, .03, S), (0, y, 0), k, .012)
    box((.03, .12, S), (-S / 2 + .012, 0, 0), k, .012)
    for z in (-1, 1):
        box((S, .11, .025), (0, 0, z * (S / 2 - .01)), k, .01)
    card(S - .03, S - .03, print_(S, S, art, .4), (0, -.0665, 0))
    c = (1.12, 0, .02)
    prof = [(0, .015), (.42, .015)]
    r = .46
    while r < 1.08:
        gap = .03 if int(r * 100) % 21 < 2 else .012
        prof += [(r, .012), (r + .006, .017), (r + gap, .017)]
        r += gap + .008
    prof += [(1.1, .018), (1.13, .01), (1.13, -.01), (0, -.01)]
    lathe(prof, mat("ink", .22, coat=.6), c, FRONT, 0, 200)
    lathe([(.06, .012), (.06, .024), (.40, .024), (.40, .012)], mat("orange", .5), c, FRONT, .004)
    lathe([(.19, .02), (.19, .027), (.23, .027), (.23, .02)], mat("sun", .5), c, FRONT, .002)
    lathe([(0, .0185), (.062, .0185)], mat("paper", .9), c, FRONT, 0)
    pose(everything(), (0, -.12, 0))
    fly("vinyl", turn=-22, tilt=10)


def drum():
    w = mat("paper", .4)
    shape(rounded(2.5, 3.0, .28), .42, (0, 0, 0), w, .06, (0, 0, 0))
    shape(rounded(2.56, 3.06, .3), .1, (0, 0, -.12), gloss("orange"), .04, (0, 0, 0))
    k = mat("ink", .5)
    shape(rounded(2.22, 2.16, .16), .02, (0, -.29, .265), k, .02, (0, 0, 0))
    pads = ["violet", "pink", "sun", "orange", "sun", "orange", "violet_light", "pink",
            "pink", "royal", "orange", "sun", "orange", "sun", "pink", "violet"]
    for i, c in enumerate(pads):
        x, y = -.795 + (i % 4) * .53, .505 - (i // 4) * .53
        down = i == 9
        shape(rounded(.38, .38, .06), .1, (x, y, .3 if down else .36), mat(c, .5, glow=.5 if down else 0), .045, (0, 0, 0))
    # A dot screen and two knobs
    shape(rounded(.92, .38, .07), .03, (-.6, 1.14, .27), k, .02, (0, 0, 0))
    for i, h in enumerate((1, 3, 2, 4, 2, 3, 1, 2)):
        for j in range(h):
            box((.06, .045, .02), (-.93 + i * .095, 1.02 + j * .075, .305), mat("sun", .4, glow=.6), .008)
    for x, c, a in ((.28, "violet", .6), (.83, "orange", -.7)):
        lathe([(0, 0), (.25, 0), (.25, .04), (0, .04)], k, (x, 1.14, .255), r=.015)
        lathe([(0, 0), (.21, 0), (.185, .27), (.15, .3), (0, .28)], gloss(c), (x, 1.14, .28), r=.04)
        for i in range(18):
            t = 2 * PI * i / 18
            box((.03, .03, .18), (x + .2 * math.cos(t), 1.14 + .2 * math.sin(t), .4), gloss(c), .012, (0, 0, t))
        box((.04, .15, .03), (x + .09 * math.sin(a), 1.14 + .09 * math.cos(a), .575), mat("paper", .4), .01, (0, 0, -a))
    for x in (-.6, 0):
        cyl(.05, .12, (x, 1.54, .02), steel(), .01, FRONT)
    pose(everything(), (0, 0, .1))
    fly("drum", turn=24, tilt=44)


def mug():
    v, w = gloss("violet"), gloss("paper")
    lathe([(0, .0), (.62, 0), (.72, .1), (.76, .4), (.76, 1.36), (.79, 1.4)], v, r=.07)
    lathe([(.775, 1.36), (.81, 1.38), (.82, 1.43), (.78, 1.46), (.74, 1.42), (.72, 1.36), (.72, .3), (0, .3)], w, r=.03)
    lathe([(0, 1.16), (.7, 1.16), (.725, 1.175)], mat("#4b2413", .12, coat=1), r=.02)
    path = [(.7, 0, 1.12), (.95, 0, 1.17), (1.18, 0, 1.08), (1.27, 0, .82), (1.18, 0, .54), (.95, 0, .36), (.71, 0, .32)]
    h = tube(path, .085, v)
    h.scale = (1, 1.5, 1)
    # White flecks, as enamel has
    random.seed(5)
    for i in range(46):
        t, z = random.uniform(PI, 2 * PI), random.uniform(.16, 1.3)
        r = random.uniform(.008, .024)
        q = .752 - max(0, .4 - z) * .13
        ball(r, (q * math.cos(t), q * math.sin(t), z), w, (1, 1, 1))
    s = steel(rough=.18)
    a = Vector((.1, .1, .75))
    b = Vector((-.62, -.02, 2.2))
    d = b - a
    tube([a, a + d * .45, a + d * .6 + Vector((.01, 0, 0)), a + d * .85, b + Vector((.0, 0, .02))], .035, s)
    e = ball(.13, b, s, (.75, .35, 1.35))
    e.rotation_euler = (0, math.atan2(d.x, d.z), 0)
    pose(everything(), (0, -.08, 0))
    fly("mug", turn=22, tilt=26)


def lamp():
    o, st = gloss("orange"), steel()
    lathe([(0, 0), (.72, 0), (.76, .05), (.74, .13), (.6, .18), (.16, .22), (.13, .34), (0, .34)], o, r=.05)
    cyl(.09, .07, (-.42, -.32, .185), gloss("violet"), .025)
    p = [Vector((0, 0, .3)), Vector((-.62, 0, 1.45)), Vector((.35, 0, 2.35))]
    for a, b in zip(p, p[1:]):
        d = (b - a).normalized()
        side = Vector((d.z, 0, -d.x)) * .055
        for q in (-1, 1):
            tube([a + side * q, (a + b) / 2 + side * q, b + side * q], .036, st)
    for q in p:
        cyl(.13, .2, q, gloss("violet"), .03, FRONT)
        cyl(.07, .25, q, st, .02, FRONT)
    # A spring along the lower arm
    a, b = p[0].lerp(p[1], .18), p[0].lerp(p[1], .62)
    d = (b - a)
    u, w = Vector((0, 1, 0)), d.normalized().cross(Vector((0, 1, 0)))
    tube([a + d * i / 80 + (u * math.cos(i * .9) + w * math.sin(i * .9)) * .1 + Vector((0, -.12, 0)) for i in range(81)], .014, st)
    prof = [(.0, .5), (.14, .5), (.17, .46), (.17, .28), (.22, .22), (.66, -.42), (.69, -.44), (.70, -.40)]
    s = [lathe([(0, .52), (.14, .52), (.18, .46), (.18, .26), (.3, .14), (.68, -.4), (.72, -.42), (.72, -.46), (.68, -.46)], o, r=.05),
         lathe([(.685, -.455), (.26, .1), (0, .14)], mat("paper", .5), r=.04),
         ball(.2, (0, 0, -.2), mat("sun", .4, glow=2.4)), cyl(.1, .2, (0, 0, .03), st, .02)]
    r = Matrix.Rotation(-.5, 3, "Y") @ Matrix.Rotation(-.72, 3, "X")
    pose(s, r.to_euler(), p[2] - r @ Vector((0, 0, .42)))
    # Flex, wandering off
    tube([(.6, .35, .06), (.95, .5, .05), (1.2, .2, .05), (1.5, .35, .05), (1.62, .1, .05)], .03, satin("violet"))
    fly("lamp", turn=18, tilt=9)


def block(letter, face, name, turn, size, w, h, roll=0.0):
    """A piece of wood type: a grained block with a fat lacquered letter on it."""
    m = mat("sand", .62)
    t = m.node_tree
    N = t.nodes
    co, mp, nz, rp, bu = (N.new(x) for x in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeValToRGB", "ShaderNodeBump"))
    mp.inputs["Scale"].default_value = (9, 9, .8)
    nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = 2.2, 4
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .38, .62
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = rgb("#a8743f"), rgb("#c89a63")
    bu.inputs["Strength"].default_value = .12
    b = N["Principled BSDF"]
    for x, y in ((co.outputs["Object"], mp.inputs[0]), (mp.outputs[0], nz.inputs["Vector"]), (nz.outputs[0], rp.inputs[0]),
                 (rp.outputs[0], b.inputs["Base Color"]), (nz.outputs[0], bu.inputs["Height"]), (bu.outputs[0], b.inputs["Normal"])):
        t.links.new(x, y)
    o = box((w, .8, h), (0, .4, 0), m, .035)
    nick = cyl(.09, w * 1.2, (0, .5, -h / 2), rot=(0, PI / 2, 0))
    nick2 = cyl(.09, w * 1.2, (0, .22, -h / 2), rot=(0, PI / 2, 0))
    cut(o, nick, nick2)
    for q, mm, y, e in ((0, m, -.05, .05), (1, gloss(face), -.17, .055)):
        l = words(letter, size, (0, y, 0), mm, depth=e)
        l.data.bevel_depth, l.data.bevel_resolution = .028, 5
        l.data.offset = .02 if q == 0 else 0
        l.data.resolution_u = 24
        bpy.context.view_layer.update()
        c = [Vector(p) for p in l.bound_box]
        l.location.x -= (min(p.x for p in c) + max(p.x for p in c)) / 2
        l.location.z -= (min(p.y for p in c) + max(p.y for p in c)) / 2
    pose(everything(), (0, roll, 0))
    fly(name, turn=turn, tilt=12)


def amp():
    block("&", "pink", "amp", 30, 2.55, 2.4, 2.4, .1)


def glyph():
    block("g", "royal", "glyph", -28, 2.75, 1.85, 2.45, -.08)


def see_through(c, alpha, rough=.03):
    """Glass that lets the page show through."""
    m = mat(c, rough, coat=1)
    m.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = alpha
    return m


def curve(path, n=14):
    """A smooth line through the points, as many points."""
    c, out = [Vector(p) for p in path], []
    for i in range(len(c) - 1):
        a, b, p, q = c[max(0, i - 1)], c[min(len(c) - 1, i + 2)], c[i], c[i + 1]
        out += [tuple(.5 * (2 * p + (q - a) * t + (2 * a - 5 * p + 4 * q - b) * t * t + (3 * p - a - 3 * q + b) * t ** 3))
                for t in [j / n for j in range(n)]]
    return out + [tuple(c[-1])]


# Witty objects

def piggy():
    m = gloss("pink")
    ps = [ball(1, (0, 0, 1.2), None, (1.12, .92, .92)), ball(.62, (.72, 0, 1.22), None, (1, .95, .95))]
    ps.append(lathe([(0, 0), (.36, 0), (.36, .34), (0, .34)], m, (1.1, 0, 1.14), (0, PI / 2 + .05, 0), r=.1))
    for x in (-.58, .56):
        for y in (-.42, .42):
            ps.append(lathe([(0, 0), (.2, 0), (.25, .6), (0, .7)], m, (x, y, .02), r=.07))
    body = melt(ps, m, .03, 14)
    for s in (-1, 1):
        # Ears: fat folded triangles
        e = shape(soft([(-.25, 0), (.25, 0), (.06, .5), (-.04, .5)], .16, 8, True), .05, m=m, bevel=.06)
        e.location, e.rotation_euler = (.62, s * .46, 1.74), (PI / 2 - s * .45, .35, PI / 2 - .2 * s)
        e2 = ball(.055, (1.46, s * .13, 1.17), mat("#d987ae", .4), (.35, 1, 1.5))
    tube([(-1.08 - .02 * i - i * .014, .13 * math.sin(i * .62), 1.32 + .13 * math.cos(i * .62)) for i in range(17)], .05, m)
    # Slot and coin
    sweep([(x, 0, 1.2 + .92 * math.sqrt(1 - (x / 1.12) ** 2) + .004) for x in [-.56 + .88 * i / 24 for i in range(25)]],
          rounded(.17, .03, .012, 3), mat("ink", .5))
    y = gloss("sun")
    c = [lathe([(0, -.05), (.36, -.05), (.36, .05), (0, .05)], y, rot=FRONT, r=.02)]
    for q in (-1, 1):
        c.append(ring(.31, .03, (0, q * .05, 0), y, FRONT))
    c.append(shape(star(5, .2, .1, .05), .02, (0, -.055, 0), gloss("orange"), .01))
    pose(c, (0, .3, 0), (-.12, 0, 2.27))
    stand("piggy", turn=30, tilt=9)


def boomerang():
    w = curve([(-1.25, 0, -.95), (-1.05, 0, -.5), (-.62, 0, .3), (-.3, 0, .72), (0, 0, .84), (.3, 0, .72), (.62, 0, .3), (1.05, 0, -.5), (1.25, 0, -.95)], 16)
    n = len(w) - 1

    def width(t):
        e = min(t, 1 - t)
        return (.62 + .38 * math.sin(min(1, e * 2) * PI / 2)) * min(1, math.sqrt(1 - (1 - min(1, e / .075)) ** 2) + .02)

    def sec(g):
        return [((.33 + g) * math.cos(a) * abs(math.cos(a)) ** -.25, (.085 + g) * math.sin(a) * abs(math.sin(a)) ** -.1)
                for a in [2 * PI * (i + .5) / 48 for i in range(48)]]
    path = [(p, width(i / n)) for i, p in enumerate(w)]
    sweep(path, sec(0), mat("#d9a86c", .35, coat=.8), up=(0, 1, 0))
    for a, b, c in ((.0, .11, "orange"), (.15, .19, "violet_light"), (.23, .27, "violet_light"), (.43, .57, "violet"), (.385, .41, "orange"), (.59, .615, "orange"),
                    (.73, .77, "violet_light"), (.81, .85, "violet_light"), (.89, 1.0, "orange")):
        sweep(path[round(a * n):round(b * n) + 1], sec(.006), gloss(c), up=(0, 1, 0))
    pose(everything(), (0, -.5, 0))
    fly("boomerang", turn=28, tilt=20)


def door():
    def arch(w, h, n=40):
        """Width and full height, feet at zero."""
        return [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(PI * i / n), h - w / 2 + w / 2 * math.sin(PI * i / n)) for i in range(n + 1)]
    fr, v, y = satin("paper"), gloss("violet"), gloss("sun")
    z = .16
    shape(arch(1.66, 2.75), .34, (0, 0, z), fr, .04, holes=[arch(1.26, 2.52)[::-1]])
    shape(arch(1.24, 2.5), .1, (0, .02, z), v, .015)
    # Fanlight
    c = (0, -.05, z + 1.87)
    fan = [(.5 * math.cos(PI * i / 40), .5 * math.sin(PI * i / 40)) for i in range(41)]
    shape(fan, .02, c, mat("sun", .15, coat=1, glow=.5), .01)
    ring_ = [(.53 * math.cos(PI * i / 40), .53 * math.sin(PI * i / 40)) for i in range(41)] + [(.46 * math.cos(PI * i / 40), .46 * math.sin(PI * i / 40)) for i in range(40, -1, -1)]
    shape(ring_, .05, (0, -.06, z + 1.87), fr, .015)
    box((1.1, .08, .07), (0, -.06, z + 1.865), fr, .02)
    for a in (45, 90, 135):
        t = math.radians(a)
        box((.5, .06, .045), (.25 * math.cos(t), -.06, z + 1.87 + .25 * math.sin(t)), fr, .015, (0, -t, 0))
    # Panels: a raised moulding round a sunk field
    for x in (-1, 1):
        for pz, h in ((1.36, .62), (.42, .46)):
            o = rounded(.42, h, .05)
            shape(o, .03, (x * .29, -.045, z + pz), v, .022, holes=[rounded(.32, h - .1, .03)[::-1]])
            shape(rounded(.22, h - .2, .03), .02, (x * .29, -.04, z + pz), v, .02)
    # Letter slot, and the post has just been
    st = y
    shape(rounded(.52, .15, .04), .03, (0, -.045, z + .86), st, .015)
    box((.4, .03, .05), (0, -.07, z + .86), mat("ink", .6), .01)
    box((.36, .34, .022), (0, -.2, z + .855), paper("paper"), .006, (.22, 0, .03))
    ball(.085, (.5, -.15, z + .98), y)
    lathe([(0, 0), (.09, 0), (.05, .03), (.035, .08), (0, .08)], y, (.5, -.055, z + .98), FRONT, r=.01)
    # Step and doormat
    box((2.0, 1.1, .16), (0, -.3, .08), mat("peach", .6), .035)
    shape(rounded(1.1, .5, .06), .03, (0, -.52, .19), cord("orange", 14, .8), .02, (0, 0, 0))
    for q in (-1, 1):
        for i in range(12):
            box((.035, .07, .03), (-.5 + i * .091, -.52 + q * .29, .18), paper("sun"), .01)
    stand("door", turn=24, tilt=10)


def toolbox():
    o, st = gloss("orange"), steel()
    W, D, H, t = 2.3, 1.05, .95, .06
    for y in (-1, 1):
        box((W, t, H), (0, y * (D - t) / 2, H / 2 + .06), o, .025)
    for x in (-1, 1):
        box((t, D, H), (x * (W - t) / 2, 0, H / 2 + .06), o, .025)
        box((.3, D * .9, .09), (x * .85, 0, .045), mat("ink", .6), .02)
        # Pressed corner plates
        box((.16, .02, .16), (x * (W / 2 - .12), -D / 2 - .004, .2), st, .01)
        cyl(.03, .03, (x * (W / 2 - .12), -D / 2 - .015, .2), st, .008, FRONT)
    box((W, D, t), (0, 0, .1), mat("ink", .6), 0)
    ring_ = shape(rounded(W + .05, D + .05, .05), .03, (0, 0, H + .05), o, .02, (0, 0, 0), holes=[rounded(W - .12, D - .12, .03)[::-1]])
    shape(rounded(1.2, .3, .08), .012, (0, -D / 2 - .004, .58), paper("paper"), .006)
    for i, c in enumerate(("violet", "pink", "sun", "royal")):
        cyl(.07, .02, (-.36 + i * .24, -D / 2 - .016, .58), mat(c, .5), .005, FRONT)
    # Lid, thrown open
    L = [box((W, t, D * .8), (0, 0, D * .4), o, .025)]
    L += [box((t, .3, D * .8), (x * (W - t) / 2, -.13, D * .4), o, .025) for x in (-1, 1)]
    L.append(box((W, .3, t), (0, -.13, D * .8 - t / 2), o, .025))
    hd = sweep(curve([(-.45, 0, D * .8), (-.42, 0, D * .8 + .2), (0, 0, D * .8 + .27), (.42, 0, D * .8 + .2), (.45, 0, D * .8)]), rounded(.1, .13, .04, 5), satin("violet"), up=(0, 1, 0))
    L.append(hd)
    pose(L, (-.38, 0, 0), (0, D / 2, H + .08))
    for x in (-.75, .75):
        box((.2, .05, .26), (x, -D / 2 - .03, H - .04), st, .015)
        box((.13, .04, .1), (x, -D / 2 - .06, H + .01), st, .015)
    # Brush
    b = [sweep([((0, 0, z), s) for z, s in ((-.8, .8), (-.4, 1), (0, .85), (.25, .62), (.45, .9))], rounded(.17, .13, .06, 6), gloss("violet"), up=(0, 1, 0)),
         box((.34, .16, .22), (0, 0, .54), st, .02), box((.36, .17, .03), (0, 0, .49), st, .01), box((.36, .17, .03), (0, 0, .6), st, .01),
         finish(sweep([((0, 0, .62), 1), ((0, 0, .85), 1.1), ((0, 0, 1.02), .98), ((0, 0, 1.12), .6)], rounded(.32, .14, .05, 5), cord("peach", 30, .9), up=(0, 1, 0)), None),
         finish(sweep([((0, 0, .95), 1.10), ((0, 0, 1.04), .99), ((0, 0, 1.135), .58)], rounded(.32, .14, .05, 5), gloss("pink"), up=(0, 1, 0)), None)]
    pose(b, (.1, -.2, .2), (-.8, .05, 1.0), 1.15)
    # Ruler
    R = [box((.3, .035, 1.9), (0, 0, 0), satin("sun"), .012)]
    for i in range(18):
        w = .15 if i % 4 == 0 else .08
        R.append(box((w, .01, .016), (-.148 + w / 2, -.018, .9 - i * .055), mat("ink", .6), .002))
    R.append(cyl(.05, .05, (.05, 0, .84), mat("ink", .6), .005, FRONT))
    pose(R, (-.05, .1, 0), (-.2, .15, 1.15))
    # Tape
    c = satin("paper")
    T = [shape(rounded(1.0, .64, .07), .12, (0, 0, 0), c, .03), shape(rounded(.86, .36, .05), .01, (0, -.092, .06), mat("royal", .5), .006),
         shape(rounded(.46, .16, .078), .01, (0, -.104, .05), mat("ink", .4), .004)]
    for x in (-.15, .15):
        T += [lathe([(.03, 0), (.06, 0), (.06, .02), (.03, .02)], mat("white", .4), (x, -.106, .05), FRONT, r=.004)]
    T.append(shape([(-.3, -.32), (.3, -.32), (.25, -.18), (-.25, -.18)], .02, (0, -.09, 0), c, .008))
    pose(T, (.12, .3, .1), (.42, -.12, 1.12))
    # Pencil
    pc = [sweep([(0, 0, -.8), (0, 0, .5)], [(.1 * math.cos(PI * i / 3), .1 * math.sin(PI * i / 3)) for i in range(6)], gloss("pink"), up=(0, 1, 0)),
          lathe([(.098, .5), (.03, .72)], mat("sand", .7), r=0), lathe([(.032, .71), (0, .8)], mat("violet", .4), r=0)]
    pose(pc, (.0, .22, 0), (.93, .1, 1.1), 1.2)
    stand("toolbox", turn=20, tilt=10)


def megaphone():
    p, w, o = gloss("pink"), gloss("paper"), gloss("orange")
    g = [lathe([(.2, -1.1), (.24, -1.05), (.24, -.5), (.3, -.3), (.42, .1), (.6, .5), (.9, .92), (.94, .94)], p, r=.12),
         lathe([(.9, .90), (.98, .9), (1.0, .96), (.98, 1.02), (.9, 1.0), (.58, .55), (.3, .1), (0, 0)], w, r=.05),
         ring(.98, .065, (0, 0, .97), p),
         lathe([(.24, -.98), (.29, -.98), (.29, -.78), (.24, -.78)], o, r=.02),
         lathe([(0, -1.1), (.2, -1.1), (.26, -1.25), (.3, -1.27), (.3, -1.33), (.18, -1.33), (0, -1.2)], w, r=.03),
         lathe([(.42, .02), (.45, .04), (.55, .24), (.53, .3)], w, r=.02),
         lathe([(0, .05), (.2, .1), (.2, .3), (.12, .42), (0, .44)], o, r=.05)]
    # Grip under the barrel; the barrel's axis is Z, "down" is X here
    g.append(finish(sweep([((.18, 0, -.5), 1.1), ((.5, 0, -.56), 1), ((.95, 0, -.7), 1.1), ((1.02, 0, -.72), .9)], rounded(.22, .3, .1, 8), w, up=(0, 0, 1)), None))
    g.append(box((.2, .1, .1), (.42, 0, -.32), o, .035, (0, -.3, 0)))
    pose(g, (0, 1.32, 0))
    pose(everything(), (0, 0, PI))
    fly("megaphone", turn=-38, tilt=6)


def plug():
    b, k, st, y = gloss("blue"), gloss("royal"), steel(), gloss("sun")
    a = [lathe([(0, 0), (.5, 0), (.56, .06), (.56, .34), (.5, .5), (.3, .92), (.22, 1.0), (0, 1.0)], b, r=.1),
         lathe([(.55, .1), (.59, .12), (.59, .26), (.55, .28)], k, r=.02)]
    for i in range(4):
        a.append(lathe([(.1, 1 + i * .1), (.2 - i * .02, 1 + i * .1), (.2 - i * .02, 1.07 + i * .1), (.1, 1.07 + i * .1)], k, r=.02))
    for x in (-.2, .2):
        a.append(cyl(.075, .5, (x, 0, -.22), st, .03))
    a.append(tube(curve([(0, 0, 1.35), (0, 0, 1.5), (.1, 0, 1.75), (.42, 0, 1.88), (.68, 0, 1.66), (.52, -.1, 1.4), (.24, -.18, 1.52), (.22, -.2, 1.85), (.4, -.2, 2.1)], 5), .075, y))
    s = [lathe([(0, -.66), (.62, -.66), (.62, -.2), (.56, -.02), (.46, 0), (.44, -.14), (0, -.14)], b, r=.05),
         lathe([(.6, -.5), (.65, -.48), (.65, -.32), (.6, -.3)], k, r=.02)]
    for x in (-.2, .2):
        s.append(cyl(.1, .03, (x, 0, -.14), mat("ink", .7), .004))
    s.append(lathe([(0, -.95), (.18, -.95), (.24, -.66), (0, -.66)], k, r=.03))
    s.append(tube(curve([(0, 0, -.9), (0, 0, -1.15), (-.1, 0, -1.3), (-.35, 0, -1.4)], 5), .075, y))
    pose(a, at=(0, 0, .8))
    pose(everything(), (0, .85, 0))
    pose(everything(), (.12, 0, 0))
    fly("plug", turn=16, tilt=12)


def magnifier():
    y, o = gloss("sun"), gloss("orange")
    lathe([(.82, -.12), (1.04, -.12), (1.06, 0), (1.04, .12), (.82, .12), (.80, 0), (.82, -.12)], y, rot=FRONT, r=.07)
    lathe([(0, .11), (.45, .09), (.81, .02)], see_through("blue", .38), rot=FRONT, r=0)
    # A window's worth of light on the glass
    hi = arc(.62, 118, 162, 20) + arc(.5, 162, 118, 20)
    shape(soft(hi, .05, 4, True), .004, (0, -.1, 0), see_through("white", .85), .012)
    hi = arc(.62, 100, 108, 6) + arc(.5, 108, 100, 6)
    shape(soft(hi, .05, 4, True), .004, (0, -.1, 0), see_through("white", .85), .012)
    d = (0, PI, 0)
    lathe([(0, 1.0), (.13, 1.0), (.13, 1.22), (0, 1.22)], steel(), rot=d, r=.02)
    lathe([(0, 1.18), (.19, 1.18), (.21, 1.24), (.17, 1.5), (.22, 1.9), (.23, 2.25), (.15, 2.42), (0, 2.45)], o, rot=d, r=.1)
    lathe([(.18, 1.2), (.225, 1.22), (.225, 1.32), (.18, 1.34)], y, rot=d, r=.02)
    pose(everything(), (0, -.72, 0))
    fly("magnifier", turn=22, tilt=10, samples=140)
    settle("magnifier")


def keyring():
    ring(.62, .055, (0, 0, .25), steel(), FRONT)
    kinds = [("violet_light", .62, -.12, lambda: petals(5, .4, .06), (.0, .1, .22)),
             ("orange", .05, .0, lambda: rounded(.86, .78, .24), (.0, .22, .08)),
             ("pink", -.55, .12, lambda: petals(1, .42, 0), (.14, .0, .2))]
    for c, a, y, bow, teeth in kinds:
        m = gloss(c)
        hole = [(.14 * math.cos(-t), .15 + .14 * math.sin(-t)) for t in [2 * PI * i / 40 for i in range(40)]]
        g = [shape(bow(), .1, (0, 0, 0), m, .055, holes=[hole])]
        prof = [(-.12, -.3), (-.12, -1.42), (0, -1.55), (.12, -1.42)]
        z = -1.36
        for t in teeth:
            prof += [(.12, z), (.14 + t, z), (.14 + t, z + .15), (.12, z + .17)] if t else [(.12, z + .1)]
            z += .23
        prof += [(.12, -.3)]
        g.append(shape(soft(prof, .035, 4, True), .06, (0, 0, 0), m, .045))
        g.append(box((.05, .02, .85), (-.04, -.076, -.82), m, .008))
        # Hangs from the ring by its hole
        R = Matrix.Rotation(a, 3, "Y")
        p = Vector((-.62 * math.sin(a), 0, .25 - .62 * math.cos(a)))
        pose(g, (0, a, 0), p - R @ Vector((0, 0, .24)) + Vector((0, y * 1.6, 0)))
    pose(everything(), (0, .12, 0))
    fly("keyring", turn=20, tilt=12)


def gift():
    o = gloss("orange")

    def carton(z, w, d, h, c, lid):
        box((w, d, h), (0, 0, z + h / 2), paper(c), .03)
        box((w + .09, d + .09, .24), (0, 0, z + h - .06), paper(lid), .03)
        return z + h + .06
    z = carton(0, 1.6, 1.4, .95, "pink", "pink")
    top = carton(z, 1.6, 1.4, .72, "sun", "sun")
    e = .062
    for w, d, x in ((.26, 1.4, 0), (1.6, .26, 1)):
        for q in (-1, 1):
            at = (0, q * (.7 + e), top / 2) if not x else (q * (.8 + e), 0, top / 2)
            box((.26, .03, top + .03) if not x else (.03, .26, top + .03), at, o, .012)
        box((w if not x else w + 2 * e + .02, d + 2 * e + .02 if not x else d, .03), (0, 0, top + .008), o, .012)
    sec = rounded(.28, .04, .018, 4)
    for s in (-1, 1):
        p = curve([(0, 0, .06), (s * .3, 0, .3), (s * .72, 0, .46), (s * .88, 0, .22), (s * .62, 0, .06), (s * .25, 0, .08), (0, 0, .1)], 10)
        g = [sweep([(q, .7 + .5 * min(1, 2.4 * min(i, len(p) - 1 - i) / len(p))) for i, q in enumerate(p)], rounded(.045, .34, .02, 4), o, up=(0, 1, 0))]
        g += [sweep(curve([(0, 0, .08), (s * .3, -.24, .1), (s * .5, -.6, .05), (s * .62, -.8, -.12), (s * .66, -.84, -.42)], 10), sec, o, up=(0, .6, .8))]
        pose(g, (0, 0, -.25), (0, 0, top + .02))
    ball(.17, (0, -.03, top + .15), o, (1.05, .95, .85))
    stand("gift", turn=26, tilt=10)


def letter():
    w, h = 2.7, 1.8
    p = mat("paper", .7)
    shape(rounded(w, h, .06), .07, (0, 0, 0), p, .02)
    # Side and bottom flaps, then the top one, each its own sheet
    f = mat("white", .7)
    shape(soft([(-w / 2 + .02, -h / 2 + .02), (w / 2 - .02, -h / 2 + .02), (.1, .12), (-.1, .12)], .09, 6, True), .014, (0, -.068, 0), p, .008)
    top = shape(soft([(-w / 2 + .01, h / 2 - .01), (-.12, -.3), (.12, -.3), (w / 2 - .01, h / 2 - .01)], .12, 8, True), .02, (0, -.10, 0), f, .012)
    top.rotation_euler = (PI / 2 - .012, 0, 0)
    v = mat("violet", .28, coat=1)
    random.seed(3)
    blob = [((.36 + .022 * math.sin(3 * t + 1) + .016 * math.sin(5 * t)) * math.cos(t), (.36 + .022 * math.sin(3 * t + 1) + .016 * math.sin(5 * t)) * math.sin(t))
            for t in [2 * PI * i / 90 for i in range(90)]]
    shape(blob, .03, (0, -.15, -.24), v, .05)
    ring(.27, .03, (0, -.215, -.24), v, FRONT)
    shape(star(5, .17, .085, .04), .02, (0, -.215, -.24), v, .018)
    pose(everything(), (0, -.14, 0))
    fly("letter", turn=-22, tilt=14)


# The sample shop's best sellers

def candle():
    st = steel()
    lathe([(0, .16), (.72, .16), (.72, 1.42), (.66, 1.44), (.2, 1.40), (0, 1.40)], mat("paper", .5), r=.05)
    lathe([(0, .0), (.76, .0), (.80, .06), (.80, 1.86), (.78, 1.9), (.75, 1.86), (.74, .12), (0, .1)], see_through("blue", .3), r=.03)
    ring(.775, .03, (0, 0, 1.88), see_through("white", .75))
    lathe([(0, .0), (.77, .0), (.80, .04), (.79, .1), (0, .1)], see_through("blue", .5), r=.03)
    W, H = 2 * PI * .81 * .62, .86

    def lab(p):
        p.box(0, 0, W, H, "royal")
        for j, c in enumerate(("paper", "blue", "paper")):
            y = .56 - j * .15
            p.line([(W * i / 200, y + .07 * math.sin(i / 200 * PI * 9)) for i in range(201)], .05, c)
        p.dot(W * .5, .73, .06, "sun")
    l = wrap(.808, .42, .42 + H, print_(W, H, lab, .6), mid=-76, arc=223)
    t = l.modifiers.new("t", "SOLIDIFY")
    t.thickness, t.offset = .014, 1
    tube([(0, 0, 1.38), (.01, 0, 1.55), (.03, 0, 1.66)], .025, mat("ink", .8))
    prof = [(0, 0), (.11, .05), (.175, .18), (.15, .33), (.07, .48), (0, .6)]
    lathe(prof, mat("sun", .5, glow=1.6), (.02, 0, 1.58), r=.08)
    lathe([(q * .5, z * .5) for q, z in prof], mat("paper", .5, glow=1.6), (.02, -.11, 1.6), r=.04)
    stand("candle", turn=16, tilt=9, samples=140)
    settle("candle")


def tote():
    W, D, H = 1.9, .8, 2.05

    def art(p):
        p.box(0, 0, 2.4, 2.4, "sand")
        c = (1.2, 1.02)
        for i in range(8):
            t = 2 * PI * i / 8
            p.dot(c[0] + .4 * math.cos(t), c[1] + .4 * math.sin(t), .235, "orange")
        p.dot(*c, .42, "orange")
        p.dot(*c, .23, "sun")
    m = print_(2.4, 2.4, art, .9)
    t = m.node_tree
    n, u = t.nodes.new("ShaderNodeTexChecker"), t.nodes.new("ShaderNodeBump")
    co = t.nodes.new("ShaderNodeTexCoord")
    n.inputs["Scale"].default_value = 70
    u.inputs["Strength"].default_value = .25
    u.inputs["Distance"].default_value = .01
    t.links.new(co.outputs["Object"], n.inputs["Vector"])
    t.links.new(n.outputs["Fac"], u.inputs["Height"])
    t.links.new(u.outputs[0], t.nodes["Principled BSDF"].inputs["Normal"])
    lv, N = 60, 240
    v, uv, f = [], [], []

    def at(i, j, out=0.0):
        z = j / lv
        w = W * (.94 + .06 * z) + out * 2
        d = D * (1 - .5 * z ** 1.6) + .10 * math.sin(PI * z) + out * 2
        a = 2 * PI * i / N
        e = .34 + .25 * z
        x = w / 2 * math.copysign(abs(math.cos(a)) ** e, math.cos(a))
        y = d / 2 * math.copysign(abs(math.sin(a)) ** e, math.sin(a))
        # Soft folds, deeper near the foot and the corners
        k = .022 * math.sin(x * 7 + z * 5) * (1 - z * .6) + .018 * math.sin(z * 13 + x * 3) * abs(x) / (w / 2)
        y += math.copysign(k, y) * min(1, abs(y) / .1)
        x += .02 * math.sin(z * 9 + 1) * math.cos(a)
        return x, y, .02 + H * z + .03 * math.cos(x * 2.4) * z
    for j in range(lv + 1):
        for i in range(N):
            x, y, z = at(i, j)
            v.append((x, y, z))
            uv.append(((x + 1.2) / 2.4, z / 2.4) if y < 0 else ((x + 1.2) / 2.4, .02))
            if j < lv:
                f.append((j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i))
    f.append(tuple(range(N)))
    b = mesh(v, f, m, uv)
    s = b.modifiers.new("t", "SOLIDIFY")
    s.thickness, s.offset = .03, -1
    # Hem
    c = paper("sand")
    hem = [at(i, lv, .008) for i in range(N)]
    sweep([(x, y, z - .06) for x, y, z in hem], rounded(.03, .17, .014, 3), c, closed=True)
    for q in (-1, 1):
        y = q * D * .27
        p = curve([(-.46, y, H - .26), (-.45, y, H + .05), (-.36, y * .8, H + .55), (0, y * .6, H + .86 + q * .05), (.36, y * .8, H + .55), (.45, y, H + .05), (.46, y, H - .26)], 12)
        # A flat strap: wide across x and z, thin in y
        sweep(p, rounded(.19, .045, .018, 3), paper("orange"), up=(0, 1, 0))
        if q < 0:
            for x in (-.455, .455):
                for a in (-1, 1):
                    box((.16, .012, .014), (x, y - .03, H - .16), paper("paper"), .004, (0, a * .75, 0))
    stand("tote", turn=20, tilt=8)


def cap():
    A, B, Hh = 1.0, 1.14, .98
    g = cord("leaf", 9, .9)

    def dome(a, e, out=0.0):
        """Angle round, angle up; a slightly squared crown."""
        r = math.cos(e) ** .82
        return Vector(((A + out) * r * math.cos(a), (B + out) * r * math.sin(a), .1 + (Hh + out) * math.sin(e) ** .92))
    n, k = 160, 60
    v = [dome(2 * PI * i / n, max(1e-4, PI / 2 * j / k * .9999)) for j in range(k + 1) for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k) for i in range(n)]
    mesh(v, f, g)
    dk = mat("leaf", .7)
    sweep([dome(2 * PI * i / 120, .03, .004) for i in range(120)], rounded(.05, .12, .02, 4), dk, closed=True)
    for i in range(6):
        a = PI / 6 + i * PI / 3
        for q in (-.022, .022):
            tube([dome(a + q / max(.2, math.cos(e)), e, .002) for e in [PI / 2 * j / 14 * .96 + .04 for j in range(14)]], .009, mat("sun", .7))
        a += PI / 6
        p = dome(a, .95, .006)
        o = lathe([(.028, 0), (.05, 0), (.05, .014), (.028, .014)], mat("sun", .6), r=.006)
        o.location = p
        o.rotation_euler = (p - Vector((0, 0, .1))).to_track_quat("Z", "Y").to_euler()
    ball(.085, (0, 0, .1 + Hh), dk, (1, 1, .6))
    # Peak
    v, f, N, K = [], [], 80, 24
    lo, hi = math.radians(-90 - 62), math.radians(-90 + 62)
    for j in range(K + 1):
        for i in range(N + 1):
            t = i / N
            a = lo + (hi - lo) * t
            q = dome(a, .02)
            reach = .98 * math.sin(PI * t) ** .55
            s = j / K
            y = q.y - reach * s
            x = q.x * (1 + .10 * s * math.sin(PI * t))
            v.append((x, y, .13 - .20 * x * x * (.35 + .65 * s) - .02 * s + .06 * s * (1 - s)))
            if i < N and j < K:
                f.append((j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i))
    p = mesh(v, f, g)
    t = p.modifiers.new("t", "SOLIDIFY")
    t.thickness, t.offset = .06, 0
    b = p.modifiers.new("b", "BEVEL")
    b.width, b.segments, b.limit_method = .025, 4, "ANGLE"
    for s in (.35, .55, .75):
        j = round(s * K)
        tube([Vector(v[j * (N + 1) + i]) + Vector((0, 0, .032)) for i in range(4, N - 3, 3)], .008, mat("sun", .7))
    # An embroidered star, raised and following the crown
    pts, R = star(5, .37, .2, .07), 14
    vs, fs, M = [], [], len(pts)
    cz = .62
    for j in range(R + 1):
        s = j / R
        for x, z in pts:
            x, z = x * s, z * s + cz
            sn = min(1, max(0, (z - .1) / Hh)) ** (1 / .92)
            r = max(1e-3, (1 - sn * sn) ** .41)
            y = -B * math.sqrt(max(0, r * r - (x / A) ** 2))
            nr = Vector((x / A ** 2, y / B ** 2, (z - .1) / Hh ** 2)).normalized()
            vs.append(Vector((x, y, z)) + nr * .062 * (1 - s ** 6) ** .5)
            if j < R:
                i = len(vs) - 1 - j * M
                fs.append((j * M + i, j * M + (i + 1) % M, (j + 1) * M + (i + 1) % M, (j + 1) * M + i))
    mesh(vs, fs, cord("sun", 26, .5, "DIAGONAL", .5))
    e = pose(everything())
    e.location.z = .1
    stand("cap", turn=26, tilt=10)


def jig(w, h, tabs, k=.17):
    """A jigsaw piece: `tabs` for right, top, left, bottom, each 1 out, -1 in, 0 flat."""
    out, c = [], [(w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2), (-w / 2, -h / 2)]
    for i, t in enumerate(tabs):
        a, b = Vector(c[i]), Vector(c[(i + 1) % 4])
        d = (b - a).normalized()
        nr, L = Vector((d.y, -d.x)), (b - a).length
        out.append(tuple(a))
        if t:
            m = (a + b) / 2
            for j in range(25):
                q = math.radians(-55 + 290 * j / 24)
                u, vv = -k * math.cos(q), k * (.75 + math.sin(q))
                out.append(tuple(m + d * u * 1.0 + nr * vv * t))
    return soft(out, .03, 4, True)


def puzzle():
    W, H, D = 2.3, 1.9, .5

    def art(p):
        p.box(0, 0, W, H, "peach")
        p.dot(1.45, 1.12, .44, "sun")

        def hill(h, a, f, o, c):
            p.poly([(0, 0)] + [(W * i / 80, h + a * math.sin(i / 80 * f + o)) for i in range(81)] + [(W, 0)], c)
        hill(.88, .22, 4.6, .3, "pink")
        hill(.62, .2, 5.2, 2.4, "orange")
        hill(.36, .15, 4.4, .2, "violet")
        hill(.13, .09, 5, 2.2, "leaf")
        nx, ny = 5, 4
        a, b = W / nx, H / ny
        for i in range(nx):
            for j in range(ny):
                x, y = (i + .5) * a, (j + .5) * b
                t = [(1 if (i + j) % 2 else -1) if i < nx - 1 else 0, (1 if (i * 3 + j) % 2 else -1) if j < ny - 1 else 0, 0, 0]
                pts = [(x + u, y + v) for u, v in jig(a, b, t, .062)]
                keep = [q for q in pts if q[0] > x + a / 2 - .13 and i < nx - 1]
                if i < nx - 1:
                    p.line(keep[:-1] if len(keep) > 2 else keep, .011, "paper")
                keep = [q for q in pts if q[1] > y + b / 2 - .13 and j < ny - 1 and abs(q[0] - x) <= a / 2 + .001]
                if len(keep) > 2:
                    p.line(sorted(keep, key=pts.index), .011, "paper")
    box((W - .05, .3, H - .05), (0, .3, H / 2), paper("violet"), .02)
    box((W, .34, H), (0, 0, H / 2), paper("royal"), .025)
    card(W - .04, H - .04, print_(W, H, art, .45), (0, -.1715, H / 2))
    for tabs, c, at, rot, k in (((1, -1, 1, -1), "orange", (-.62, -.62, .335), (-.28, .1, .25), 1), ((-1, 1, -1, 1), "sun", (.52, -.72, .40), (-.3, .0, -.2), 1)):
        pts = jig(.56, .56, tabs, .11)
        g = [shape(pts, .07, (0, 0, 0), paper("sand"), .015), shape(pts, .02, (0, -.05, 0), gloss(c), .012)]
        pose(g, rot, at, k)
    stand("puzzle", turn=20, tilt=9)


# The last shelf

def printed(c):
    """Plastic from a 3D printer: fine level layers you can just see."""
    return cord(c, 7, .55, "Z", .42)


def robot():
    y, o, w, k = printed("sun"), printed("orange"), mat("paper", .35), gloss("ink")
    # Feet and legs
    for s in (-1, 1):
        box((.56, .78, .3), (s * .36, -.06, .15), o, .1)
        cyl(.16, .4, (s * .36, 0, .42), mat("paper", .5), .02)
        for z in (.36, .46, .56):
            ring(.16, .035, (s * .36, 0, z), mat("paper", .5))
    # Body, with a dial, two keys and a vent
    box((1.44, .98, 1.16), (0, 0, 1.18), y, .17)
    shape(rounded(.98, .62, .12), .05, (0, -.5, 1.24), w, .025)
    lathe([(0, 0), (.19, 0), (.17, .1), (0, .1)], gloss("orange"), (-.24, -.54, 1.24), FRONT, r=.03)
    box((.04, .03, .13), (-.21, -.645, 1.29), w, .01, (0, .5, 0))
    for i, c in enumerate(("royal", "leaf")):
        cyl(.075, .1, (.12 + i * .21, -.56, 1.36), gloss(c), .025, FRONT)
    for i in range(3):
        box((.3, .03, .035), (.225, -.55, 1.18 - i * .075), k, .012)
    for x in (-.58, .58):
        for z in (.76, 1.6):
            cyl(.04, .03, (x, -.485, z), steel(), .01, FRONT)
    # Neck and head
    cyl(.24, .24, (0, 0, 1.84), mat("paper", .5), .03)
    g = [box((1.52, 1.0, 1.0), (0, 0, .5), y, .2),
         shape(rounded(1.2, .66, .24), .06, (0, -.5, .5), w, .035)]
    for s in (-1, 1):
        g.append(cyl(.17, .07, (s * .28, -.57, .52), k, .03, FRONT))
        g.append(ball(.05, (s * .28 - .05, -.605, .58), mat("white", .3), (1, .4, 1)))
        g.append(cyl(.2, .16, (s * .8, 0, .5), o, .05, (0, PI / 2, 0)))
        g.append(cyl(.1, .1, (s * .9, 0, .5), steel(), .03, (0, PI / 2, 0)))
    g += [cyl(.13, .1, (0, 0, 1.02), o, .03), cyl(.035, .36, (0, 0, 1.2), steel(), .01), ball(.13, (0, 0, 1.44), gloss("orange"))]
    pose(g, (0, .07, -.12), (0, 0, 1.92))
    # Arms: one down, one up to say hello
    for s, turn in ((-1, .18), (1, -2.5)):
        a = [ball(.24, (0, 0, 0), o), cyl(.125, .5, (0, 0, -.34), mat("paper", .5), .02)]
        a += [ring(.125, .035, (0, 0, -.24 - i * .1), mat("paper", .5)) for i in range(3)]
        a.append(cyl(.2, .34, (0, 0, -.66), o, .06))
        claw = arc(.23, 125, 415, 40) + arc(.1, 415, 125, 40)
        a.append(shape(claw, .16, (0, 0, -.98), o, .04, (PI / 2, PI, 0)))
        pose(a, (0, turn, 0), (s * .9, 0, 1.52))
    stand("robot", turn=22, tilt=8, px=720)


def plant():
    # Pot: a printed band round a tapered peach body
    lathe([(0, 0), (.62, 0), (.66, .04), (.80, .86), (.9, .86), (.92, .9), (.92, 1.12), (.88, 1.16), (.8, 1.14), (.78, 1.0), (0, 1.0)], mat("peach", .5), r=.04)
    W, H = 4.4, .62

    def art(p):
        n = 12
        q = W / n
        p.box(0, 0, W, H, "peach")
        for i in range(n):
            x = (i + .5) * q
            p.poly([(x + q * .46 * math.cos(PI * j / 30), .04 + q * .92 * math.sin(PI * j / 30)) for j in range(31)], "orange")
            p.poly([(x + q * .24 * math.cos(PI * j / 30), .04 + q * .48 * math.sin(PI * j / 30)) for j in range(31)], "paper")
            p.dot(x + q / 2, .5, .045, "royal")
            p.dot(x - q / 2, .5, .045, "royal")
    b = wrap(1, 0, 1, print_(W, H, art, .5, px=1600))
    for v in b.data.vertices:
        r = .66 + .14 * ((.14 + v.co.z * H) - .04) / .82 + .006
        v.co.x, v.co.y, v.co.z = v.co.x * r, v.co.y * r, .14 + v.co.z * H
    lathe([(0, 1.06), (.79, 1.06)], mat("#3a2417", .95, bump=.6), r=0)
    random.seed(8)
    for i in range(60):
        a, r = random.uniform(0, 2 * PI), .74 * math.sqrt(random.random())
        ball(random.uniform(.03, .06), (r * math.cos(a), r * math.sin(a), 1.06), mat("#4a2e1c", .95))
    dark, light = mat("leaf", .2, coat=1), mat("#2fa36f", .2, coat=1)

    def leaf(start, a, lift, stem, L, w, droop, m):
        """A stalk that climbs and leans out, then a fat cupped leaf."""
        out = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-math.sin(a), math.cos(a), 0))
        p, e, spine = Vector(start), lift, [Vector(start)]
        for i in range(16):
            p = p + (out * math.cos(e) + Vector((0, 0, 1)) * math.sin(e)) * stem / 16
            e -= .035 * droop
            spine.append(p.copy())
        tube(spine[::3] + [spine[-1]], .042, light)
        n, k, vs, fs = 40, 32, [], []
        for i in range(n + 1):
            t = i / n
            up = -out * math.sin(e) + Vector((0, 0, 1)) * math.cos(e)
            ww = max(.004, w * math.sin(PI * min(1, t ** .82)) ** .62)
            for j in range(k):
                b_ = 2 * PI * j / k
                x = math.cos(b_)
                groove = .05 * math.exp(-(x / .09) ** 2) * (1 if math.sin(b_) > 0 else 0) * min(1, ww / w * 1.4)
                vs.append(p + side * ww * x + up * (.055 * math.sin(b_) * min(1, ww / w * 1.6) + .30 * w * x * x * ww / w - groove))
            if i < n:
                fs += [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for j in range(k)]
            p = p + (out * math.cos(e) + Vector((0, 0, 1)) * math.sin(e)) * L / n
            e -= droop / n * 1.5
        fs += [tuple(range(k)), tuple(range(n * k, n * k + k))]
        mesh(vs, fs, m)
    for i, (a, lift, stem, L, w, droop) in enumerate((
            (100, 1.42, 1.15, 1.2, .40, .5), (-60, 1.36, .95, 1.15, .42, .75), (185, 1.2, .85, 1.1, .40, .8), (5, 1.15, .9, 1.1, .40, .8),
            (-125, 1.05, .5, 1.0, .40, .9), (-30, .9, .45, 1.0, .38, .9), (-95, 1.3, .55, .8, .36, .75), (215, .75, .4, .95, .36, .7), (50, 1.0, .7, 1.0, .36, .8), (140, .95, .7, 1.0, .36, .8))):
        t = math.radians(a)
        leaf((.12 * math.cos(t), .12 * math.sin(t), 1.02), t, lift, stem, L, w, droop, light if i in (1, 4, 8) else dark)
    stand("plant", turn=0, tilt=8, px=720)


def yarn():
    pk = [mat("pink", .85), mat("#f3a9cd", .85)]
    R = 1.0
    c = Vector((0, 0, R + .06))
    ball(.97, c, pk[1])

    def strand(pts, r, m, cyclic=False):
        o = tube(pts, r, m, cyclic)
        o.data.resolution_u, o.data.bevel_resolution = 4, 3
        return o
    random.seed(11)
    axes = [(.2, -.9, .35), (.9, -.3, .5), (-.75, -.35, .7), (.35, -.3, -.9), (-.4, .1, .95), (.95, .2, -.35), (-.9, -.5, -.2), (.05, -.75, .75), (.6, -.75, -.1)]
    for b, ax in enumerate(axes):
        ax = Vector(ax).normalized()
        u = ax.orthogonal().normalized()
        w = ax.cross(u)
        off = random.uniform(-.25, .25)
        for i in range(8):
            h = off + (i - 3.5) * .088
            rr = R + .015 + b * .0075
            q = math.sqrt(rr * rr - h * h)
            strand([c + ax * (h + .012 * math.sin(3 * t + i)) + (u * math.cos(t) + w * math.sin(t)) * q for t in [2 * PI * j / 28 for j in range(28)]], .046, pk[(b + i) % 2 if i in (0, 7) else 0], True)
    # Needles right through the middle
    wood = mat("#c89a63", .4, coat=.4)
    for a, y, col in ((.62, .12, "sun"), (-.6, -.1, "orange")):
        n = [lathe([(0, -1.62), (.02, -1.58), (.062, -1.3), (.062, 1.62), (0, 1.62)], wood, r=.02), ball(.145, (0, 0, 1.68), gloss(col)),
             lathe([(.06, 1.5), (.085, 1.5), (.085, 1.56), (.06, 1.56)], gloss(col), r=.01)]
        # Leans, its point stopping short of the ledge
        pose(n, (0, a, 0), c + Vector((0, y, .62)))
    # The swatch, a few rows done
    m1, m2 = mat("orange", .85), mat("paper", .85)
    s = []
    for r in range(9):
        for i in range(10):
            for q in (-1, 1):
                bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=16, ring_count=10, location=((i - 4.5) * .105 + q * .026, 0, .06 + r * .083))
                e = bpy.context.object
                e.scale, e.rotation_euler = (.03, .034, .066), (0, q * .5, 0)
                s.append(finish(e, m2 if r in (3, 5) else m1))
    pose(s, (-.24, 0, -.12), (.62, -1.22, 0))
    # And the loose end, off along the ledge
    strand([(-.2, -.2, .12), (-.5, -.6, .05), (-.78, -.92, .05), (-1.05, -.95, .05), (-1.3, -.7, .05), (-1.2, -.45, .05), (-1.0, -.55, .05), (-1.1, -.85, .06), (-1.5, -.95, .05), (-1.75, -.7, .05)], .046, pk[0])
    stand("yarn", turn=12, tilt=9, px=720)


def console():
    w, r = mat("paper", .36), gloss("royal")
    # Two shells with a royal seam between
    body = rounded(1.7, 2.75, .42, 20)
    z = 1.46
    shape(body, .1, (0, -.13, z), w, .09)
    shape(grow(body, .03), .1, (0, .02, z), r, .03)
    shape(body, .1, (0, .17, z), w, .09)
    F = -.27
    # Screen
    shape(rounded(1.5, 1.24, .2), .03, (0, F, z + .56), r, .025)
    shape(rounded(1.24, .98, .07), .02, (0, F - .03, z + .56), mat("ink", .4), .012)
    n, S = 20, 15

    def art(p):
        q = 1.2 / n

        def px(x, y, c, a=1, b=1):
            p.box(x * q, y * q, (x + a) * q, (y + b) * q, c)
        p.box(0, 0, 1.2, S * q, "violet_ink")
        for x, y in ((2, 13), (6, 11), (9, 13), (18, 12), (12, 10)):
            px(x, y, "paper")
        for i, a in enumerate((2, 4, 4, 2)):
            px(15 - a / 2, 9 + i, "sun", a)
        for x, h in enumerate((2, 3, 4, 5, 5, 4, 3, 3, 2, 2, 3, 4, 5, 6, 6, 5, 4, 3, 3, 2)):
            px(x, 0, "violet", 1, h + 1)
        px(0, 0, "leaf", n, 2)
        for x in (1, 5, 6, 11, 16):
            px(x, 2, "leaf")
        px(12, 4, "orange", 5)
        px(12, 3, "peach", 5)
        # The hero, mid jump, after a coin
        px(5, 7, "pink", 3, 2)
        px(5, 5, "royal", 3, 2)
        px(4, 6, "pink")
        px(8, 6, "pink")
        px(5, 4, "paper")
        px(7, 4, "paper")
        px(7, 8, "ink")
        px(10, 7, "sun", 2, 2)
    scr = print_(1.2, S * 1.2 / n, art, .25, .6)
    b = scr.node_tree.nodes["Principled BSDF"]
    tex = next(q for q in scr.node_tree.nodes if q.type == "TEX_IMAGE")
    scr.node_tree.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = .45
    card(1.2, .9, scr, (0, F - .055, z + .56))
    # Direction pad in a dish
    at = (-.42, F, z - .50)
    lathe([(0, -.02), (.36, -.02), (.36, .03), (.33, .034), (.31, .012), (0, .012)], w, at, FRONT, r=.01)
    y = gloss("sun")
    a, c = .27, .095
    cross = [(c, a), (-c, a), (-c, c), (-a, c), (-a, -c), (-c, -c), (-c, -a), (c, -a), (c, -c), (a, -c), (a, c), (c, c)]
    shape(soft(cross, .035, 5, True), .08, (at[0], F - .06, at[2]), y, .025)
    for i in range(4):
        t = i * PI / 2
        tri = rot2([(-.035, 0), (.035, 0), (0, .05)], -t, (.19 * math.sin(t), .19 * math.cos(t)))
        shape(tri, .004, (at[0], F - .128, at[2]), mat("orange", .5), .004)
    # Three buttons on a slant
    for x, zz, q in ((.24, -.66, .125), (.56, -.52, .125), (.33, -.33, .09)):
        lathe([(0, 0), (q + .035, 0), (q + .035, .02), (0, .02)], r, (x, F + .005, z + zz), FRONT, r=.008)
        lathe([(0, 0), (q, 0), (q, .09), (0, .12)], gloss("orange"), (x, F, z + zz), FRONT, r=.04)
    # Start keys, speaker, a light, a dial and a wrist loop
    for x in (-.14, .14):
        shape(rounded(.2, .075, .037), .03, (x, F - .01, z - .98), r, .012, (PI / 2, -.35, 0))
    for i in range(3):
        for j in range(3):
            cyl(.022, .012, (.42 + i * .085, F, z - 1.0 - j * .085 + i * .03), mat("ink", .6), .003, FRONT, 24)
    cyl(.03, .03, (-.55, F - .03, z + 1.09), mat("orange", .3, glow=.8), .008, FRONT)
    cyl(.17, .14, (.86, .02, z + .62), gloss("orange"), .02, (0, 0, 0))
    for x in (-.42, .42):
        box((.4, .22, .1), (x, .06, z + 1.4), gloss("orange"), .04)
    stand("console", turn=22, tilt=8, px=720)


if __name__ == "__main__":
    reset()
    globals()[sys.argv[1]]()
