"""The street: doormats and what lies by them, a corner shop and its shutter, a
carrier bag in two layers, a moth, a balloon, one object per department and a lost sock.
`python street.py <name> [draft]`; see studio.py."""

from shop import *  # First: it loads bpy, which brings the next ones.

from bpy_extras.object_utils import world_to_camera_view
from PIL import ImageDraw, ImageFont

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


# Camera

def snap(name, px, turn=0, tilt=0, ortho=True, kb=70, pad=2, margin=1.0, box_=None, all_box=False):
    """Renders uncropped, crops to what is there and makes the long side `px`.
    Returns a function from a point in the scene to fractions of the picture, and the crop box."""
    meshed()
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    a, b = math.radians(turn), math.radians(tilt)
    side = Vector((math.cos(a), math.sin(a), 0))
    up = Vector((-math.sin(a) * math.sin(b), math.cos(a) * math.sin(b), math.cos(b)))
    pts, corners = [], []
    for o in bpy.context.scene.objects:
        if o.type in {"MESH", "CURVE", "FONT"} and not o.hide_render:
            e = o.evaluated_get(dg)
            corners += [e.matrix_world @ Vector(c) for c in e.bound_box]
            me = e.to_mesh()
            pts += [e.matrix_world @ v.co for v in me.vertices]
            e.to_mesh_clear()
    span = Vector([max(p[i] for p in corners) - min(p[i] for p in corners) for i in range(3)]).length
    ext = max(max(p.dot(d) for p in pts) - min(p.dot(d) for p in pts) for d in (side, up))
    size = math.ceil(px * span / ext * margin * (1 if ortho else .97))
    shoot(name, turn=turn, tilt=tilt, size=size, ortho=ortho, quality=100, crop=False, draft=DRAFT, samples=36)
    f = os.path.join(OUT, f"{name}.webp")
    im = Image.open(f).convert("RGBA")
    if all_box:  # Round everything, seen by this camera or not, so layers overlay
        sc = bpy.context.scene
        q = [world_to_camera_view(sc, sc.camera, p) for p in pts]
        W_, H_ = im.size
        box_ = (int(min(c.x for c in q) * W_) - pad, int((1 - max(c.y for c in q)) * H_) - pad,
                math.ceil(max(c.x for c in q) * W_) + pad, math.ceil((1 - min(c.y for c in q)) * H_) + pad)
    if box_ is None:
        l, t, r, bot = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        box_ = (max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, bot + pad))
    W, H = im.size
    out = im.crop(box_)
    want = px * (.45 if DRAFT else 1)
    k = want / max(out.size)
    out = out.resize((round(out.width * k), round(out.height * k)), Image.LANCZOS)
    for q in (86, 84, 82, 78, 72, 66, 58, 50):
        out.save(f, quality=q, method=6, alpha_quality=90)
        if os.path.getsize(f) <= kb * 1024:
            break
    print(f"{name}: {out.width}x{out.height}, {os.path.getsize(f) // 1024} KB, q{q}", file=sys.stderr)

    def frac(p):
        c = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, Vector(p))
        return ((c.x * W - box_[0]) / (box_[2] - box_[0]), ((1 - c.y) * H - box_[1]) / (box_[3] - box_[1]))
    return frac, box_


def meshed():
    """Curves report boxes far bigger than themselves, which would waste most of the frame."""
    curves = [o for o in bpy.context.scene.objects if o.type in {"CURVE", "FONT"}]
    if curves:
        bpy.context.view_layer.update()
        bpy.ops.object.select_all(action="DESELECT")
        for o in curves:
            o.select_set(True)
        bpy.context.view_layer.objects.active = curves[0]
        bpy.ops.object.convert(target="MESH")


def top(name, px, **k):
    return snap(name, px, tilt=89.9, **k)


# Fibres

def strands(items, mats, name="fibres"):
    """Many tiny bent three-sided hairs as one mesh. `items` are (root, direction, bend, length, radius, pick),
    where pick(point) names the material slot."""
    v, f, mi = [], [], []
    for root, d, bend, L, r, pick in items:
        d = d.normalized()
        a = d.orthogonal().normalized()
        b = d.cross(a)
        base = len(v)
        for j, (t, s) in enumerate(((0, 1), (.55, .85), (1, .3))):
            p = root + d * (L * t) + bend * (t * t * L)
            for i in range(3):
                q = i * 2 * PI / 3
                v.append(p + (a * math.cos(q) + b * math.sin(q)) * r * s)
        for j in range(2):
            m = pick(root + d * (L * (j + .5) / 2) + bend * (L * ((j + .5) / 2) ** 2))
            for i in range(3):
                k = base + j * 3
                f.append((k + i, k + (i + 1) % 3, k + 3 + (i + 1) % 3, k + 3 + i))
                mi.append(m)
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set("material_index", mi)
    me.polygons.foreach_set("use_smooth", [True] * len(f))
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def fur(objs, count, L, r, mats, seed=1, lean=.8, where=None):
    """Covers meshes in short hairs."""
    random.seed(seed)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    tris, areas = [], []
    for o in objs:
        e = o.evaluated_get(dg)
        me = e.to_mesh()
        me.calc_loop_triangles()
        mw = e.matrix_world.copy()
        nm = mw.to_3x3().inverted().transposed()
        for t in me.loop_triangles:
            p = [mw @ me.vertices[i].co for i in t.vertices]
            n = [(nm @ me.vertices[i].normal).normalized() for i in t.vertices]
            tris.append((p, n))
            areas.append((p[1] - p[0]).cross(p[2] - p[0]).length)
        e.to_mesh_clear()
    items = []
    for p, n in random.choices(tris, areas, k=count):
        u, w = random.random(), random.random()
        if u + w > 1:
            u, w = 1 - u, 1 - w
        at = p[0] + (p[1] - p[0]) * u + (p[2] - p[0]) * w
        if where and not where(at):
            continue
        nn = (n[0] * (1 - u - w) + n[1] * u + n[2] * w).normalized()
        rnd = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized()
        s = random.randrange(len(mats))
        items.append((at, nn + rnd * lean, rnd * .25, L * random.uniform(.6, 1.3), r, lambda q, s=s: s))
    return strands(items, mats)


# Doormats

def mat_(name, line1, line2):
    W, H, K = 3.6, 2.2, 300
    random.seed(sum(map(ord, name)))
    im = Image.new("L", (round(W * K), round(H * K)), 0)
    d = ImageDraw.Draw(im)
    lines = (line1, line2)
    size = 200
    while True:
        font = ImageFont.truetype(FONT, size)
        wide = max(d.textlength(t, font=font) for t in lines)
        if wide <= 2.82 * K and size <= .66 * K:
            break
        size -= 4
    for t, dy in zip(lines, (-.47, .47)):
        d.text((im.width / 2, im.height / 2 + dy * size * 1.04 - size * .02), t, 255, font, anchor="mm",
               stroke_width=3, stroke_fill=255)
    inset = .17 * K
    d.rounded_rectangle((inset, inset, im.width - inset, im.height - inset), .17 * K, outline=255, width=round(.06 * K))
    ink = im.load()

    def inked(x, y):
        i, j = int((x + W / 2) * K), int((H / 2 - y) * K)
        return 0 <= i < im.width and 0 <= j < im.height and ink[i, j] > 110

    def outline(t, grow_=0):
        pts = rounded(W + grow_, H + grow_, .2, 24)
        out = []
        for i in range(len(pts)):
            a, b = Vector(pts[i]), Vector(pts[(i + 1) % len(pts)])
            n = max(1, int((b - a).length / .025))
            for j in range(n):
                p = a.lerp(b, j / n)
                w = noise.noise(Vector((p.x * 9, p.y * 9, t))) * .022 + noise.noise(Vector((p.x * 27, p.y * 27, t))) * .012
                out.append((p.x * (1 + w / W * 2), p.y * (1 + w / H * 2)))
        return out

    def inside(x, y, m=0):
        r = .2
        qx, qy = abs(x) - (W / 2 - r), abs(y) - (H / 2 - r)
        dist = math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r
        return dist < m + noise.noise(Vector((x * 9, y * 9, .3))) * .022

    cols = ["#d9ad6a", "#c8964f", "#e6c288", "#b9833f", "#d2a15b", "#2e1462", "#3b1c78", "#24104c"]
    mats = [mat(c, .85) for c in cols]
    # The backing, printed too, so nothing pale shows between the fibres
    pts = outline(1, -.05)
    n = len(pts)
    v = [(x, y, z) for z in (0, .09) for x, y in pts]
    mesh(v, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))], mat("#9a6c33", .9), flat=True)
    big = Image.new("RGB", im.size, "#a97a3d")
    big.paste("#2a1158", (0, 0), im)
    f = os.path.join(TMP, "coir.png")
    big.save(f)
    mesh([(x, y, .093) for x, y in pts], [tuple(range(n))], picture(f, .95),
         uv=[((x + W / 2) / W, (y + H / 2) / H) for x, y in pts], flat=True)

    def pick_for(s, dk):
        return lambda q: 5 + dk if inked(q.x, q.y) else s
    items = []
    step = .0182
    nx, ny = int((W + .1) / step), int((H + .1) / step)
    for i in range(nx):
        for j in range(ny):
            x = -W / 2 - .05 + (i + random.random()) * step
            y = -H / 2 - .05 + (j + random.random()) * step
            if not inside(x, y, -.012):
                continue
            a = random.uniform(0, 2 * PI)
            clump = noise.noise(Vector((x * 5, y * 5, 2)))
            tilt_ = random.uniform(.35, 1.25)
            dr = Vector((math.cos(a) * math.sin(tilt_), math.sin(a) * math.sin(tilt_), math.cos(tilt_)))
            s = random.choices(range(5), (4, 3 - 2 * clump, 2 + 2 * clump, 1, 3))[0]
            z = .085 + noise.noise(Vector((x * 14, y * 14, 5))) * .012
            L = random.uniform(.05, .085)
            items.append((Vector((x, y, z)), dr, Vector((random.uniform(-.3, .3), random.uniform(-.3, .3), -.15)),
                          L, .0068, pick_for(s, random.choices((0, 1, 2), (5, 2, 3))[0])))
    # A ragged fringe round the edge
    edge = outline(1, -.06)
    for k in range(2600):
        x, y = random.choice(edge)
        o = Vector((x / (W / 2) if abs(x) > W / 2 - .12 else 0, y / (H / 2) if abs(y) > H / 2 - .12 else 0, 0))
        o = o.normalized() + Vector((random.uniform(-.7, .7), random.uniform(-.7, .7), random.uniform(0, .5)))
        items.append((Vector((x, y, .06)), o, Vector((0, 0, -.1)), random.uniform(.03, .07), .0058,
                      pick_for(random.randrange(5), 0)))
    strands(items, mats)
    top(name, 1100, kb=170)


