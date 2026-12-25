"""The scroll story's props. Set 1 is a conveyor belt, all in one scale of scene
units with the belt's surface at z = 0; set 2 is single objects.
`story.py <name> [draft]`. See README.md."""

import tempfile

from studio import *  # brings in bpy, which bpy_extras needs

from bpy_extras.object_utils import world_to_camera_view
from PIL import ImageDraw, ImageFont

DRAFT = "draft" in sys.argv
UP = math.pi / 2
FACE = (UP, 0, 0)


# Tools ---------------------------------------------------------------------

LIFT = {"sun": .14, "paper": .16, "white": .14}      # keeps the light colours clean on shaded fronts


def enamel(c):
    return mat(c, 0.25, coat=1, glow=LIFT.get(c, 0))


def satin(c):
    return mat(c, 0.42, glow=LIFT.get(c, 0))


def paper(c):
    return mat(c, 0.8, glow=LIFT.get(c, 0))


def steel(rough=0.28):
    return mat("white", rough, 1)


def slab(w, h, d, r, at, m, bevel=0.03, holes=()):
    """A rounded plate facing the camera: w, h and d are its true outer sizes."""
    return shape(rounded(w - 2 * bevel, h - 2 * bevel, max(r - bevel, 0.005)), d - 2 * bevel, at, m, bevel, holes=holes)


def disc(r, d, at, m, bevel=0.02, verts=96):
    """A round part facing the camera."""
    return cyl(r, d, at, m, bevel, FACE, verts)


def hoop(r, t, at, m):
    return ring(r, t, at, m, FACE)


def screw(x, y, z, r, m, dark, turn=0.6):
    disc(r, r * 0.9, (x, y, z), m, r * 0.3, 32)
    box((r * 1.35, r * 0.2, r * 0.3), (x, y - r * 0.42, z), dark, 0, (0, turn, 0))


def soft(points, r=0.1, n=8):
    """Rounds a polygon's corners. A third number on a point is its own radius."""
    out = []
    for i, p in enumerate(points):
        a, b = points[i - 1], points[(i + 1) % len(points)]
        q = p[2] if len(p) > 2 else r
        ends = []
        for o in (a, b):
            l = math.hypot(o[0] - p[0], o[1] - p[1])
            f = min(q, l * 0.49) / l
            ends.append((p[0] + (o[0] - p[0]) * f, p[1] + (o[1] - p[1]) * f))
        (x0, y0), (x2, y2) = ends
        for j in range(n + 1):
            t = j / n
            out.append(((1 - t) ** 2 * x0 + 2 * t * (1 - t) * p[0] + t * t * x2,
                        (1 - t) ** 2 * y0 + 2 * t * (1 - t) * p[1] + t * t * y2))
    return out