def mat_back():
    mat_("mat-back", "Welcome", "back")


def mat_in():
    mat_("mat-in", "Come", "on in")


def mat_key():
    mat_("mat-key", "Look", "under here")


def mat_post():
    mat_("mat-post", "Post", "for you")


def mat_home():
    mat_("mat-home", "Make yourself", "at home")


# By the mats

def shoe_half(y, y0, y1, heel, ball_, waist=0.0):
    """Half the width of a foot shaped outline at y, heel at y0, toe at y1."""
    u = (y - y0) / (y1 - y0)
    if u <= 0 or u >= 1:
        return 0
    w = heel + (ball_ - heel) * min(1, max(0, (u - .3) / .4)) - waist * math.exp(-((u - .42) / .13) ** 2)
    end = (1 - (1 - min(1, u / .17)) ** 2) ** .5 if u < .5 else (1 - (1 - min(1, (1 - u) / .28)) ** 2) ** .5
    return w * end


def footprint(y0, y1, heel, ball_, waist=0.0, grow_=0.0, n=60):
    ys = [y0 + (y1 - y0) * (1 - math.cos(PI * i / n)) / 2 for i in range(n + 1)]
    r = [(shoe_half(y, y0, y1, heel, ball_, waist) + (grow_ if 0 < i < n else 0),
          y - grow_ if i == 0 else y + grow_ if i == n else y) for i, y in enumerate(ys)]
    return r + [(-x, y) for x, y in r[-2:0:-1]]


def slab(pts, z0, z1, m, bevel=.04):
    n = len(pts)
    v = [(x, y, z) for z in (z0, z1) for x, y in pts]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    f += [tuple(range(n)), tuple(range(n, 2 * n))]
    return finish(mesh(v, f, m, flat=True), None, bevel)


def dome(y0, y1, half, height, z, m, k=24, n=80, flat=.75, ends=True):
    """An upper: arches across the foot, `half(y)` wide and `height(y)` high."""
    rings = []
    for i in range(n + 1):
        y = y0 + (y1 - y0) * (1 - math.cos(PI * i / n)) / 2
        w, h = max(.01, half(y)), max(.01, height(y))
        ring_ = []
        for j in range(k):
            t = PI * j / (k - 1)
            c, s = math.cos(t), math.sin(t)
            ring_.append((w * math.copysign(abs(c) ** flat, c), y, z + h * s ** flat))
        rings.append(ring_)
    return loft(rings, m, ends)


def sneakers():
    o, o2 = satin("orange"), gloss("orange")
    white, v = gloss("white"), satin("violet")
    dark = mat("violet_ink", .8)
    y0, y1 = -1.25, 1.25

    def hw(y):
        return shoe_half(y, y0 + .05, y1 - .05, .42, .53, .06)

    def interp(y, pts):
        for (a, p), (b, q) in zip(pts, pts[1:]):
            if y <= b:
                t = max(0, (y - a) / (b - a))
                return p + (q - p) * t * t * (3 - 2 * t)
        return pts[-1][1]

    def hh(y):
        end = min(1, (y - y0 - .05) / .2, (y1 - .05 - y) / .35)
        return interp(y, ((y0, .52), (-.6, .5), (-.1, .56), (.5, .34), (1.25, .24))) * max(0, 1 - (1 - max(0, end)) ** 2) ** .5

    def shoe(s):
        g = [slab(footprint(y0, y1, .46, .575, .06), .0, .2, white, .07),
             slab(footprint(y0, y1, .46, .575, .06, .012), .075, .1, mat("violet", .5), .008),
             dome(y0 + .05, y1 - .05, hw, hh, .18, o)]
        # Rubber toe bumper
        g.append(dome(.78, y1 - .02, lambda y: hw(y) + .018 if y < y1 - .1 else hw(y) + .012, lambda y: hh(y) + .02, .18, white))
        # The opening, lined dark, with a padded collar
        oval = [(.285 * math.cos(t), -.66 + .41 * math.sin(t)) for t in [2 * PI * i / 40 for i in range(40)]]
        g.append(slab(oval, .55, .715, dark, .02))
        g.append(slab([(x * .76, (yy + .66) * .78 - .78) for x, yy in oval], .66, .722, satin("peach"), .012))
        g.append(tube([(x, yy, .72) for x, yy in oval[::4]], .095, satin("violet_light"), True))
        # Heel tab
        g.append(box((.17, .12, .2), (0, -1.1, .72), v, .05))
        # Tongue
        g.append(slab(rounded(.4, .5, .17), 0, .09, satin("#ff8a55"), .035))
        g[-1].location, g[-1].rotation_euler = (0, -.17, .72), (-.1, 0, 0)
        # Eyestay strips and laces
        ys = (.02, .22, .42, .62)
        def top_z(x, y):
            w, h = hw(y), hh(y)
            c = min(1, abs(x) / w) ** (1 / .75)
            z = .18 + h * (1 - c * c) ** .375
            if y < .12:
                z = max(z, .81 - (y + .17) * .1) if abs(x) < .22 else z
            return z
        for sx in (-1, 1):
            g.append(tube([(sx * (.2 + .02 * i), y, top_z(sx * .24, y) - .005) for i, y in enumerate((-.1, .2, .45, .68))], .045, o2))
            for y in ys:
                g.append(cyl(.047, .03, (sx * .235, y, top_z(.235, y) + .035), steel(), .01))
        lace = mat("violet", .55)
        for i, y in enumerate(ys[:-1]):
            for sx in (-1, 1):
                a, b = (sx * .235, y), (-sx * .235, ys[i + 1])
                mid = (0, (y + ys[i + 1]) / 2)
                g.append(tube([(a[0], a[1], top_z(a[0], a[1]) + .05), (mid[0], mid[1], top_z(0, mid[1]) + .075 + .015 * sx),
                               (b[0], b[1], top_z(b[0], b[1]) + .05)], .034, lace))
        z = top_z(0, .0) + .09
        for sx in (-1, 1):
            g.append(tube([(0, .01, z), (sx * .2, .14, z + .04), (sx * .34, .02, z - .03), (sx * .2, -.07, z), (0, .01, z + .01)], .036, lace))
            g.append(tube([(0, .01, z), (sx * .14, -.14, z), (sx * .3, -.27, z - .1), (sx * .4, -.33, z - .2)], .032, lace))
            g.append(cyl(.036, .09, (sx * .42, -.35, z - .22), white, .012, (PI / 2, 0, sx * -.9)))
        g.append(ball(.07, (0, .01, z + .01), v, (1.2, 1, .8)))
        # Stitched seam round the toe
        for i in range(13):
            x = -.34 + .68 * i / 12
            y = .76 - .12 * (x / .34) ** 2 * -1 - .14
            g.append(ball(.016, (x, y + .12 * (1 - (x / .34) ** 2) - .06, top_z(x, y + .06) + .004), mat("paper", .6)))
        pose(g, (0, 0, s * .07), (s * .68, 0 if s < 0 else .14, 0))
    shoe(-1)
    shoe(1)
    top("sneakers", 500)


def doorkey():
    brass = mat("#f0b840", .28, 1)
    v = gloss("violet")
    # Head, with a hole for the split ring at its end
    hole = [(-.45 + .13 * math.cos(t), .13 * math.sin(t)) for t in [2 * PI * i / 48 for i in range(48)]]
    shape(rounded(1.3, 1.3, .6, 24), .2, (-1.0, 0, .16), v, .08, rot=(0, 0, 0), holes=[hole[::-1]])
    ring(.175, .035, (-1.45, 0, .34), steel("sun"))
    ring(.27, .04, (-.78, 0, .34), satin("violet_light"))
    shape(rounded(.34, .34, .165, 16), .05, (-.78, 0, .35), satin("violet_light"), .025, rot=(0, 0, 0))
    # Shank and blade
    side = (0, PI / 2, 0)
    cyl(.22, .16, (-.3, 0, .16), brass, .05, side)
    cyl(.17, .12, (-.14, 0, .16), brass, .035, side)
    blade = [(-.15, -.13), (-.15, .13), (1.55, .13), (1.74, 0), (1.55, -.13), (1.45, -.13), (1.45, -.44), (1.3, -.44),
             (1.22, -.3), (1.12, -.44), (.99, -.44), (.99, -.2), (.86, -.2), (.86, -.36), (.7, -.36), (.62, -.13)]
    shape(blade, .12, (0, 0, .16), brass, .05, rot=(0, 0, 0))
    box((1.45, .045, .03), (.66, .035, .26), mat("#b9821f", .35, 1), .012)
    # A little split ring
    ring(.36, .045, (-1.8, -.08, .15), steel(), (0, .2, 0))
    ring(.36, .045, (-1.83, -.1, .22), steel(), (0, .2, 0))
    pose(everything(), (0, 0, math.radians(28)))
    top("doorkey", 500)


def post():
    W, H = 2.2, 1.45

    def envelope(c, fold, at, a, front):
        g = [slab(rounded(W, H, .07, 6), 0, .08, paper(c), .028)]
        hem = mat(fold, .8)
        if front:
            # Address bars, stamp and cancel waves
            for i, L in enumerate((.82, .62, .7)):
                g.append(slab([(x + -.3 + L / 2, y - .04 - i * .17) for x, y in rounded(L, .075, .037, 5)], .078, .09, mat("violet_ink", .6), .004))
            sx, sy = .68, .33
            teeth = []
            for k, (ax, ay, bx, by) in enumerate(((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1))):
                for i in range(48):
                    t = i / 48
                    px, py = ax + (bx - ax) * t, ay + (by - ay) * t
                    d = .028 * abs(math.sin(PI * t * 6))
                    nx, ny = (0, -1) if k == 0 else (1, 0) if k == 1 else (0, 1) if k == 2 else (-1, 0)
                    teeth.append((sx + px * .24 - nx * d, sy + py * .27 - ny * d))
            g.append(slab(teeth, .08, .1, mat("white", .7), .003))
            g.append(slab([(x + sx, y + sy) for x, y in rounded(.32, .38, .02, 3)], .1, .11, mat("violet", .5), .004))
            for j in range(3):
                g.append(tube([(.12 + i * .075, .42 - j * .11 + .025 * math.sin(i * 1.9), .105) for i in range(6)], .012, mat("#6b6478", .7)))
            g.append(ring(.17, .012, (.24, .31, .1), mat("#6b6478", .7)))
        else:
            tri = soft([(-W / 2 + .03, H / 2 - .03), (0, -.1), (W / 2 - .03, H / 2 - .03)], .14, 8, False)
            g.append(slab(tri, .072, .098, paper(c), .008))
            g.append(tube([(x, y, .1) for x, y in ((-W / 2 + .05, H / 2 - .05), (-.13, .01), (0, -.085), (.13, .01), (W / 2 - .05, H / 2 - .05))], .011, hem))
            for s in (-1, 1):
                g.append(tube([(s * (W / 2 - .05), -H / 2 + .05, .083), (s * .42, -.12, .083)], .008, hem))
        pose(g, (0, 0, a), at)
    pivot = Vector((0, -1.6, 0))

    def fan(deg, z, c, fold, front=False):
        a = math.radians(deg)
        p = pivot + Vector((-math.sin(a), math.cos(a), 0)) * 1.75
        envelope(c, fold, (p.x, p.y, z), a, front)
    fan(25, 0, "#a9c0ff", "#7f99e6")
    fan(4, .1, "pink", "#e58cbc")
    fan(-18, .2, "#fbf6ea", "#d9d0bd", True)
    top("post", 500)


def slippers():
    pink = [mat("#f8a8d2", .9), mat("#ffc4e2", .9), mat("#f28cc2", .9)]
    y0, y1 = -1.15, 1.15

    def shoe(s):
        g = [slab(footprint(y0, y1, .46, .6), 0, .12, satin("violet_light"), .045),
             slab(footprint(y0 + .03, y1 - .03, .43, .57), .1, .24, mat("#ffe0c8", .9), .055)]

        def hw(y):
            return max(.02, shoe_half(y, y0 - .02, y1 + .02, .48, .63)) if y > .0 else shoe_half(.0, y0 - .02, y1 + .02, .48, .63)
        d = dome(-.08, y1 - .03, hw, lambda y: .5 * (max(0, 1 - ((y - .28) / .9) ** 2)) ** .5 + .02, .16, pink[0], flat=.8)
        roll = tube([(hw(.0) * math.cos(t), -.08, .17 + .52 * math.sin(t)) for t in [PI * i / 8 for i in range(9)]], .1, pink[0])
        path = [(.43, -.1), (.42, -.5), (.38, -.86), (.24, -1.04), (0, -1.1), (-.24, -1.04), (-.38, -.86), (-.42, -.5), (-.43, -.1)]
        heel = tube([(x, y, .24) for x, y in path], .09, pink[0])
        hair = fur([d, roll], 16000, .07, .0065, pink, seed=3 + s, lean=.9)
        hair2 = fur([heel], 3500, .055, .006, pink, seed=9 + s, lean=.9)
        pom = ball(.19, (0, .34, .72), pink[1])
        hair3 = fur([pom], 3200, .085, .0065, [mat("white", .9), mat("#fff3f9", .9)], seed=5 + s, lean=.6)
        pom.data.materials.clear()
        pom.data.materials.append(mat("white", .9))
        for i in range(34):
            t = PI * (1.0 + i / 33)
            g.append(ball(.014, (.27 * math.cos(t), -.55 + .4 * math.sin(t), .242), mat("#e58cbc", .7), (1, 1, .5)))
        pose(g + [d, roll, heel, hair, hair2, pom, hair3], (0, 0, s * .09), (s * .74, 0 if s > 0 else .12, 0))
    shoe(-1)
    shoe(1)
    top("slippers", 500)