def arc(cx, cy, r, a, b, n=32):
    return [(cx + r * math.cos(math.radians(a + (b - a) * i / n)),
             cy + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]


def sheet(points, box2, m, at, rot=FACE):
    """A flat outline carrying a picture; `box2` (x0, y0, x1, y1) is what the picture covers."""
    me = bpy.data.meshes.new("sheet")
    me.from_pydata([(x, y, 0) for x, y in points], [], [list(range(len(points)))])
    uv = me.uv_layers.new()
    x0, y0, x1, y1 = box2
    for l in me.loops:
        x, y = points[l.vertex_index]
        uv.data[l.index].uv = ((x - x0) / (x1 - x0), (y - y0) / (y1 - y0))
    me.materials.append(m)
    o = bpy.data.objects.new("sheet", me)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = at, rot
    return o


def art(w, h, draw, unit=420):
    """Draws a label at `unit` px a scene unit, twice over for clean edges; returns its file."""
    k = unit * 2
    im = Image.new("RGB", (round(w * k), round(h * k)))
    draw(ImageDraw.Draw(im), k, w * k, h * k)
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    f = tempfile.mktemp(".png")
    im.save(f)
    return f


def solid():
    """Turns curves and words into meshes: Blender pads a curve's bounds by a whole
    unit, which would push the studio's camera and lamps too far away."""
    for o in list(bpy.context.scene.objects):
        o.select_set(o.type in {"CURVE", "FONT"})
        if o.type in {"CURVE", "FONT"}:
            bpy.context.view_layer.objects.active = o
    if bpy.context.selected_objects:
        bpy.ops.object.convert(target="MESH")


def printed(file, rough=.6, coat=0.0):
    """The studio's picture material with the same lift as the light colours."""
    m = picture(file, rough, coat)
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    t.links.new(b.inputs["Base Color"].links[0].from_socket, b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = .14
    return m


def matt(m):
    """Stops a surface from picking up a grey sheen."""
    m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = .06
    return m


def span():
    solid()
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ps = [e.matrix_world @ Vector(c) for o in bpy.context.scene.objects
          if o.type in {"MESH", "CURVE", "FONT"} and not o.hide_render
          for e in [o.evaluated_get(dg)] for c in e.bound_box]
    return (Vector(max(p[i] for p in ps) for i in range(3)) - Vector(min(p[i] for p in ps) for i in range(3))).length


def take(shots, px=300, long=760, ortho=True, turn=0, tilt=8, marks=None, frame=None, after=None, limit=70, pad=0.03, **kw):
    """Shoots one or more pictures of the scene cut to the same frame. `shots` is a
    name, or a list of (name, prepare). `px` is pixels per unit (ortho); `long` the
    longest side (perspective). `marks` are world points to report in % of the
    picture. `frame` fixes the cut as two world points; `after(im, spot)` retouches."""
    if isinstance(shots, str):
        shots = [(shots, None)]
    sp = span()
    size = round(px * sp * 1.15) if ortho else round(long * 1.6)
    s = bpy.context.scene
    got = []
    for name, prepare in shots:
        if prepare:
            prepare()
        for o in [o for o in s.objects if o.type in {"LIGHT", "CAMERA"}]:
            bpy.data.objects.remove(o)
        shoot(name, turn, tilt, size, ortho=ortho, crop=False, quality=100, draft=DRAFT, **kw)
        im = Image.open(os.path.join(OUT, f"{name}.webp")).convert("RGBA")
        im.load()

        def spot(p, w=im.width):
            v = world_to_camera_view(s, s.camera, Vector(p))
            return v.x * w, (1 - v.y) * w
        if after:
            im = after(im, spot) or im
        got.append((name, im))
    if frame:
        a, b = spot(frame[0]), spot(frame[1])
        cut = (round(a[0]), round(a[1]), round(b[0]), round(b[1]))
    else:
        bbs = [i.getchannel("A").point(lambda v: 255 if v > 5 else 0).getbbox() for _, i in got]
        l, t, r, b = (min(x[0] for x in bbs), min(x[1] for x in bbs), max(x[2] for x in bbs), max(x[3] for x in bbs))
        p = round(max(r - l, b - t) * pad)
        cut = (l - p, t - p, r + p, b + p)
    w, h = cut[2] - cut[0], cut[3] - cut[1]
    f = 1 if ortho else min(1, long * (0.45 if DRAFT else 1) / max(w, h))
    for name, im in got:
        im = im.crop(cut).resize((round(w * f), round(h * f)), Image.LANCZOS)
        file = os.path.join(OUT, f"{name}.webp")
        for q in range(90, 40, -4):
            im.save(file, quality=q, method=6)
            if os.path.getsize(file) < limit * 1024:
                break
        u = s.camera.data.ortho_scale / got[0][1].width
        print(f"= {name}: {im.width}x{im.height}, {os.path.getsize(file) // 1024} KB q{q}"
              + (f", {w * u:.3f} x {h * u:.3f} units" if ortho else ""), file=sys.stderr)
    for n, p in (marks or {}).items():
        x, y = spot(p)
        print(f"  {n}: {100 * (x - cut[0]) / w:.2f}% across, {100 * (y - cut[1]) / h:.2f}% down", file=sys.stderr)


BELT = {"belt line (0,0,0)": (0, 0, 0)}


# Set 1: the conveyor --------------------------------------------------------

def folder():
    o, ink, st = satin("orange"), satin("violet_ink"), steel()
    # back leaf with its tab, papers, front leaf
    shape(soft([(-.72, .03), (.72, .03), (.72, 1.14), (.0, 1.14), (-.12, 1.27), (-.72, 1.27)], .09), .08, (0, .16, 0), o, .025)
    for x, z, r, c in ((.1, .7, -.06, "violet_pale"), (-.04, .73, .05, "white"), (.03, .65, .012, "paper")):
        y = {"violet_pale": .1, "white": .06, "paper": .02}[c]
        w = 1.14
        q = shape(soft([(-w / 2, -.4), (w / 2, -.4), (w / 2, .5), (w / 2 - .16, .66), (-w / 2, .66)], .03), .012, (x, y, z), paper(c), .004)
        q.rotation_euler = (UP, r, 0)
    slab(1.5, 1.06, .2, .12, (0, -.1, .53), o, .05)
    # the zip: closed on the left, open on the right
    zy, zz, split = -.215, .6, .1

    def gap(x):
        t = max(0, min(1, (x - split) / .52))
        return .1 * math.sin(math.pi * min(1, t * .62)) if t else 0
    xs = [split + i * .02 for i in range(30)]
    slab(1.42, .27, .03, .05, (0, zy + .012, zz), ink, .01)
    hole = [(x, gap(x)) for x in xs] + [(x, -gap(x)) for x in reversed(xs)]
    sheet(hole, (0, 0, 1, 1), satin("ink"), (0, zy - .006, zz))
    sheet([(x, max(-gap(x), min(gap(x), .02 + .1 * (x - split)))) for x in xs] + [(x, -gap(x)) for x in reversed(xs)],
          (0, 0, 1, 1), paper("sun"), (0, zy - .008, zz))
    n = 34
    for i in range(n):
        x = -.655 + i * 1.31 / (n - 1)
        g = gap(x)
        for sgn in (1, -1):
            if g:
                box((.027, .05, .07), (x, zy - .02, zz + sgn * (g + .02)), st, .008)
        if not g:
            box((.034, .05, .1), (x, zy - .02, zz + (.022 if i % 2 else -.022)), st, .008)
    box((.05, .07, .2), (-.69, zy - .02, zz), st, .015)
    box((.05, .07, .2), (.69, zy - .02, zz), st, .015)
    # slider and its oversized pull
    shape(soft([(-.12, -.07), (.1, -.13), (.1, .13), (-.12, .07)], .04), .07, (split + .02, zy - .05, zz), st, .02)
    tube([(split - .05, zy - .08, zz), (split, zy - .14, zz), (split + .05, zy - .08, zz)], .02, st)
    hoop(.065, .02, (split, zy - .13, zz - .06), st)
    pull = shape(soft([(-.075, .2), (.075, .2), (.125, -.26), (-.125, -.26)], .06), .035, (split + .035, zy - .13, zz - .29), enamel("sun"), .02,
                 holes=[arc(0, .13, .04, 360, 0)])
    pull.rotation_euler = (UP, -.12, 0)
    g = slab(.13, .1, .02, .04, (split + .054, zy - .165, zz - .43), satin("orange"), .008)
    g.rotation_euler = (UP, -.12, 0)
    # stitching along the bottom
    for i in range(16):
        box((.045, .012, .012), (-.6 + i * .08, -.202, .09), paper("peach"), .004)
    take("folder", 420, marks=BELT)


def pack():
    W, H, D = 1.5, 1.75, .4

    def draw(d, k, w, h):
        def dot(x, y, r, c):
            d.ellipse([(x - r) * k, (y - r) * k, (x + r) * k, (y + r) * k], fill=C[c])

        def bar(x, y, x1, y1, c):
            d.rectangle([x * k, y * k, x1 * k, y1 * k], fill=C[c])
        bar(0, 0, W, H, "violet")
        bar(0, .98, W, H, "pink")
        dot(1.02, .56, .42, "sun")
        for i, c in enumerate(("orange", "violet_ink", "orange", "pink")):       # rainbow arcs from the left
            r = .84 - i * .17
            d.pieslice([(.1 - r) * k, (.98 - r) * k, (.1 + r) * k, (.98 + r) * k], 180, 360, fill=C[c])
        for i in range(5):                                                      # stripes under the sun
            bar(.98, 1.04 + i * .085, W, 1.04 + i * .085 + .045, "violet")
        dot(.62, 1.2, .16, "orange")
        d.pieslice([(.62 - .16) * k, (1.2 - .16) * k, (.62 + .16) * k, (1.2 + .16) * k], 90, 270, fill=C["violet"])
        dot(.24, 1.2, .16, "violet")
        bar(0, 1.48, W, H, "paper")
        f = ImageFont.truetype(FONT, round(.145 * k))
        d.text((.09 * k, 1.612 * k), "Poster pack", font=f, fill=C["violet_ink"], anchor="lm")
        for i, c in enumerate(("violet", "orange", "sun", "pink")):
            dot(1.1 + i * .095, 1.612, .036, c)
        for q in ((0, 0, W, .045), (0, 0, .045, H), (W - .045, 0, W, H)):       # a paper margin
            bar(*q, "paper")
        dot(W / 2, 0, .215, "paper")
    p = printed(art(W, H, draw, 520), .4, .5)
    # slipcase: an outline with a thumb notch in the top edge
    e = .012

    def outline(i):
        w, r, n = W / 2 - i, .03, .17 + i
        t = H - i
        a = math.degrees(math.asin(i / n))
        notch = [(x, y) for x, y in arc(0, H, n, -a, a - 180, 28)]
        return arc(r - w, i + r, r, 180, 270, 6) + arc(w - r, i + r, r, 270, 360, 6) + arc(w - r, t - r, r, 0, 90, 6) + \
            notch + arc(r - w, t - r, r, 90, 180, 6)
    side = satin("violet_deep")
    pts = [q for q in outline(e)]
    shape(pts, .03, (0, -D / 2 + .03, 0), side, e)
    sheet(outline(e * .4), (-W / 2, 0, W / 2, H), p, (0, -D / 2 - .0005, 0))
    slab(W, H, .06, .04, (0, D / 2 - .03, H / 2), side, .012)
    for x in (-1, 1):
        box((.03, D - .08, H - .02), (x * (W / 2 - .015), 0, H / 2), side, .008)
    box((W, D - .08, .03), (0, 0, .015), side, .008)
    # the prints inside
    for i, c in enumerate(("sun", "paper", "orange", "paper", "pink", "paper", "blue")):
        box((W - .12, .028, H - .06 + .012 * (i % 3)), (0, -.13 + i * .042, H / 2 - .005), paper(c), .006)
    take("pack", 420, marks=BELT)


def gauge(x, y, z, r, needle, st):
    disc(r, .1, (x, y, z), st, .025)
    disc(r * .82, .03, (x, y - .05, z), paper("paper"), .005)
    ink = satin("violet_ink")
    for i in range(9):
        a = math.radians(-120 + i * 30)
        t = r * (.16 if i % 2 else .24)
        box((r * .06, .008, t), (x + math.sin(a) * r * .62, y - .066, z + math.cos(a) * r * .62), ink, 0, (0, a, 0))
    a = math.radians(needle)
    box((r * .1, .015, r * .72), (x + math.sin(a) * r * .22, y - .078, z + math.cos(a) * r * .22), satin("orange"), .004, (0, a, 0))
    disc(r * .15, .05, (x, y - .08, z), ink, .01)


def press():
    v, deep, st, sun, ink, pk, og = enamel("violet"), enamel("violet_deep"), steel(), enamel("sun"), satin("violet_ink"), enamel("pink"), enamel("orange")
    y0 = -.95                       # the front plate's face
    # body, raised front panel, shoulder band, clamped foot
    shape(soft([(-1.47, 0), (1.47, 0), (1.47, 2.72, .75), (-1.47, 2.72, .75)], .1, 14), 1.1, (0, y0 + .65, 0), v, .08)
    shape(soft([(-1.27, .34), (1.27, .34), (1.27, 2.52, .62), (-1.27, 2.52, .62)], .14, 14), .1, (0, y0 + .0, 0), v, .045)
    slab(3.3, .42, 1.3, .12, (0, y0 + .55, -.04), deep, .05)
    for x in (-1.45, -.95, -.45, .45, .95, 1.45):
        screw(x, y0 - .11, -.04, .075, st, ink, x)
    f = y0 - .1
    # rivets round the panel
    for x, z in [(-1.13, .5 + i * .42) for i in range(4)] + [(1.13, .5 + i * .42) for i in range(4)] + \
            [(-.4 + i * .4, 2.44) for i in range(3)]:
        ball(.052, (x, f + .01, z), st, (1, .6, 1))
    # the window: collar, clamp ring with bolts, yellow glass, a wiper
    wx, wz = -.32, 1.62
    disc(.75, .12, (wx, f - .02, wz), pk, .045)
    hoop(.6, .085, (wx, f - .1, wz), st)
    for i in range(8):
        a = math.radians(i * 45 + 22.5)
        disc(.045, .05, (wx + .6 * math.cos(a), f - .19, wz + .6 * math.sin(a)), st, .012, 6)
    ball(.55, (wx, f - .06, wz), mat("sun", .12, coat=1, glow=.14), (1, .22, 1))
    q = [(wx - .02, f - .2, wz - .4), (wx + .1, f - .235, wz - .12), (wx + .24, f - .21, wz + .16)]
    tube(q, .022, ink)
    box((.035, .035, .46), (wx + .25, f - .2, wz + .16), ink, .01, (0, .42, 0))
    disc(.06, .06, (wx - .02, f - .2, wz - .4), ink, .015)
    # gauges
    gauge(.75, f - .03, 2.0, .27, 48, st)
    gauge(.75, f - .03, 1.4, .2, -40, st)
    # control strip: three fat buttons and a vent
    slab(1.02, .36, .08, .12, (.53, f - .02, .68), deep, .03)
    for x, c in ((.2, og), (.53, sun), (.86, pk)):
        disc(.125, .05, (x, f - .06, .68), st, .015)
        disc(.1, .12, (x, f - .1, .68), c, .035)
    for i in range(3):
        slab(.78, .06, .07, .03, (-.62, f - .01, .46 + i * .1), ink, .02)
    # chimney with stacked collars and a cap on struts
    cx, cy = .72, y0 + .6
    cyl(.4, .16, (cx, cy, 2.8), deep, .05)
    cyl(.28, .5, (cx, cy, 3.05), pk, .03)
    for z in (2.93, 3.2):
        cyl(.315, .075, (cx, cy, z), st, .025)
    cyl(.24, .12, (cx, cy, 3.32), ink, .02)
    for x, y in ((-.19, -.12), (.19, -.12), (0, .2)):
        cyl(.022, .16, (cx + x, cy + y, 3.36), st, 0)
    bpy.ops.mesh.primitive_cone_add(radius1=.42, radius2=.1, depth=.2, location=(cx, cy, 3.5), vertices=96)
    finish(bpy.context.object, pk, .035)
    ball(.065, (cx, cy, 3.62), og)
    # a warning lamp on the other shoulder
    lx = -.72
    cyl(.27, .12, (lx, cy, 2.78), deep, .04)
    cyl(.22, .08, (lx, cy, 2.86), st, .025)
    ball(.18, (lx, cy, 2.95), mat("orange", .15, coat=1, glow=.25), (1, 1, 1.15))
    for x in (-.19, 0, .19):
        yy = cy - math.sqrt(max(0, .2 ** 2 - x * x))
        tube([(lx + x, yy, 2.88), (lx + x * .95, yy, 3.05), (lx + x * .5, cy - (cy - yy) * .5, 3.17), (lx, cy, 3.2)], .015, st)
    # lever on the right side
    box((.2, .34, .62), (1.6, y0 + .3, 1.35), deep, .05)
    disc(.13, .42, (1.66, y0 + .28, 1.35), st, .03)
    tube([(1.66, y0 + .02, 1.35), (1.72, y0 + .0, 1.75), (1.82, y0 + .0, 2.14)], .05, st)
    ball(.155, (1.83, y0, 2.2), og)
    take("press", 270, marks=BELT)


def gantry():
    p, deep, st, sun, ink = enamel("pink"), enamel("violet_deep"), steel(), enamel("sun"), satin("violet_ink")
    y = -.62                        # centre of the arch's depth
    f = y - .35
    wo, wi, top, inn = 1.67, 1.18, 3.02, 2.56
    arch = soft([(-wo, 0, .06), (-wi, 0, .06), (-wi, inn, .42), (wi, inn, .42), (wi, 0, .06), (wo, 0, .06), (wo, top, .8), (-wo, top, .8)], .1, 14)
    shape(arch, .6, (0, y, 0), p, .05)
    # lining round the opening
    li = soft([(-wi + .02, .2, .03), (-wi + .02, inn - .02, .42), (wi - .02, inn - .02, .42), (wi - .02, .2, .03),
               (wi + .06, .2, .03), (wi + .06, inn + .06, .5), (-wi - .06, inn + .06, .5), (-wi - .06, .2, .03)], .1, 14)
    shape(li, .05, (0, f - .0, 0), deep, .018)
    # clamped feet with a big thumb screw each
    for s in (-1, 1):
        x = s * 1.42
        slab(.68, .5, .86, .1, (x, y, .0), deep, .045)
        disc(.15, .1, (x, f - .13, .0), st, .03)
        box((.2, .05, .055), (x, f - .19, .0), st, .02, (0, s * .7, 0))
        for z in (.5, 2.05):
            screw(x + s * .03, f + .02, z, .06, st, ink, s * z)
        # safety stripes on each leg
        for i in range(4):
            z = .82 + i * .27
            a, b = 1.3, 1.63
            q = [(s * a, z), (s * b, z + .14), (s * b, z + .27), (s * a, z + .13)]
            shape(q if s > 0 else q[::-1], .02, (0, f - .002, 0), sun, .006)
    # the drum: shell, clamp ring, flywheel
    dz = 3.36
    disc(.8, .72, (0, y, dz), p, .09)
    disc(.68, .1, (0, f - .06, dz), deep, .03)
    hoop(.66, .06, (0, f - .09, dz), st)
    for i in range(10):
        a = math.radians(i * 36)
        ball(.035, (.74 * math.cos(a), f - .02, dz + .74 * math.sin(a)), st, (1, .7, 1))
    hoop(.44, .062, (0, f - .24, dz), sun)
    for i in range(5):
        a = math.radians(i * 72)
        box((.075, .06, .42), (.22 * math.sin(a), f - .22, dz + .22 * math.cos(a)), sun, .025, (0, a, 0))
    disc(.15, .2, (0, f - .22, dz), sun, .04)
    screw(0, f - .33, dz, .07, st, ink)
    a = math.radians(36)
    disc(.075, .2, (.44 * math.sin(a), f - .36, dz + .44 * math.cos(a)), enamel("orange"), .03)
    # collar the arm slides out of
    box((.66, .5, .16), (0, y, inn - .04), st, .04)
    # lamps on the shoulders
    for s in (-1, 1):
        cyl(.15, .1, (s * 1.12, y, top + .02), deep, .03)
        ball(.115, (s * 1.12, y, top + .1), mat("orange", .15, coat=1, glow=.25), (1, 1, 1.1))
    take("gantry", 270, marks={**BELT, "opening top left": (-wi + .05, f, inn - .05), "opening bottom right": (wi - .05, f, 0),
                               "collar's lower edge": (0, y - .25, inn - .12), "drum centre": (0, f - .24, dz)})


def stamp():
    st, deep, og = steel(.22), enamel("violet_deep"), enamel("orange")
    cyl(.17, .9, (0, 0, 1.05), st, .02)
    for z in (1.2, 1.3, 1.4):
        cyl(.185, .035, (0, 0, z), deep, .01)
    cyl(.24, .1, (0, 0, .68), deep, .03)
    cyl(.4, .16, (0, 0, .42), deep, .05)
    bpy.ops.mesh.primitive_cone_add(radius1=.34, radius2=.21, depth=.2, location=(0, 0, .57), vertices=96)
    finish(bpy.context.object, st, .03)
    for i in range(12):
        a = math.radians(i * 30 + 15)
        ball(.024, (.4 * math.cos(a), .4 * math.sin(a), .42), st)
    cyl(.45, .3, (0, 0, .2), og, .07)
    cyl(.4, .08, (0, 0, .04), satin("violet_ink"), .02)
    take("stamp", 420, marks={"foot": (0, 0, 0)})


def pricetag():
    og, st = enamel("orange"), steel()
    pts = soft([(-.35, 0), (.35, 0), (.35, .72), (.14, 1.0), (-.14, 1.0), (-.35, .72)], .1)
    shape(pts, .06, (0, 0, 0), og, .025, holes=[arc(0, .83, .075, 360, 0)])
    hoop(.078, .026, (0, -.05, .83), st)
    # a stitched edge
    n = [(-.29, .06), (.29, .06), (.29, .695), (.115, .93), (-.115, .93), (-.29, .695)]
    for (x0, z0), (x1, z1) in zip(n, n[1:] + n[:1]):
        l = math.hypot(x1 - x0, z1 - z0)
        c = max(2, round(l / .072))
        for i in range(c):
            t = (i + .5) / c
            box((.036, .012, .012), (x0 + (x1 - x0) * t, -.056, z0 + (z1 - z0) * t), paper("peach"), .004, (0, -math.atan2(z1 - z0, x1 - x0), 0))
    words("$29", .34, (-.005, -.062, .39), paper("paper"), depth=.012)
    s = satin("violet")
    tube([(0, .05, .83), (0, -.07, .9), (.05, -.08, 1.03), (.2, -.03, 1.3), (.1, 0, 1.52), (-.08, 0, 1.5), (-.16, .02, 1.28), (-.04, .07, 1.02), (0, .07, .9)], .02, s, True)
    take("pricetag", 600, marks={"eyelet": (0, 0, .83), "top of the loop": (.02, 0, 1.55)})


def phone():
    ry, ink, st = enamel("royal"), satin("violet_ink"), steel()
    W, H, D, R = 2.2, 4.3, .36, .4
    slab(W, H, D, R, (0, 0, H / 2), ry, .1)
    slab(W + .03, H + .03, .06, R + .015, (0, .02, H / 2), satin("violet_ink"), .02)
    f = -D / 2
    # raised lip, then the dark glass edge and the screen
    sw, sh, sr, sz = 1.74, 3.56, .2, H / 2
    rim = rounded(W - .16, H - .16, R - .08)
    shape(rim, .03, (0, f - .01, H / 2), ry, .03, holes=[rounded(sw + .1, sh + .1, sr + .05)[::-1]])
    slab(sw + .06, sh + .06, .03, sr + .03, (0, f - .006, sz), ink, .01)
    slab(sw, sh, .02, sr, (0, f - .02, sz), mat("paper", .9), .004)
    # speaker and camera
    slab(.42, .05, .03, .025, (0, f - .05, H - .2), ink, .008)
    disc(.036, .03, (.36, f - .05, H - .2), ink, .008)
    disc(.016, .03, (.36, f - .058, H - .2), satin("blue"), .004)
    for i in range(5):
        for j in (0, 1):
            disc(.022, .03, (-.2 + i * .1, f - .05, .235 - j * .09), ink, .006, 24)
    # keys, one of them orange
    for z, h, s, m in ((3.2, .42, -1, ry), (2.68, .42, -1, ry), (3.62, .24, -1, enamel("orange")), (2.95, .66, 1, enamel("orange"))):
        box((.12, .15, h), (s * (W / 2 + .025), 0, z), m, .04)
        box((.03, .19, h + .06), (s * (W / 2 + .002), 0, z), ink, .01)

    def flat(im, spot):
        a, b = spot((-sw / 2, f - .03, sz + sh / 2)), spot((sw / 2, f - .03, sz - sh / 2))
        k = 4
        m = Image.new("L", (im.width * k, im.height * k))
        ImageDraw.Draw(m).rounded_rectangle([v * k for v in (*a, *b)], sr / sw * (b[0] - a[0]) * k, fill=255)
        im.paste(Image.new("RGBA", im.size, C["paper"]), (0, 0), m.resize(im.size, Image.LANCZOS))
        return im
    take("phone", 270, after=flat, marks={**BELT, "screen top left": (-sw / 2, f - .03, sz + sh / 2), "screen bottom right": (sw / 2, f - .03, sz - sh / 2)})
    print(f"  screen corner radius: {100 * sr / sw:.2f}% of the screen's width", file=sys.stderr)


def crate():
    y = mat("sun", .62, glow=.12)
    inner, fl = mat("sand", .8), paper("paper")
    W, H, D, T = 2.4, 1.35, 1.5, .07
    back, front = [], []

    def keep(to, *os):
        to.extend(os)

    def wavy(w, at, rot=0):
        """The corrugated edge of the board."""
        n = round(w / .055)
        pts = [(-w / 2 + w * i / (n * 6), .013 * math.sin(i / 6 * 2 * math.pi)) for i in range(n * 6 + 1)]
        c = tube([(0, 0, 0), (1, 0, 0)], .006, paper("orange"))
        bpy.data.objects.remove(c)
        c = shape([(x, z + .005) for x, z in pts] + [(x, z - .005) for x, z in reversed(pts)], .004, at, paper("orange"), 0, (rot, 0, 0))
        return c
    # back: wall, sides, floor, and the three open flaps
    keep(back, slab(W, H, T, .02, (0, D / 2, H / 2), y, .012))
    keep(back, slab(W - .1, H - .08, .01, .01, (0, D / 2 - T / 2 - .006, H / 2), inner, .002))
    for s in (-1, 1):
        keep(back, box((T, D - T * 2, H - .01), (s * (W / 2 - T / 2 - .02), T, H / 2), y, .012))
        # side flaps splay out and down
        w, a = .5, .42
        q = box((w, D - .1, T * .8), (s * (W / 2 + w / 2 * math.cos(a) - .02), 0, H + w / 2 * math.sin(a) - .01), y, .014, (0, -s * a, 0))
        i = box((w - .06, D - .16, .01), (s * (W / 2 + w / 2 * math.cos(a) - .02) - s * math.sin(a) * .032, 0, H + w / 2 * math.sin(a) - .01 + math.cos(a) * .032), inner, .002, (0, -s * a, 0))
        keep(back, q, i)
    keep(back, box((W - .1, D - T * 2, .05), (0, T, .03), inner, .01))
    fh, a = .56, .3
    q = slab(W - .06, fh, T * .8, .08, (0, D / 2 + fh / 2 * math.sin(a), H + fh / 2 * math.cos(a) - .01), y, .014)
    q.rotation_euler = (UP - a, 0, 0)
    i = slab(W - .16, fh - .08, .01, .05, (0, D / 2 + fh / 2 * math.sin(a) - .034, H + fh / 2 * math.cos(a) - .012), inner, .002)
    i.rotation_euler = (UP - a, 0, 0)
    keep(back, q, i)
    # front: a wall with a real carry-hole, corrugated edge, tape, arrows
    fy = -D / 2
    hole = [(x, z + .24) for x, z in rounded(.72, .24, .12)]
    keep(front, slab(W, H, T, .03, (0, fy, H / 2), y, .012, holes=[hole[::-1]]))
    rim = [(x, z) for x, z in rounded(.82, .34, .17)]
    keep(front, shape(rim, .02, (0, fy - T / 2 - .006, H / 2 + .24), enamel("violet"), .012, holes=[rounded(.72, .24, .12)[::-1]]))
    keep(front, wavy(W - .08, (0, fy, H + .003)))
    x0, x1, z0, z1 = -W / 2 - .006, .52, .2, .5
    n = 9
    tear = [(x1 + (.045 if i % 2 else 0), z0 + (z1 - z0) * i / n) for i in range(n + 1)]
    f = fy - T / 2
    keep(front, shape([(x0, z0)] + tear + [(x0, z1)], .006, (0, f - .008, 0), mat("pink", .3, coat=.6), .003))
    keep(front, shape([(x0, z0 + .115), (x1 + .0, z0 + .115), (x1 + .0, z1 - .115), (x0, z1 - .115)], .004, (0, f - .014, 0), mat("orange", .3, coat=.6), .002))
    keep(front, slab(W, .13, .05, .025, (0, fy - T / 2 - .015, H - .065), y, .016))
    st = steel()
    for i in range(5):
        keep(front, box((.09, .025, .022), (W / 2 - .1, f - .006, .62 + i * .13), st, .008))
    for x in (.78, .99):
        ar = [(-.028, 0), (.028, 0), (.028, .17), (.08, .17), (0, .29), (-.08, .17), (-.028, .17)]
        keep(front, shape([(x + a, .235 + b) for a, b in ar], .004, (0, f - .004, 0), satin("violet_ink"), .004))
    keep(front, shape([(.68, .17), (1.09, .17), (1.09, .2), (.68, .2)], .004, (0, f - .004, 0), satin("violet_ink"), .003))

    def only(a, b):
        def go():
            for o in a:
                o.visible_camera = True
            for o in b:
                o.visible_camera = False
        return go
    take([("crate-back", only(back, front)), ("crate-front", only(front, back))], 300,
         marks={**BELT, "front wall's top edge": (0, fy, H), "inside floor": (0, 0, .05)})


def belt():
    P, reach = 2.0, 5
    rub, deep, st, ink, sun = mat("ink", 1), enamel("violet_deep"), steel(), satin("violet_ink"), enamel("sun")
    rib = mat("violet_ink", 1)
    for m in (rub, rib):
        m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = .1
    L = reach * P
    D = .95
    box((L, 2 * D - .1, .1), (0, 0, -.052), rub, 0)
    tube([(-L / 2, -D + .05, -.052), (L / 2, -D + .05, -.052)], .05, rub)
    n = round(L / .25)
    for i in range(n):
        x = -L / 2 + (i + .5) * .25
        box((.05, 2 * D - .1, .012), (x, 0, .001), rib, .004)
        box((.05, .02, .07), (x, -D + .0, -.052), rib, .006)
    f = -D + .02
    # side rail: channel with raised lips, roller ends and bolts
    box((L, .12, .32), (0, f + .08, -.27), deep, 0)
    box((L, .08, .06), (0, f + .01, -.13), deep, .02)
    box((L, .08, .07), (0, f + .01, -.41), deep, .02)
    for i in range(round(L)):
        x = -L / 2 + .5 + i
        disc(.115, .06, (x, f + .0, -.27), st, .02)
        disc(.078, .05, (x, f - .03, -.27), sun, .02)
        disc(.035, .04, (x, f - .055, -.27), st, .012, 6)
        for dx in (.33, .67):
            screw(x + dx if x + dx < L / 2 else x + dx - L, f + .02, -.27, .04, st, ink, dx * 3)
    px = 300 * (0.45 if DRAFT else 1)
    size = round(300 * span() * 1.15)
    shoot("belt", 0, 8, size, ortho=True, crop=False, quality=100, draft=DRAFT)
    file = os.path.join(OUT, "belt.webp")
    im = Image.open(file).convert("RGBA")
    s = bpy.context.scene

    def spot(p):
        v = world_to_camera_view(s, s.camera, Vector(p))
        return v.x * im.width, (1 - v.y) * im.width
    a = im.getchannel("A").getbbox()
    top, low = a[1] - 1, a[3] + 1
    w, h = round(P * px), round((low - top) / (spot((P, 0, 0))[0] - spot((0, 0, 0))[0]) * P * px)
    # two neighbouring periods faded into each other, so the light matches at the seam
    x0, x1, x2 = (spot((x, 0, 0))[0] for x in (-P, 0, P))
    one, two = (im.resize((w, h), Image.LANCZOS, box=(l, top, r, low)) for l, r in ((x0, x1), (x1, x2)))
    fade = Image.new("L", (w, 1))
    fade.putdata([round(255 * (i + .5) / w) for i in range(w)])
    out = Image.composite(one, two, fade.resize((w, h)))
    out.save(file, quality=90, method=6)
    y = spot((0, 0, 0))[1]
    print(f"= belt: {w}x{h}, {os.path.getsize(file) // 1024} KB, {P:.3f} x {h / px:.3f} units\n"
          f"  belt line (0,0,0): {100 * (y - top) / (low - top):.2f}% down", file=sys.stderr)


# Set 2: single objects -------------------------------------------------------

def under(objects, at=(0, 0, 0), rot=(0, 0, 0)):
    e = join(objects)
    e.location, e.rotation_euler = at, rot
    return e


def everything():
    solid()
    return [o for o in bpy.context.scene.objects if o.type == "MESH" and not o.parent]


def terminal():
    v, deep, ink, og, st, pap = enamel("violet"), enamel("violet_deep"), matt(mat("ink", 1)), enamel("orange"), steel(), enamel("paper")
    # built standing up, face to -y
    slab(1.5, 2.6, .5, .3, (0, 0, 1.3), v, .12)
    slab(1.54, 2.64, .05, .32, (0, .06, 1.3), deep, .02)
    f = -.25
    slab(1.26, .98, .08, .14, (0, f - .01, 1.86), deep, .035)
    on = [slab(1.1, .82, .04, .08, (0, f - .045, 1.86), ink, .012), words("$29.00", .32, (0, f - .07, 1.83), paper("paper"), depth=.004)]
    for i in range(4):      # signal bars
        on.append(box((.03, .008, .03 + i * .022), (.34 + i * .045, f - .068, 2.13 + i * .011), paper("paper"), 0))
    green = matt(mat("leaf", 1, glow=.25))
    tick = tube([(-.43, f - .075, 1.86), (-.35, f - .075, 1.77), (-.2, f - .075, 1.96)], .024, paper("white"))
    for p in tick.data.splines[0].bezier_points:
        p.handle_left_type = p.handle_right_type = "VECTOR"
    paid = [slab(1.1, .82, .04, .08, (0, f - .045, 1.86), green, .012), words("Paid", .32, (.16, f - .07, 1.86), paper("white"), depth=.004), tick]
    # keys
    for r in range(3):
        for c in range(3):
            x, z = -.36 + c * .36, 1.13 - r * .27
            slab(.31, .22, .06, .08, (x, f - .01, z), deep, .02)
            slab(.27, .18, .16, .07, (x, f - .04, z), pap, .04)
            box((.07, .01, .016), (x, f - .122, z), satin("violet"), .003)
    slab(.31, .22, .06, .08, (-.36, f - .01, .3), deep, .02)
    slab(.27, .18, .16, .07, (-.36, f - .04, .3), enamel("pink"), .04)
    slab(.67, .22, .06, .08, (.18, f - .01, .3), deep, .02)
    slab(.63, .18, .17, .07, (.18, f - .045, .3), og, .045)
    # paper slot and the receipt curling out of it
    box((1.06, .22, .06), (0, .02, 2.6), deep, .025)
    n, w = 24, .86
    ps = [(.04 + .34 * (i / n) ** 2, 2.55 + .72 * i / n - .07 * (i / n) ** 3) for i in range(n + 1)]
    me = bpy.data.meshes.new("receipt")
    me.from_pydata([(x, y - .1, z) for y, z in ps for x in (-w / 2, w / 2)], [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)])
    me.materials.append(paper("white"))
    o = bpy.data.objects.new("receipt", me)
    bpy.context.collection.objects.link(o)
    o.modifiers.new("s", "SOLIDIFY").thickness = .012
    for k, (x0, x1) in ((11, (-.32, .1)), (14, (-.32, .3)), (17, (-.32, -.02)), (20, (-.32, .22))):
        y, z = ps[k]
        a = math.atan2(ps[k + 1][0] - ps[k][0], ps[k + 1][1] - ps[k][1])
        box((x1 - x0, .012, .035), ((x0 + x1) / 2, y - .112, z), satin("violet_ink"), 0, (-a, 0, 0))
    # card slot at the foot
    box((1.0, .16, .05), (0, -.06, .012), ink, .01)
    objs = everything()
    # solid() keeps the objects, only their data turns to mesh
    under(objs, (0, 0, 0), (math.radians(-24), math.radians(9), math.radians(-6)))

    def only(a, b):
        def go():
            for o in a:
                o.hide_render = False
            for o in b:
                o.hide_render = True
        return go
    only(on, paid)()
    take([("terminal", only(on, paid)), ("terminal-paid", only(paid, on))], ortho=False, turn=24, tilt=14, target=(0, .5, 1.3), long=820,
         marks={"screen centre": bpy.data.objects[on[0].name].matrix_world.translation})


def card_():
    """The payment card. Named so that it does not hide the studio's `card`."""
    W, H, T, r = 3.2, 2.02, .17, .22

    def draw(d, k, w, h):
        d.rectangle([0, 0, w, h], fill=C["pink"])

        def wave(base, amp, ph):
            return [(x * w / 160, (base + amp * math.sin(x / 160 * 2 * math.pi * 1.05 + ph)) * k) for x in range(161)]
        d.polygon(wave(1.02, .3, 2.6) + wave(1.62, .26, 3.0)[::-1], fill=C["sun"])
        d.polygon(wave(1.62, .26, 3.0) + [(w, h), (0, h)], fill=C["orange"])
    p = printed(art(W, H, draw, 330), .5, .25)
    b = .025
    slab(W, H, T, r, (0, 0, 0), enamel("violet"), b)
    pts = rounded(W - b, H - b, r - b / 2)
    sheet(pts, (-W / 2, -H / 2, W / 2, H / 2), p, (0, -T / 2 - .001, 0))
    f = -T / 2
    st, ink = steel(.22), satin("violet_ink")
    # chip with its contacts
    cx, cz = -1.02, .2
    slab(.56, .44, .05, .09, (cx, f - .01, cz), st, .015)
    g = f - .036
    slab(.2, .2, .008, .05, (cx, g, cz), ink, .002)
    slab(.17, .17, .012, .04, (cx, g - .001, cz), st, .002)
    for s in (-1, 1):
        for z in (-.075, .075):
            box((.18, .006, .014), (cx + s * .185, g, cz + z), ink, 0)
        box((.014, .006, .125), (cx, g, cz + s * .16), ink, 0)
    # contactless arcs
    for i in range(4):
        q = arc(.92, .62, .1 + i * .1, -42, 42, 12)
        tube([(x, f - .01, z) for x, z in q], .022, ink)
    under(everything(), (0, 0, 0), (math.radians(-22), math.radians(-14), math.radians(-4)))
    take("card", ortho=False, turn=20, tilt=6)


def mailbox():
    ry, og, st, deep, ink = enamel("royal"), enamel("orange"), steel(), enamel("violet_deep"), matt(mat("violet_ink", 1))
    L, w, wall = 2.5, .72, .4                       # length along y, half width, straight wall height

    def profile(g):
        return [(-w - g, 0 - g), (w + g, 0 - g)] + arc(0, wall, w + g, 0, 180, 40)
    z0 = 1.5
    shape(profile(-.03), L - .06, (0, 0, z0), ry, .03, holes=[profile(-.085)[::-1]])
    shape(profile(-.06), .08, (0, L / 2 - .06, z0), ry, .03)
    for y in (-L / 2 + .06, L / 2 - .06):           # rolled rims
        shape(profile(.012), .06, (0, y, z0), ry, .03, holes=[profile(-.085)[::-1]])
    shape(profile(-.125), .02, (0, .5, z0), ink, 0)   # the dark inside
    for y in (-.45, .45):                           # pressed ribs
        shape(profile(-.005), .03, (0, y, z0), ry, .02, holes=[profile(-.06)[::-1]])
    # liner: a dark skin just inside the shell
    pr = profile(-.125)
    me = bpy.data.meshes.new("liner")
    ys = (-L / 2 + .16, .5)
    me.from_pydata([(x, y, z0 + z) for y in ys for x, z in pr], [], [(i, (i + 1) % len(pr), (i + 1) % len(pr) + len(pr), i + len(pr)) for i in range(len(pr))])
    me.materials.append(ink)
    bpy.context.collection.objects.link(bpy.data.objects.new("liner", me))
    # a letter waiting inside
    q = box((.98, .8, .05), (.0, -.86, z0 + .2), paper("paper"), .012, (.0, -.07, .06))
    box((1.0, .8, .05), (.02, -.72, z0 + .28), paper("pink"), .012, (.0, .05, -.05))
    # the door, dropped open on its hinge
    d = shape(profile(-.03), .06, (0, 0, 0), ry, .03)
    d2 = shape(profile(-.14), .04, (0, 0, 0), ry, .02)
    d2.location = (0, .045, 0)
    h = box((.3, .1, .09), (0, -.07, wall + .5), st, .03)
    solid()
    under([d, d2, h], (0, -L / 2 - .04, z0 - .02), (math.radians(101), 0, 0))
    cyl(.05, 1.3, (0, -L / 2 - .02, z0 - .05), st, .015, (0, UP, 0))
    # flag's bracket on the side facing us
    cyl(.13, .07, (w + .03, -.1, z0 + .42), st, .02, (0, UP, 0))
    cyl(.06, .12, (w + .06, -.1, z0 + .42), deep, .015, (0, UP, 0), 6)
    # shelf, post with a collar, foot
    box((1.1, 1.9, .12), (0, 0, z0 - .1), deep, .04)
    box((.42, .42, 1.4), (0, 0, .75), og, .06)
    box((.56, .56, .14), (0, 0, z0 - .22), deep, .04)
    box((.58, .58, .2), (0, 0, .1), deep, .05)
    for z in (.5, 1.05):
        cyl(.045, .04, (.21, 0, z), st, .012, (0, UP, 0), 32)
    take("mailbox", ortho=False, turn=50, tilt=14, long=900, marks={"flag's pivot": (w + .12, -.1, z0 + .42)})


def mailflag():
    og, st = enamel("orange"), steel()
    shape(soft([(-.075, -.1), (.075, -.1), (.075, .8), (.62, .8), (.62, 1.22), (-.075, 1.22)], .06), .07, (0, 0, 0), og, .02)
    slab(.44, .28, .03, .05, (.32, -.045, 1.01), enamel("sun"), .012)
    disc(.12, .1, (0, -.03, 0), st, .025)
    screw(0, -.09, 0, .055, st, satin("violet_ink"))
    r = .72
    take("mailflag", 300, ortho=True, turn=0, tilt=0, frame=((-r, 0, 1.3), (r, 0, -.14)), marks={"pivot": (0, 0, 0)})


def paperfile(name, label, color, turn, tilt, roll, bend, twist):
    W, H, F = 1.7, 2.2, .52
    n, m = 34, 44
    k = 480

    def draw(d, _, w, h):
        k = w / W
        d.rectangle([0, 0, w, h], fill=C[color])
        dark, light = ("violet_ink", "paper") if color != "violet" else ("paper", "paper")
        for i, l in enumerate((.62, .86)):                  # two printed lines
            d.rounded_rectangle([.2 * k, (.36 + i * .2) * k, (.2 + l) * k, (.44 + i * .2) * k], .04 * k, fill=C[dark])
        f = ImageFont.truetype(FONT, 100)
        size = 100 * 1.3 * k / f.getlength(label)
        f = ImageFont.truetype(FONT, round(min(size, .78 * k)))
        d.text((w / 2, 1.42 * k), label, font=f, fill=C[dark if color == "pink" else light], anchor="mm")
        d.rounded_rectangle([.2 * k, 1.92 * k, 1.5 * k, 1.98 * k], .03 * k, fill=C[dark if color == "pink" else light])
    pic = printed(art(W, H, draw, k // 2 * 2), .5, .35)

    def curve(x, z, off):
        """Bends the flat sheet: a curl along its height and a twist across."""
        t = z / H + .5
        y = bend * math.sin(t * math.pi) + twist * (x / W) * (t - .5) * 2 + .1 * math.cos(x / W * math.pi)
        return Vector((x, y + off, z))
    # outline: rounded corners, the top right one cut for the fold
    out = soft([(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2 - F, .02), (W / 2 - F, H / 2, .02), (-W / 2, H / 2)], .16, 8)
    import bmesh
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in out])
    for i in range(1, n):
        x = -W / 2 + W * i / n
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(x, 0, 0), plane_no=(1, 0, 0))
    for i in range(1, m):
        z = -H / 2 + H * i / m
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1))
    uv = bm.loops.layers.uv.new()
    for fc in bm.faces:
        for l in fc.loops:
            l[uv].uv = (l.vert.co.x / W + .5, l.vert.co.z / H + .5)
    for v in bm.verts:
        v.co = curve(v.co.x, v.co.z, 0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if sum(fc.normal.y for fc in bm.faces) > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new("page")
    bm.to_mesh(me)
    me.materials.append(pic)
    me.materials.append(satin("paper"))
    o = bpy.data.objects.new("page", me)
    bpy.context.collection.objects.link(o)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness, s.offset, s.material_offset, s.material_offset_rim = .1, -1, 1, 1
    b = o.modifiers.new("b", "BEVEL")
    b.width, b.segments, b.limit_method, b.angle_limit = .03, 4, "ANGLE", math.radians(50)
    for p in me.polygons:
        p.use_smooth = True
    # the folded corner: a plump triangular flap lifting off the cut
    N = 14
    vs, fs, idx = [], [], {}
    a, c = Vector((W / 2 - F, 0, H / 2)), Vector((W / 2, 0, H / 2 - F))
    tip = Vector((W / 2 - F, 0, H / 2 - F))
    for i in range(N + 1):
        for j in range(N + 1 - i):
            u, v = i / N, j / N                     # towards the tip, along the cut
            q = a.lerp(c, 0) * (1 - u - v) + c * v + tip * u
            lift = -.004 - .2 * math.sin(u * 1.9) * .75
            idx[i, j] = len(vs)
            vs.append(curve(q.x, q.z, lift))
    for i in range(N):
        for j in range(N - i):
            fs.append((idx[i, j], idx[i + 1, j], idx[i, j + 1]))
            if j < N - i - 1:
                fs.append((idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    me = bpy.data.meshes.new("fold")
    me.from_pydata(vs, [], fs)
    me.materials.append(satin("paper"))
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new("fold", me)
    bpy.context.collection.objects.link(o)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness, s.offset = .06, 0
    b = o.modifiers.new("b", "BEVEL")
    b.width, b.segments, b.limit_method, b.angle_limit = .02, 3, "ANGLE", math.radians(50)
    under(everything(), (0, 0, 0), (0, math.radians(roll), 0))
    take(name, ortho=False, turn=turn, tilt=tilt, long=640)


def file_pdf():
    paperfile("file-pdf", "PDF", "orange", 26, 10, -12, .2, .26)


def file_zip():
    paperfile("file-zip", "ZIP", "violet", -24, 16, 9, -.18, -.3)


def file_wav():
    paperfile("file-wav", "WAV", "pink", 20, -14, 16, .24, -.26)


def scissors(name, color, up):
    """One half, pivot at the origin, its blade to the left. `up` = 1 for the half
    whose handle is above; the other is its mirror image."""
    st, m, ink = steel(.2), enamel(color), satin("violet_ink")
    y = -.05 * up
    # blade: straight cutting edge, curved back, running into the shank
    blade = [(-2.7, -.05), (-2.45, .1), (-1.4, .37), (-.35, .47), (.2, .36), (.7, -.04), (1.05, -.2), (1.05, -.52),
             (.5, -.42), (0, -.3), (-.45, -.17), (-1.5, -.13)]
    k = -up                                     # blade up, handle down for the lower half
    pts = soft([(x, z * k, .12) for x, z in blade], .12, 10)
    shape(pts if k > 0 else pts[::-1], .06, (0, y, 0), mat("white", .3, 1, glow=.08), .02)
    # the ground bevel along the edge
    g = soft([(-2.45, -.035), (-1.5, .04), (-.5, .04), (-.5, -.125), (-1.5, -.105)], .04, 4)
    g = [(x, z * k) for x, z in g]
    shape(g if k > 0 else g[::-1], .01, (0, y - .045, 0), mat("grey", .55, .6), .004)
    # handle: a fat loop with an inner lip, and the shank it grips
    cx, cz, rx, rz = 1.8, -.76, .84, .6

    def oval(ax, az, tilt=-.22, n=72):
        out = []
        for i in range(n):
            t = 2 * math.pi * i / n
            x, z = ax * math.cos(t), az * math.sin(t)
            out.append((cx + x * math.cos(tilt) - z * math.sin(tilt), (cz + x * math.sin(tilt) + z * math.cos(tilt)) * k))
        return out[::k]
    shape(oval(rx, rz), .16, (0, y, 0), m, .11, holes=[oval(rx - .14, rz - .14)[::-1]])
    grip = soft([(.56, .1), (1.2, -.12), (1.18, -.62), (.95, -.62), (.45, -.45)], .12, 8)
    grip = [(x, z * k) for x, z in grip]
    shape(grip if k > 0 else grip[::-1], .18, (0, y, 0), m, .07)
    for i in range(3):                          # grip ribs
        x = .7 + i * .12
        box((.035, .04, .2), (x, y - .165, (-.2 - i * .05) * k), ink, .01, (0, .35 * k, 0))
    # pivot screw
    disc(.17, .09, (0, y - .07, 0), st, .03)
    disc(.12, .05, (0, y - .12, 0), enamel("sun"), .015)
    box((.17, .02, .032), (0, y - .147, 0), ink, .004, (0, .6, 0))
    r = 2.85
    take(name, 900 / (2 * r), ortho=True, turn=0, tilt=0, frame=((-r, 0, r), (r, 0, -r)), target=(0, 0, 0), marks={"pivot": (0, 0, 0)})


def scissors_a():
    scissors("scissors-a", "pink", 1)


def scissors_b():
    scissors("scissors-b", "orange", -1)


if __name__ == "__main__":
    reset()
    todo = sys.argv[1].replace("-", "_")
    globals()["card_" if todo == "card" else todo]()