def boots():
    y = gloss("sun")
    welt = satin("orange")
    y0, y1 = -.95, 1.2

    def shoe(s):
        g = [slab(footprint(y0, y1, .53, .62, .03), 0, .17, welt, .06)]
        for i in range(22):
            yy = y0 + .1 + (y1 - y0 - .2) * i / 21
            for sx in (-1, 1):
                g.append(box((.08, .045, .1), (sx * (shoe_half(yy, y0, y1, .53, .62, .03) + .004), yy, .075), welt, .016))
        g.append(dome(y0 + .07, y1 - .06, lambda t: shoe_half(t, y0 + .05, y1 - .04, .49, .57, .03),
                      lambda t: (.66 if t < .15 else .66 - .2 * min(1, (t - .15) / .45)) * min(1, max(0, (y1 - .05 - t)) / .42) ** .45, .15, y, flat=.8))
        g.append(tube([(x, t, .2) for x, t in footprint(y0 + .05, y1 - .05, .49, .575, .03, n=30)[::3]], .03, gloss("sun"), True))
        # The leg, open at the top
        cy = -.38
        g.append(lathe([(.46, .3), (.45, .9), (.53, 1.65), (.55, 1.72), (.52, 1.76), (.46, 1.74), (.43, 1.6), (.38, .8), (0, .7)], y, (0, cy, 0), r=.03, scale=(1, 1.08, 1)))
        g.append(lathe([(.45, 1.68), (.4, 1.3), (.38, .98), (0, .9)], mat("violet", .7), (0, cy, 0), r=0, scale=(1, 1.08, 1)))
        g.append(ring(.535, .045, (0, cy, 1.72), welt))
        g[-1].scale = (1, 1.08, 1)
        g.append(box((.2, .1, .1), (0, cy - .61, 1.74), gloss("violet"), .04))
        g.append(box((.28, .06, .08), (s * .0, cy + .58, 1.72), gloss("violet"), .028))
        # A strap and buckle across the instep
        g.append(tube([(-.54, .34, .3), (-.38, .34, .64), (0, .34, .75), (.38, .34, .64), (.54, .34, .3)], .075, gloss("violet")))
        g.append(ring(.085, .028, (s * .3, .34, .73), steel()))
        g[-1].rotation_euler = (0, s * .55, 0)
        pose(g, (0, 0, s * .08), (s * .72, 0 if s < 0 else .1, 0))
    shoe(-1)
    shoe(1)
    top("boots", 500)


# The shop

OPEN = (-1.7, .14, 1.7, 2.14)  # The window and door: left, bottom, right, top.


def panel(x0, z0, x1, z1, y, d, m, bevel=.03):
    return box((x1 - x0, d, z1 - z0), ((x0 + x1) / 2, y, (z0 + z1) / 2), m, bevel)


def leaves(x, z, n, seed, c1="leaf", c2="#2fa571"):
    random.seed(seed)
    for i in range(n):
        a = random.uniform(-.7, .7)
        L = random.uniform(.2, .42)
        e = ball(1, (x + math.sin(a) * L * .35, -.35 + random.uniform(-.1, .1), z + math.cos(a) * L * .75),
                 gloss(c1 if i % 2 else c2), (.075, .035, L * .45))
        e.rotation_euler = (random.uniform(-.2, .2), a, 0)


def shopfront():
    v, vd, vl = gloss("violet"), satin("violet_deep"), gloss("violet_light")
    o, pp = satin("orange"), satin("paper")
    x0, z0, x1, z1 = OPEN
    # Step
    panel(-2.2, 0, 2.2, .14, -.25, .9, satin("violet_pale"), .045)
    # Woodwork round the opening
    for s in (-1, 1):
        panel(min(s * 1.7, s * 2.14), .14, max(s * 1.7, s * 2.14), 3.7, 0, .34, v, .05)
        panel(min(s * 1.8, s * 2.04), .5, max(s * 1.8, s * 2.04), 2.0, -.18, .06, vd, .025)
        panel(min(s * 1.7, s * 2.17), .14, max(s * 1.7, s * 2.17), .42, -.04, .44, vd, .04)
    panel(-1.72, z1, 1.72, 3.7, .02, .3, v, .02)
    # Cornice
    panel(-2.2, 3.68, 2.2, 3.8, -.06, .5, vl, .035)
    panel(-2.14, 3.8, 2.14, 3.9, -.02, .42, vd, .035)
    # The blank fascia in its frame
    panel(-1.98, 2.8, 1.98, 3.64, -.17, .1, vd, .045)
    shape(rounded(3.78, .68, .07), .04, (0, -.235, 3.22), mat("paper", .55), .012)
    for s in (-1, 1):
        ball(.05, (s * 2.06, -.19, 3.22), gloss("sun"))
    # The awning: a sloped striped roof with scallops
    n, w = 11, 4.3 / 11
    for i in range(n):
        x = -2.15 + w * (i + .5)
        m = o if i % 2 == 0 else pp
        path = [(x, -.14, 2.76), (x, -.3, 2.73), (x, -.5, 2.6), (x, -.66, 2.46), (x, -.7, 2.4)]
        sweep(curve(path, 8), rounded(w - .008, .07, .03, 4), m, up=(0, 0, 1))
        r = w / 2 - .006
        pts = [(-r, .2), (-r, .0)] + arc(r, 180, 360, 24)[1:] + [(r, .2)]
        k = r * .8 / r
        pts = [(a, b if b >= 0 else b * .82) for a, b in pts]
        shape(pts, .05, (x, -.71, 2.34), m, .016)
    tube([(-2.15, -.71, 2.5), (2.15, -.71, 2.5)], .035, vd)
    # Inside: a warm room
    panel(x0, z0, x1, z1, .62, .1, mat("#ffd096", .9, glow=.34), 0)
    panel(x0, z0, x1, .42, .4, .5, mat("#c9824a", .7), .02)
    for s in (x0 - .05, x1 + .05):
        box((.1, .7, z1 - z0), (s, .3, (z0 + z1) / 2), mat("#f0a868", .9), .01)
    # Shelves and boxes
    random.seed(12)
    for z in (.78, 1.33):
        panel(x0 + .1, z - .06, .42, z, .4, .36, satin("sand"), .015)
        x = x0 + .22
        cols = ["violet", "pink", "royal", "sun", "leaf", "orange", "paper"]
        random.shuffle(cols)
        for c in cols[:5]:
            bw, bh = random.uniform(.24, .34), random.uniform(.2, .4)
            panel(x, z, x + bw, z + bh, .36, .24, satin(c), .035)
            shape(rounded(bw * .55, bh * .28, .02), .01, (x + bw / 2, .235, z + bh * .52), mat("paper" if c != "paper" else "violet", .7), .003)
            x += bw + .09
    # A hanging lamp
    tube([(-.7, .2, z1), (-.7, .2, 1.98)], .014, mat("ink", .5))
    lathe([(0, 1.99), (.07, 1.98), (.2, 1.82), (.21, 1.78), (0, 1.8)], gloss("violet"), (-.7, .2, 0), r=.02)
    ball(.085, (-.7, .2, 1.77), mat("#fff0c0", .4, glow=2.2))
    # Window frame and sill
    wx0, wx1 = x0, .55
    wood = gloss("violet_light")
    panel(wx0, .14, wx1, .56, -.02, .24, v, .04)
    shape(rounded(wx1 - wx0 - .3, .2, .05), .03, ((wx0 + wx1) / 2, -.15, .34), vd, .012)
    panel(wx0, .54, wx1 + .03, .64, -.08, .34, wood, .03)
    for a, b in ((wx0, wx0 + .09), (wx1 - .09, wx1), ((wx0 + wx1) / 2 - .03, (wx0 + wx1) / 2 + .03)):
        panel(a, .62, b, z1, -.03, .1, wood, .02)
    panel(wx0, z1 - .09, wx1, z1, -.03, .12, wood, .02)
    panel(wx0, 1.76, wx1, 1.81, -.02, .07, wood, .015)
    # Door
    dx0, dx1 = .58, x1
    for a, b in ((dx0, dx0 + .17), (dx1 - .17, dx1)):
        panel(a, .14, b, z1, -.02, .14, v, .035)
    panel(dx0 + .1, z1 - .18, dx1 - .1, z1, -.02, .13, v, .03)
    panel(dx0 + .1, .14, dx1 - .1, .72, -.02, .13, v, .03)
    shape(rounded(.62, .34, .07), .03, ((dx0 + dx1) / 2, -.095, .43), vd, .014)
    panel(dx0 - .04, .14, dx0 + .03, z1, -.08, .1, vd, .015)
    cyl(.035, .1, (dx0 + .28, -.13, 1.08), steel("sun"), .01, FRONT)
    tube([(dx0 + .28, -.17, 1.3), (dx0 + .28, -.21, 1.1), (dx0 + .28, -.17, .9)], .035, steel("sun"))
    # Reflections on the glass
    glint = mat("white", .3)
    glint.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = .17
    for a, b, lo, hi in ((-1.45, .2, .7, 2.0), (-1.12, .07, .7, 2.0), (-.3, .1, .7, 2.0), (.9, .14, .8, 1.9)):
        mesh([(a, -.01, lo), (a + b, -.01, lo), (a + b + .34, -.01, hi), (a + .34, -.01, hi)], [(0, 1, 2, 3)], glint, flat=True)
    # Two plants on the step
    for s, seed in ((-1, 2), (1, 7)):
        x = s * 1.95
        lathe([(0, .14), (.17, .14), (.225, .5), (.25, .51), (.25, .58), (.2, .58), (0, .55)], gloss("orange" if s < 0 else "pink"), (x, -.42, 0), r=.025)
        leaves(x, .55, 13, seed)
    frac, _ = top_front("shopfront", 1200, kb=110)
    fx = [frac((-1.89, -.26, 3.56)), frac((1.89, -.26, 2.88))]
    op = [frac((x0, 0, z1)), frac((x1, 0, z0))]
    print("MEASURE fascia", [tuple(round(c, 4) for c in p) for p in fx], file=sys.stderr)
    print("MEASURE opening", [tuple(round(c, 4) for c in p) for p in op], file=sys.stderr)


def top_front(name, px, **k):
    return snap(name, px, pad=1, **k)


def shutter():
    x0, z0, x1, z1 = OPEN
    W, H = x1 - x0, z1 - z0
    pink = gloss("pink")
    # One corrugated skin
    n, slats, bar = 420, 13, .2
    pitch = (H - bar) / slats
    v, f = [], []
    for j in range(n + 1):
        z = bar + (H - bar) * j / n
        u = ((z - bar) / pitch) % 1
        d = .075 * math.sin(PI * u) ** .55 if 0 < u < 1 else 0
        for x in (-W / 2, W / 2):
            v.append((x, -d, z))
        if j < n:
            f.append((2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2))
    mesh(v, f, pink)
    for j in range(1, slats):
        box((W, .02, .014), (0, -.006, bar + j * pitch), mat("#c96b9b", .5), .003)
    for s in (-1, 1):
        panel(min(s * W / 2, s * (W / 2 - .09)), 0, max(s * W / 2, s * (W / 2 - .09)), H, -.09, .06, satin("#e79ac4"), .018)
    panel(-W / 2, 0, W / 2, bar + .02, -.08, .14, gloss("violet"), .035)
    for x in (-1.45, -1.3, 1.3, 1.45):
        cyl(.024, .03, (x, -.16, bar / 2), steel(), .006, FRONT)
    shape(rounded(.5, .12, .05), .03, (0, -.165, bar / 2), mat("violet_ink", .5), .012)
    tube([(-.19, -.18, bar / 2 + .02), (-.17, -.25, bar / 2 - .01), (.17, -.25, bar / 2 - .01), (.19, -.18, bar / 2 + .02)], .035, gloss("sun"))
    top_front("shutter", round(1200 * W / 4.4), kb=70)


# The carrier bag

BW, BD, BH = 2.2, .95, 2.4


def bag_parts():
    """Returns the far half and the near half, built the same way every time."""
    out, peach = mat("violet", .55, bump=.08), mat("peach", .8, glow=.16, bump=.08)
    paper_ = mat("paper", .6)
    orange = mat("orange", .6, bump=.5)
    w, d = BW / 2, BD / 2

    def wall(pts, inward):
        """A sheet of card: violet outside, peach inside. `pts` run bottom to top in strips."""
        n = Vector(inward) * .012
        k = len(pts)
        g = []
        for off, m in ((Vector((0, 0, 0)), out), (n, peach)):
            v = [Vector(p) + off for strip in pts for p in strip]
            c = len(pts[0])
            f = [(i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j) for i in range(k - 1) for j in range(c - 1)]
            g.append(mesh(v, f, m, flat=True))
        return g

    def rect(y, inward):
        return wall([[(x, y, 0), (x, y, BH)] for x in (-w, w)], inward)

    def side(s):
        # A gusset, creased down the middle
        cols = []
        for y, dent in ((-d, 0), (0, 1), (d, 0)):
            cols.append([(s * (w - (0 if not dent else .03)), y, 0),
                         (s * (w - .05 * dent), y, .42),
                         (s * (w - .2 * dent), y, BH - (.05 if dent else 0))])
        return wall(cols, (-s, 0, 0))

    def hem(a, b):
        return tube([a, b], .014, out)

    def handle(y, lean):
        z = BH - .2
        p = [(-.5, y, z), (-.52, y + lean * .3, BH + .25), (-.34, y + lean, BH + .72), (0, y + lean * 1.2, BH + .86),
             (.34, y + lean, BH + .72), (.52, y + lean * .3, BH + .25), (.5, y, z)]
        g = [tube(p, .048, orange)]
        for x in (-.5, .5):
            for off in (-.022, .022):
                g.append(ring(.07, .022, (x, y + off, z), satin("violet_deep"), FRONT))
            g.append(ball(.066, (x, y + (.03 if y > 0 else -.03), z), orange))
        return g

    back = rect(d, (0, -1, 0)) + side(-1)
    back += wall([[(x, -d + .02, .012), (x, d - .02, .012)] for x in (-w + .02, w - .07)], (0, 0, 1))
    back += [hem((-w, d, BH), (w, d, BH)), hem((-w, -d, BH), (-w + .2, 0, BH - .05)), hem((-w + .2, 0, BH - .05), (-w, d, BH))]
    back += [hem((-w, d, 0), (-w, d, BH))]
    back += handle(d - .03, .06)
    front = rect(-d, (0, 1, 0)) + side(1)
    front += [hem((-w, -d, BH), (w, -d, BH)), hem((w, -d, BH), (w - .2, 0, BH - .05)), hem((w - .2, 0, BH - .05), (w, d, BH))]
    front += [hem((-w, -d, 0), (-w, -d, BH)), hem((w, -d, 0), (w, -d, BH)), hem((w, d, 0), (w, d, BH))]
    front += [hem((-w, -d, 0), (w, -d, 0))]
    front += handle(-d - .045, -.16)
    # The mark: two cards, the front one leaning
    white = mat("paper", .55)
    cw, ch = .66, .9
    front.append(shape(rounded(cw, ch, .12), .014, (-.2, -d - .012, 1.17), white, .006))
    lean = math.radians(12)
    pts = rot2(rounded(cw, ch, .12), -lean)
    gap = rot2(rounded(cw + .12, ch + .12, .17), -lean)
    front.append(shape(gap, .01, (.18, -d - .03, 1.02), mat("violet", .55), .002))
    front.append(shape(pts, .014, (.18, -d - .045, 1.02), white, .006))
    return back, front


def bag(layer):
    back, front = bag_parts()
    for o in (front if layer == "back" else back):
        o.visible_camera = False
    # Both layers share one camera and one crop box, found from the shapes themselves
    frac, _ = snap(f"bag-{layer}", 900, turn=14, tilt=14, ortho=False, kb=70, all_box=True)
    w, d = BW / 2, BD / 2
    for n, p in (("front-left", (-w, -d, BH)), ("front-mid", (0, -d, BH)), ("front-right", (w, -d, BH)),
                 ("back-left", (-w, d, BH)), ("back-right", (w, d, BH)), ("foot", (0, -d, 0))):
        print("MEASURE", n, tuple(round(c, 4) for c in frac(p)), file=sys.stderr)


def bag_back():
    bag("back")


def bag_front():
    bag("front")


# Departments

def dept(name, turn, tilt):
    snap(name, 800, turn=turn, tilt=tilt, ortho=False, kb=60)


def extrude(pts, d, m, bevel=.03, y=0):
    """A front outline (x, z) pushed back through the depth."""
    n = len(pts)
    v = [(x, y + s * d / 2, z) for s in (-1, 1) for x, z in pts]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    f += [tuple(range(n)), tuple(range(n, 2 * n))]
    return finish(mesh(v, f, m, flat=True), None, bevel)


def cutter():
    house = [(-.82, -.82), (.82, -.82), (.82, .2), (1.02, .2), (.0, 1.08), (-1.02, .2), (-.82, .2)]
    path = soft(house, .14, 6, True)
    ring_ = [(x, y, .34) for x, y in path]
    sweep(ring_, rounded(.075, .66, .03, 4), steel("white", .2), closed=True)
    sweep([(x, y, .68) for x, y in path], rounded(.17, .13, .06, 5), gloss("orange"), closed=True)
    sweep([(x, y, .05) for x, y in path], rounded(.1, .08, .035, 4), steel("white", .2), closed=True)
    # The biscuit that came out of it, iced, leaning on the front
    k = .72
    dough = mat("#dd9a4e", .75, bump=.5)
    g = [shape(rot2(soft(house, .16, 6, True), 0, k=k), .17, (0, 0, 0), dough, .06)]
    icing = [(-.64, -.64), (.64, -.64), (.64, .3), (.0, .82), (-.64, .3)]
    g.append(shape(rot2(soft(icing, .16, 6, True), 0, k=k), .03, (0, -.15, 0), gloss("pink"), .025))
    g.append(shape(rounded(.28, .42, .13), .02, (0, -.205, -.27), gloss("violet"), .018))
    for x in (-.27, .27):
        g.append(shape(rounded(.18, .18, .05), .02, (x, -.205, .08), gloss("paper"), .015))
    g.append(ball(.07, (0, -.19, .37), gloss("sun"), (1, .6, 1)))
    for x, z, c, a in ((-.3, .3, "royal", .7), (.25, .34, "leaf", -.6), (-.14, .46, "orange", -.3), (.12, .5, "violet", .9), (.36, -.3, "sun", .4), (-.33, -.3, "royal", -.9)):
        g.append(box((.11, .035, .035), (x, -.2, z), gloss(c), .016, (0, a, 0)))
    pose(g, (-.3, .06, -.1), (.62, -1.14, .6))
    random.seed(3)
    for i in range(16):
        ball(random.uniform(.015, .038), (random.uniform(-.9, .1), random.uniform(-1.45, -1.05), .02), dough)
    dept("cutter", 14, 27)


def schoolbus():
    y, o, v = gloss("sun"), gloss("orange"), gloss("violet")
    st, glass = steel(), mat("#24134f", .07, coat=1)
    white = mat("white", .25)
    box((2.45, 1.36, 1.38), (-.33, 0, 1.17), y, .26)
    box((2.3, 1.22, .2), (-.35, 0, 1.88), gloss("#ffd66b"), .095)
    box((.8, 1.24, .66), (1.14, 0, .81), y, .22)
    for z, d, c in ((.93, .09, v), (.71, .045, o)):
        box((2.47, 1.385, d), (-.33, 0, z), c, .012)
    for s in (-1, 1):
        for i in range(4):
            x = -1.27 + i * .52
            shape(rounded(.4, .48, .09), .03, (x, s * .685, 1.43), glass, .018)
            if s < 0:
                tube([(x - .11, -.722, 1.43), (x + .02, -.722, 1.57)], .022, white)
        for x in (-.98, 1.02):
            cyl(.37, .26, (x, s * .66, .37), mat("#221d2e", .55), .09, FRONT)
            cyl(.19, .28, (x, s * .675, .37), mat("paper", .3), .05, FRONT)
            cyl(.075, .32, (x, s * .68, .37), o, .025, FRONT)
            sweep([(x + .45 * math.cos(math.radians(a)), s * .68, .37 + .45 * math.sin(math.radians(a))) for a in range(0, 181, 12)],
                  rounded(.11, .16, .045, 4), v, up=(0, 1, 0))
    # A door, and a face on the front
    shape(rounded(.3, .94, .09), .025, (.66, -.69, 1.18), v, .014)
    shape(rounded(.19, .42, .06), .02, (.66, -.715, 1.36), glass, .01)
    box((.05, 1.14, .54), (.885, 0, 1.5), glass, .022)
    box((.06, .05, .55), (.9, 0, 1.5), y, .018)
    for s in (-1, 1):
        cyl(.135, .08, (1.54, s * .39, .86), st, .025, (0, PI / 2, 0))
        ball(.1, (1.565, s * .39, .86), mat("#fff3c4", .15, coat=1, glow=.5), (.55, 1, 1))
        ball(.055, (1.55, s * .5, .65), o, (.55, 1, 1))
        tube([(.93, s * .62, 1.45), (1.06, s * .82, 1.5), (1.06, s * .84, 1.36)], .028, v)
        ball(.1, (1.06, s * .84, 1.3), v, (.55, 1, 1.25))
    for z in (.93, .81, .69):
        box((.05, .42, .05), (1.545, 0, z), v, .018)
    box((.2, 1.38, .17), (1.54, 0, .45), st, .075)
    box((.2, 1.38, .17), (-1.56, 0, .45), st, .075)
    for x, c in ((.62, "orange"), (-1.3, "pink")):
        for yy in (-.4, .4):
            ball(.085, (x, yy, 1.98), mat(c, .15, coat=1, glow=.2), (1, 1, .8))
    dept("schoolbus", 38, 13)


def openbook():
    royal, pg, edge = gloss("royal"), mat("#fdf9ee", .75), mat("#d9cfb8", .8)
    D = 1.96

    def h(x):
        x = abs(x)
        return .16 + .34 * (1 - math.exp(-x / .13)) - .15 * max(0, x - .35) ** 1.4

    for s in (-1, 1):
        g = box((1.66, 2.14, .11), (s * .83, 0, .12), royal, .05)
        g.rotation_euler = (0, -s * .035, 0)
        xs = [.012 + 1.5 * (i / 30) ** 1.5 for i in range(31)]
        pts = [(s * x, h(x)) for x in xs] + [(s * 1.5, .16), (s * .012, .13)]
        extrude(pts, D, pg, .022)
        # The leaves, seen edge on
        for k in (.26, .48, .7):
            for yy in (-D / 2 - .002, ):
                tube([(s * x, yy, .15 + (h(x) - .15) * k) for x in xs[4::4]], .0055, edge)
        tube([(s * 1.502, -D / 2, .16 + (h(1.5) - .16) * .5), (s * 1.502, D / 2, .16 + (h(1.5) - .16) * .5)], .0055, edge)

    def line(x0, x1, y, w, m, lift=.004):
        sweep([(x0 + (x1 - x0) * i / 20, y, h(x0 + (x1 - x0) * i / 20) + lift) for i in range(21)],
              rounded(w, .012, .005, 2), m)
    ink, soft_ = mat("#8f83b5", .7), mat("#b9b0d4", .7)
    line(-1.32, -.55, .74, .12, mat("violet", .6))
    for i, L in enumerate((1.14, 1.06, 1.14, .9, 1.1, 1.14, .66)):
        line(-1.34, -1.34 + L, .5 - i * .17, .052, soft_ if i % 3 else ink)
    line(.24, 1.32, .38, .72, mat("peach", .7))
    line(.66, .9, .48, .24, mat("orange", .6), .012)
    for i, L in enumerate((1.08, .94, 1.08, .6)):
        line(.24, .24 + L, -.2 - i * .17, .052, soft_ if i % 2 else ink)
    pink = satin("pink")
    path = [(.06, .9, .25), (.09, .3, .34), (.14, -.4, .42), (.15, -.93, .45), (.17, -1.09, .32), (.2, -1.14, .08), (.3, -1.34, .03), (.42, -1.56, .03)]
    sweep(curve(path, 10), rounded(.17, .028, .012, 3), pink)
    dept("openbook", 12, 40)


def joystick():
    v, vd, vl, o = gloss("violet"), satin("violet_deep"), gloss("violet_light"), gloss("orange")
    box((2.7, 1.75, .14), (0, 0, .07), vd, .06)
    box((2.6, 1.66, .46), (0, 0, .36), v, .2)
    shape(rounded(2.3, 1.36, .24), .05, (0, 0, .6), vl, .02, rot=(0, 0, 0))
    at = (-.55, .02, .62)
    lathe([(0, 0), (.48, 0), (.48, .05), (.4, .08), (0, .08)], steel(), at, r=.02)
    lathe([(0, .06), (.36, .06), (.33, .14), (.24, .2), (.17, .3), (0, .3)], mat("#24193d", .5), at, r=.04)
    lean = Vector((-.16, -.04, 1)).normalized()
    base = Vector(at) + Vector((0, 0, .22))
    tube([base, base + lean * 1.0], .095, steel())
    top_ = base + lean * 1.3
    ball(.39, top_, gloss("pink"))
    lathe([(0, 0), (.15, 0), (.13, .1), (0, .1)], vd, base + lean * .88, (.04, -.16, 0), r=.02)
    b = (.6, -.08, .61)
    lathe([(0, 0), (.55, 0), (.55, .1), (.47, .15), (0, .15)], vd, b, r=.04)
    lathe([(0, .1), (.42, .1), (.42, .29), (.37, .37), (.22, .415), (0, .43)], o, b, r=.07)
    for x in (-1.0, 1.0):
        for yy in (-.52, .52):
            cyl(.055, .04, (x, yy, .635), steel(), .012)
            box((.07, .016, .012), (x, yy, .658), mat("ink", .6), .003, (0, 0, .6))
    for i, c in enumerate(("sun", "pink", "paper")):
        cyl(.07, .07, (-.24 + i * .24, -.84, .36), gloss(c), .025, FRONT)
    tube([(1.28, .3, .3), (1.6, .34, .2), (1.75, .62, .07), (1.5, .98, .06), (1.05, 1.15, .06)], .065, o)
    cyl(.1, .14, (1.32, .3, .3), vd, .03, (0, PI / 2, 0))
    dept("joystick", 22, 24)


def painttube():
    silver, leaf = mat("#dfe2ea", .3, 1), gloss("leaf")
    n = 72

    def smooth(t):
        t = min(1, max(0, t))
        return t * t * (3 - 2 * t)

    def size(u):  # From the crimp (0) to the shoulder (1): half width, half height
        w = .66 - .2 * smooth(u)
        hh = .035 + .43 * smooth(u * 1.15) ** .8
        hh *= 1 - .34 * math.exp(-((u - .42) / .1) ** 2)
        return w, hh

    def skin(u0, u1, m, grow_=0, k=60, ends=True, dent=True):
        rings = []
        for i in range(k + 1):
            u = u0 + (u1 - u0) * i / k
            w, hh = size(u)
            ring_ = []
            for j in range(n):
                t = 2 * PI * j / n
                c, s_ = math.cos(t), math.sin(t)
                crease = 0 if not dent else .025 * noise.noise(Vector((u * 9, t * 2.2, .4))) * min(1, u * 4) * (1 - smooth((u - .8) * 5))
                ring_.append((-1.5 + 2.4 * u, math.copysign(abs(c) ** .9, c) * (w + grow_ + crease), .47 + s_ * (hh + grow_ + crease)))
            rings.append(ring_)
        return loft(rings, m, ends)
    body = [skin(0, 1, silver)]
    body.append(skin(.34, .83, satin("paper"), .012, 30, False))
    body.append(skin(.46, .71, satin("violet"), .024, 20, False))
    body.append(box((.17, 1.36, .1), (-1.56, 0, .47), silver, .03))
    for i in range(14):
        body.append(box((.13, .028, .125), (-1.56, -.6 + i * .0923, .47), silver, .01))
    side = (0, PI / 2, 0)
    body.append(lathe([(0, 0), (.46, 0), (.43, .09), (.22, .22), (.19, .22), (.19, .5), (.15, .52), (0, .52)], silver, (.9, 0, .47), side, r=.025))
    for i in range(4):
        body.append(ring(.19, .026, (1.17 + i * .07, 0, .47), silver, side))
    # A fat curl of paint
    pts = [(1.38, 0, .47, .62), (1.62, 0, .45, .85), (1.9, -.03, .34, 1.0), (2.1, -.14, .2, 1.1)]
    cx, cy = 1.72, -.6
    for i in range(30):
        t = i / 29
        a = math.radians(48 - 600 * t)
        r = .58 * (1 - t * .86)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a), .19 + .5 * t ** 1.3, 1.15 - .4 * t))
    pts += [(cx + .02, cy - .02, .83, .45), (cx + .1, cy - .06, .98, .08)]
    fine = curve([p[:3] for p in pts], 6)
    scales = [pts[min(len(pts) - 1, i // 6)][3] + (pts[min(len(pts) - 1, i // 6 + 1)][3] - pts[min(len(pts) - 1, i // 6)][3]) * (i % 6) / 6 for i in range(len(fine))]
    star_ = [((.19 + .022 * math.cos(9 * t)) * math.cos(t), (.19 + .022 * math.cos(9 * t)) * math.sin(t)) for t in [2 * PI * i / 72 for i in range(72)]]
    body.append(sweep(list(zip(fine, scales)), star_, leaf))
    pose(body, (0, 0, -.3))
    # The cap, off
    cap = [lathe([(0, 0), (.3, 0), (.3, .07), (.25, .1), (.23, .4), (.19, .44), (0, .44)], gloss("violet"), r=.03)]
    for i in range(20):
        a = 2 * PI * i / 20
        cap.append(box((.04, .04, .28), (.242 * math.cos(a), .242 * math.sin(a), .25), gloss("violet"), .016, (0, 0, a)))
    pose(cap, (0, 0, 0), (.25, -1.25, 0))
    dept("painttube", 8, 29)


def clear_glass():
    """Glass you can see through without grain: nothing but its reflections."""
    m = bpy.data.materials.new("glass")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.remove(t.nodes["Principled BSDF"])
    a, g, mix, lw, mr = (t.nodes.new(x) for x in ("ShaderNodeBsdfTransparent", "ShaderNodeBsdfGlossy", "ShaderNodeMixShader", "ShaderNodeLayerWeight", "ShaderNodeMapRange"))
    g.inputs["Roughness"].default_value = .04
    g.inputs["Color"].default_value = (.95, .97, 1, 1)
    lw.inputs["Blend"].default_value = .5
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = .15, 1
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = .06, .7
    t.links.new(lw.outputs["Facing"], mr.inputs["Value"])
    t.links.new(mr.outputs[0], mix.inputs["Fac"])
    t.links.new(a.outputs[0], mix.inputs[1])
    t.links.new(g.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], t.nodes["Material Output"].inputs["Surface"])
    return m


def gumball():
    o, v, st = gloss("orange"), gloss("violet"), steel()
    lathe([(0, 0), (.9, 0), (.92, .14), (.74, .26), (.6, .52), (.58, 1.0), (.72, 1.2), (.74, 1.32), (.6, 1.36), (0, 1.36)], o, r=.07)
    ring(.66, .06, (0, 0, 1.37), st)
    # Coin plate, knob and chute
    shape(rounded(.62, .5, .12), .1, (0, -.6, .84), v, .04)
    cyl(.14, .1, (0, -.68, .84), st, .03, FRONT)
    box((.07, .08, .25), (0, -.75, .84), st, .03)
    shape(rounded(.44, .3, .1), .09, (0, -.64, .4), st, .035)
    shape(rounded(.32, .19, .07), .03, (0, -.7, .4), mat("violet_ink", .6), .012)
    ball(.085, (.02, -.72, .37), gloss("pink"))
    # Balls, dropped in from a jittered grid
    R, c = 1.0, Vector((0, 0, 2.27))
    r = .175
    random.seed(5)
    cols = ["pink", "sun", "royal", "leaf", "violet_light", "orange", "paper"]
    mats = {k: gloss(k) for k in cols}
    placed = []
    for i in range(5000):
        p = c + Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, .2)))
        # Let it fall as far as it can
        for step in (.05, .012):
            while True:
                q = p - Vector((0, 0, step))
                if (q - c).length > R - r - .02 or q.z < 1.55 or any((q - w).length < 2 * r * .96 for w in placed):
                    break
                p = q
        if (p - c).length <= R - r - .02 and p.z >= 1.55 and p.z < 2.42 and all((p - w).length >= 2 * r * .94 for w in placed):
            placed.append(p)
            ball(r, p, mats[cols[len(placed) * 3 % 7]])
    ball(R, c, clear_glass())
    lathe([(0, 3.2), (.42, 3.2), (.46, 3.25), (.4, 3.33), (.2, 3.42), (0, 3.44)], o, r=.04)
    ball(.13, (0, 0, 3.52), v)
    dept("gumball", 14, 10)


# Odds and ends

def balloon():
    foil = mat("#ff6cbc", .17, .65, coat=1, glow=.13)
    n, k = 160, 56
    for s in (-1, 1):
        v, f = [], []
        for j in range(k + 1):
            u = math.sin(PI / 2 * j / k)
            for i in range(n):
                t = 2 * PI * i / n
                puff = .6 * max(0, 1 - u ** 2.3) ** .55
                wr = u ** 7 * (1 - u ** 14) * (.11 * math.sin(t * 25 + 2 * math.sin(t * 5)) + .05 * math.sin(t * 57))
                wr += .12 * u ** 4 * (1 - u ** 8) * math.exp(-((t - 3 * PI / 2) / .35) ** 2) * math.sin(t * 24)
                wr += .012 * noise.noise(Vector((u * 3 * math.cos(t), u * 3 * math.sin(t), s * 2)))
                v.append((u * math.cos(t), s * (puff + abs(wr) * .9), u * math.sin(t) * 1.06))
        f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k) for i in range(n)]
        mesh(v, f, foil)
    # The welded seam
    v, f = [], []
    for u in (.99, 1.035, 1.075):
        for i in range(n):
            t = 2 * PI * i / n
            q = u + (.006 * math.sin(t * 54) if u > 1.05 else 0)
            v.append((q * math.cos(t), .008 * math.sin(t * 27) * (u - .99) * 8, q * math.sin(t) * 1.06))
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(2) for i in range(n)]
    mesh(v, f, mat("#f68ac2", .25, .8))
    lathe([(0, 0), (.1, 0), (.045, .13), (0, .14)], foil, (0, 0, -1.27), r=.02)
    ring(.06, .03, (0, 0, -1.15), foil)
    path = [(0, 0, -1.27), (.02, 0, -1.45)]
    for i in range(1, 90):
        t = i / 89
        a = t * 2 * PI * 4.2
        rr = .13 * min(1, t * 5)
        path.append((math.sin(a) * rr + .12 * math.sin(t * 4), (math.cos(a) - 1) * rr, -1.45 - 2.1 * t))
    tube(path, .019, mat("violet", .35))
    pose(everything(), (0, .09, -.18))
    snap("balloon", 700, turn=18, tilt=3, ortho=False, kb=70)


def moth():
    wing, pale, deep, lilac = mat("#a99bc9", .8, bump=.4), mat("#d6cdec", .8, bump=.4), mat("#6f5c9e", .8), mat("#bfb2d8", .9)
    fore = [(.1, .12), (.34, .66), (.8, 1.02), (1.36, 1.2), (1.66, 1.04), (1.68, .68), (1.46, .34), (.98, .08), (.4, -.02)]
    hind = [(.1, -.04), (.62, -.02), (1.08, -.24), (1.2, -.6), (.98, -.92), (.62, -1.0), (.3, -.74), (.12, -.38)]

    def smooth_(pts, r=.3):
        return soft(pts, r, 8, True)

    def inner(pts, at, k):
        return [(at[0] + (x - at[0]) * k, at[1] + (y - at[1]) * k) for x, y in pts]
    for s in (-1, 1):
        def m_(pts):
            q = [(s * x, z) for x, z in pts]
            return q if s > 0 else q[::-1]
        g = []
        for pts, c, y in ((hind, (.55, -.4), .05), (fore, (.75, .5), 0)):
            o = smooth_(pts, .34)
            g.append(shape(m_(o), .03, (0, y, 0), wing, .016))
            g.append(shape(m_(inner(o, c, .7)), .045, (0, y, 0), pale, .012))
            fringe = []
            for x, z in o[::2]:
                fringe.append(ball(.035, (s * x, y, z), lilac))
            g += fringe
        for x, z, r in ((1.2, .78, .17), (.72, -.54, .14)):
            y = -.04 if z > 0 else .01
            for q, mm, dy in ((r, deep, 0), (r * .66, mat("#ffd2b0", .7), -.008), (r * .32, deep, -.016)):
                g.append(cyl(q, .012, (s * x, y + dy, z), mm, .004, FRONT, 48))
        for a, L in ((34, 1.1), (50, .9), (-42, .8)):
            a = math.radians(a)
            g.append(tube([(s * .16, -.02, .06), (s * (.16 + math.cos(a) * L * .7), -.02, .06 + math.sin(a) * L * .7)], .012, wing))
        pose(g, (0, 0, -s * .34), (0, .08, 0))
    # A furry body
    thorax = ball(.27, (0, -.02, .02), lilac, (1, .95, 1.2))
    head = ball(.29, (0, -.08, .46), lilac, (1.05, .95, .95))
    belly = [ball(r, (0, .02 + i * .02, z), mat("#a99bc9" if i % 2 else "#cfc5e6", .9))
             for i, (r, z) in enumerate(((.24, -.3), (.215, -.5), (.18, -.68), (.13, -.84)))]
    fur([thorax], 2600, .11, .008, [mat("#e4ddf4", .9), lilac], seed=2, lean=.5)
    fur([head], 1500, .06, .006, [mat("#d6cdec", .9), lilac], seed=4, lean=.4,
        where=lambda p: not (p.y < -.22 and p.z < .62))
    fur(belly, 1800, .055, .006, [mat("#cfc5e6", .9), wing], seed=6, lean=.4)
    for s in (-1, 1):
        ball(.115, (s * .135, -.335, .48), mat("#1d0f3f", .06, coat=1))
        ball(.034, (s * .135 - .035, -.438, .525), mat("white", .3, glow=1.2))
        ball(.015, (s * .135 + .035, -.44, .45), mat("white", .3, glow=1.0))
        ball(.06, (s * .22, -.3, .34), mat("#f9a8c8", .8), (1, .4, .6))
        stem = curve([(s * .1, -.12, .68), (s * .24, -.16, 1.04), (s * .48, -.16, 1.3), (s * .78, -.14, 1.36)], 8)
        tube(stem, .02, deep)
        for i in range(3, len(stem) - 1):
            p, d = Vector(stem[i]), (Vector(stem[i + 1]) - Vector(stem[i])).normalized()
            side = d.cross(Y).normalized()
            L = .14 * math.sin(PI * (i - 2) / (len(stem) - 2)) ** .5
            for q in (-1, 1):
                tube([p, p + side * q * L + d * L * .7], .009, deep)
        for x, z in ((.16, -.08), (.15, -.28)):
            tube([(s * x, -.14, z), (s * (x + .16), -.3, z - .08), (s * (x + .18), -.32, z - .26)], .025, deep)
    tube([(-.06, -.362, .36), (0, -.372, .335), (.06, -.362, .36)], .012, mat("#3a2868", .6))
    snap("moth", 360, turn=24, tilt=12, ortho=False, kb=60)


def sock():
    pink, violet = mat("pink", .9, bump=.6), mat("violet", .9, bump=.6)
    path = curve([(0, 0, 3.0), (-.02, 0, 2.5), (-.03, 0, 2.0), (-.02, 0, 1.55), (.06, 0, 1.22), (.3, 0, 1.0), (.62, 0, .84), (.94, 0, .68), (1.14, 0, .58)], 16)
    pts = [Vector(p) for p in path]
    d = [0]
    for a, b in zip(pts, pts[1:]):
        d.append(d[-1] + (b - a).length)
    L, n = d[-1], 72
    rings = []
    for i, p in enumerate(pts):
        t = (pts[min(len(pts) - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        side = Y.cross(t).normalized()
        u = d[i] / L
        w = .43 - .07 * min(1, u / .45) + .03 * math.exp(-((u - .66) / .09) ** 2)
        deep_ = .06 + .15 * min(1, d[i] / .5)
        end = max(0, (d[i] - (L - .36)) / .36)
        k = max(.03, (1 - end ** 2) ** .5)
        fold = .012 * math.sin(u * 46) * math.exp(-((u - .56) / .08) ** 2)
        ring_ = []
        for j in range(n):
            a = 2 * PI * j / n
            rib = .008 * math.cos(a * 30) if d[i] < .34 else 0
            ring_.append(p + side * math.cos(a) * (w * k + rib + fold) + Y * math.sin(a) * (deep_ * k + rib))
        rings.append(ring_)
    o = loft(rings, pink)
    o.data.materials.append(violet)
    cloth = o.data.materials
    for f in o.data.polygons:
        if len(f.vertices) == 4:
            i = min(f.vertices) // n
            at = d[i]
            f.material_index = 1 if at < .34 or at > L - .34 or (at < L - .5 and int((at - .34) / .22) % 2 == 1) else 0
    # Heel patch and cuff
    heel = ball(.27, (-.19, 0, 1.17), violet, (.9, .8, 1.2))
    heel.rotation_euler = (0, .7, 0)
    tube([rings[0][j] for j in range(0, n, 6)], .04, violet, True)
    # The line and the peg
    orange = mat("orange", .6, bump=.5)
    tube([(-1.25, 0, 3.2), (-.6, 0, 3.08), (0, 0, 3.04), (.6, 0, 3.09), (1.25, 0, 3.22)], .042, orange)
    for x in (-1.25, 1.25):
        ball(.075, (x, 0, 3.22 if x > 0 else 3.2), orange)
    wood = mat("#d8a466", .45, coat=.4, bump=.15)
    for s in (-1, 1):
        jaw = [(-.13, -.33), (.13, -.33), (.115, .3), (.085, .52), (-.085, .52), (-.115, .3)]
        g = [shape(soft(jaw, .05, 4, True), .13, (0, 0, 0), wood, .035)]
        pose(g, (s * .085, 0, 0), (-.04, s * .2, 3.03))
    st = steel()
    for i in range(3):
        ring(.085, .022, (-.04 + (i - 1) * .045, -.29, 3.14), st, (0, PI / 2, 0))
    tube([(-.15, -.29, 3.19), (-.13, -.33, 3.02), (-.1, -.3, 2.9)], .022, st)
    tube([(.07, -.29, 3.19), (.05, -.33, 3.02), (.02, -.3, 2.9)], .022, st)
    snap("sock", 600, turn=14, tilt=6, ortho=False, kb=60)


if __name__ == "__main__":
    reset()
    globals()[sys.argv[1].replace("-", "_")]()
