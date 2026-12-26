"""The pocket tool and its five arms, a cake on a stand and its fork, a soda
bottle and cap, a parcel locker and its door, the front of a record bin, a lift's
floor dial and its hand, a fortune cookie and a people counter.
`python pocket.py <name> [draft]`; see studio.py."""

from shop import *  # First: it loads bpy.

import studio
from PIL import ImageFont

SIDE = (0, PI / 2, 0)  # Turns a lathe's axis to run left to right.


# Cameras and measuring

def extent():
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in bpy.context.scene.objects:
        if o.type in {"MESH", "CURVE", "FONT"} and not o.hide_render:
            e = o.evaluated_get(dg)
            pts += [e.matrix_world @ Vector(c) for c in e.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)])
    hi = Vector([max(p[i] for p in pts) for i in range(3)])
    return (lo + hi) / 2, (hi - lo).length


def opaque(im, pad):
    l, t, r, b = im.getchannel("A").point(lambda v: 255 if v > 5 else 0).getbbox()
    p = round(max(r - l, b - t) * pad)
    return max(0, l - p), max(0, t - p), min(im.width, r + p), min(im.height, b + p)


def flat(name, ppu, tilt=0, marks=(), spans=(), quality=84, fill=120, samples=48, window=None):
    """A straight-on picture at `ppu` pixels a unit. `marks` are named world points and
    `spans` named world lengths, printed as fractions of the finished picture."""
    mid, span = extent()
    k = span / 3
    # A broad light from low in front evens out parts that will be turned on the page.
    studio._lamp((mid.x + 1.5 * k, mid.y - 6 * k, mid.z - 1.5 * k), 6 * k, fill * k * k)
    scale = span * 1.15
    shoot(name, turn=0, tilt=tilt, size=scale * ppu, ortho=True, crop=False, quality=100, draft=DRAFT, samples=samples)
    f = os.path.join(OUT, f"{name}.webp")
    im = Image.open(f).convert("RGBA")
    l, t, r, b = opaque(im, .006)
    if window:  # Exactly these world corners (x0, z0, x1, z1), for a part that must fit another.
        u = im.width / scale
        x0, z0, x1, z1 = window
        l, r = (round(im.width / 2 + (x - mid.x) * u) for x in (x0, x1))
        t, b = (round(im.height / 2 - (z - mid.z) * u) for z in (z1, z0))
    out = im.crop((l, t, r, b))
    out.save(f, quality=quality, method=6)
    w, h = out.size
    unit = im.width / scale
    a = math.radians(tilt)
    up = Vector((0, math.sin(a), math.cos(a)))
    print(f"{name}: {w}x{h}, {os.path.getsize(f) // 1024} KB, {w / unit:.3f} units wide, {h / unit:.3f} high", file=sys.stderr)
    for label, p in marks:
        d = Vector(p) - mid
        x, y = im.width / 2 + d.x * unit - l, im.height / 2 - d.dot(up) * unit - t
        print(f"  {label}: x {x / w:.4f}  y {y / h:.4f}", file=sys.stderr)
    for label, n in spans:
        print(f"  {label}: {n * unit / w:.4f} of width, {n * unit / h:.4f} of height", file=sys.stderr)


def grain(a, b, scale, rough=.5, bump=0.0, coat=0.0, stretch=(1, 1, 1)):
    """Two tones blotched together: sponge crumb or wood."""
    m = mat(a, rough, coat=coat)
    t = m.node_tree
    co, mp, n, ramp = (t.nodes.new(x) for x in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeValToRGB"))
    mp.inputs["Scale"].default_value = stretch
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = 4
    e = ramp.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = .4, rgb(a), .62, rgb(b)
    t.links.new(co.outputs["Object"], mp.inputs["Vector"])
    t.links.new(mp.outputs[0], n.inputs["Vector"])
    t.links.new(n.outputs[0], ramp.inputs[0])
    t.links.new(ramp.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"])
    if bump:
        u = t.nodes.new("ShaderNodeBump")
        u.inputs["Strength"].default_value, u.inputs["Distance"].default_value = bump, .04
        t.links.new(n.outputs[0], u.inputs["Height"])
        t.links.new(u.outputs[0], t.nodes["Principled BSDF"].inputs["Normal"])
    return m


def slab(w, h, r, thick, bevel, m, at, holes=()):
    """A rounded plate facing the camera, `w` by `h` once bevelled."""
    o = shape(rounded(w - 2 * bevel, h - 2 * bevel, max(.001, min(r - bevel, min(w, h) / 2 - bevel - .006))), max(0, thick - 2 * bevel), at, m, bevel, holes=holes)
    o.data.bevel_resolution = 8
    return o


def plate(points, thick, bevel, m, y=0, holes=()):
    """Any outline in (x, z), grown by its bevel."""
    def clean(ps):  # Doubled points throw spikes off a bevelled curve.
        out = []
        for q in ps:
            if not out or math.dist(q, out[-1]) > .004:
                out.append(q)
        return out[:-1] if math.dist(out[0], out[-1]) <= .004 else out
    points, holes = clean(points), [clean(h) for h in holes]
    o = shape(points, max(0, thick - 2 * bevel), (0, y, 0), m, bevel, holes=holes)
    o.data.bevel_resolution = 8
    return o


def turned(profile, m, z=0, y=0, r=.02, n=96):
    """(x, radius) pairs spun round a line that runs left to right."""
    return lathe([(q, x) for x, q in profile], m, (0, y, z), SIDE, r=r, n=n)


# 1. The pocket tool

PPU = 240


def tool_body():
    v, st = gloss("violet"), steel("#dcdae2", .26)
    W, H = 4.4, 1.3
    # Two steel liners with the violet scale standing on them
    slab(W, H, H / 2, .2, .035, st, (0, .12, 0))
    slab(W - .03, H - .03, H / 2, .1, .02, steel("#6f6b7c", .35), (0, .0, 0))
    slab(W, H, H / 2, .11, .035, st, (0, -.07, 0))
    slab(W - .13, H - .13, H / 2 - .065, .44, .2, v, (0, -.3, 0))
    F = -.52
    for x in (-1.6, 1.6):
        lathe([(0, 0), (.27, 0), (.27, .035), (.215, .055), (.2, .035), (0, .035)], st, (x, F + .01, 0), FRONT, r=.012)
        lathe([(0, .02), (.165, .02), (.16, .08), (.11, .115), (0, .125)], steel("white", .2), (x, F + .01, 0), FRONT, r=.03)
        shape(star(6, .066, .056, .008), .012, (x, F - .118, 0), mat("#55515f", .35, .8), .006)
    # The two cards, inlaid
    white = gloss("paper")

    def card_(w, h, x, z, lean, m, y, r=.075):
        pts = rot2(rounded(w * 1.22, h * 1.22, r * 1.22), lean, (x * 1.22, z * 1.22))
        plate(pts, .034, .012, m, y)
    card_(.36, .5, -.13, .035, .0, gloss("#e4dbff"), F - .004)
    card_(.42, .56, .11, -.035, -math.radians(12), v, F - .018, .1)
    card_(.34, .48, .11, -.035, -math.radians(12), white, F - .032)
    # A fine line inlaid round the scale, and a shine on its shoulder
    tube([(x, F + .001, z) for x, z in rounded(3.98, .76, .378, 16)], .011, gloss("violet_light"), cyclic=True)
    shine = mat("#f1ebff", .2, glow=.55)
    tube([(-1.55 + .475 * math.cos(math.radians(a)), -.512, .475 * math.sin(math.radians(a))) for a in (98, 114, 130, 146, 160)], .022, shine)
    tube([(-1.38, -.512, .475), (-1.14, -.512, .475)], .022, shine)
    # Lanyard lug and ring
    cyl(.1, .2, (2.19, .02, 0), st, .035, SIDE)
    ring(.235, .062, (2.46, .0, -.015), gloss("orange"), FRONT)
    ring(.085, .03, (2.27, .0, 0), st)
    flat("tool-body", PPU, marks=[("left pivot", (-1.6, F, 0)), ("right pivot", (1.6, F, 0))],
         spans=[("body length 4.4u", 4.4), ("body height 1.3u", 1.3)])


def washer():
    st = steel("#e8e6ee", .2)
    lathe([(0, 0), (.21, 0), (.21, .035), (.175, .06), (.115, .045), (.105, .02), (0, .02)], st, (0, -.085, 0), FRONT, r=.012)
    lathe([(0, 0), (.085, 0), (.08, .03), (0, .034)], mat("#3b3846", .3, .9), (0, -.095, 0), FRONT, r=.012)


def shank(end, h=.46, nick=True):
    """The steel blade out of the pivot: round at the left, then waisted."""
    st = steel("#cfcdd8", .3)
    R = .28
    pts = [(R * math.cos(math.radians(a)), R * math.sin(math.radians(a))) for a in range(58, 303, 7)]
    pts += [(.34, -h / 2), (end, -h / 2), (end, h / 2), (.34, h / 2)]
    plate(pts, .17, .045, st)
    # A pressed groove and a thumb-nail nick
    if end > .9:
        slab(end - .6, .07, .035, .02, .006, mat("#8d89a0", .35, .9), ((end + .4) / 2, -.088, -.04))
    if nick and end > 1:
        x = end - .42
        plate([(x + .17 * math.cos(math.radians(a)), .07 + .085 * math.sin(math.radians(a))) for a in range(0, 181, 9)],
              .02, .006, mat("#67637a", .4, .9), -.09)
    washer()


def tool_pen():
    st = steel("#e0dee8", .22)
    shank(1.3, .5)
    turned([(1.16, 0), (1.16, .28), (1.38, .34), (1.38, 0)], st)
    turned([(1.34, 0), (1.34, .4), (1.44, .45), (2.3, .45), (2.34, 0)], gloss("paper"), r=.045)
    turned([(1.62, .448), (1.63, .458), (1.72, .458), (1.73, .448)], gloss("violet"), r=.006)
    turned([(1.8, .448), (1.81, .456), (1.84, .456), (1.85, .448)], gloss("violet"), r=.006)
    turned([(2.24, 0), (2.24, .49), (2.62, .49), (2.66, .4), (2.66, 0)], gloss("orange"), r=.05)
    for x in (2.34, 2.43, 2.52):
        turned([(x, .488), (x + .012, .502), (x + .042, .502), (x + .054, .488)], gloss("orange"), r=.008)
    turned([(2.62, 0), (2.62, .33), (2.9, .235), (2.93, 0)], gloss("ink"), r=.035)
    turned([(2.88, 0), (2.88, .25), (3.08, .24), (3.24, .17), (3.34, .085), (3.36, 0)], gloss("#141318"), r=.08)
    flat("tool-pen", PPU, marks=[("pivot", (0, -.1, 0)), ("pen tip", (3.36, 0, 0))])


def tool_key():
    y_, st = gloss("sun"), steel("#e0dee8", .22)
    shank(1.28, .42)
    z = .13
    turned([(1.12, 0), (1.12, .24), (1.36, .27), (1.36, 0)], st, z * .5, r=.03)
    turned([(1.32, 0), (1.32, .33), (1.5, .33), (1.5, 0)], y_, z, r=.06)
    turned([(1.46, 0), (1.46, .2), (1.6, .2), (1.6, 0)], st, z, r=.025)
    turned([(1.56, 0), (1.56, .28), (1.72, .28), (1.72, 0)], y_, z, r=.06)
    turned([(1.68, 0), (1.68, .185), (3.14, .185), (3.14, 0)], y_, z, r=.03)
    turned([(3.08, 0), (3.08, .235), (3.22, .235), (3.22, 0)], st, z, r=.03)
    turned([(3.18, 0), (3.18, .17), (3.27, .15), (3.35, .07), (3.36, 0)], y_, z, r=.04)
    # The bit, with its ward cuts
    bit = [(2.2, .12), (3.02, .12), (3.02, -.5), (2.78, -.5), (2.78, -.3), (2.6, -.3), (2.6, -.5),
           (2.2, -.5), (2.2, -.34), (2.37, -.34), (2.37, -.17), (2.2, -.17)]
    plate(soft(bit[::-1], .035, 4, True), .26, .045, y_)
    slab(.56, .045, .022, .02, .006, st, (2.61, -.135, -.075))
    flat("tool-key", PPU, marks=[("pivot", (0, -.1, 0)), ("key tip", (3.36, 0, z))])


def tool_opener():
    pk, st = gloss("pink"), steel("#e0dee8", .22)
    shank(1.62, .48)
    # An oval head with a mouth for the cap, and a tooth biting into it from the far end
    head = [(1.47, -.2), (1.8, -.42), (2.2, -.46), (2.88, -.45), (3.2, -.3), (3.27, 0),
            (3.2, .3), (2.88, .45), (2.2, .46), (1.8, .42), (1.47, .2)]
    mouth = [(1.95, -.2), (2.14, -.3), (2.82, -.31), (3.0, -.24), (3.03, -.14), (2.56, -.035),
             (2.56, .035), (3.03, .14), (3.0, .24), (2.82, .31), (2.14, .3), (1.95, .2), (1.9, 0)]
    plate(soft(head, .22, 8, True), .34, .085, pk, holes=[soft(mouth, .045, 5, True)[::-1]])
    tube([(2.1, -.18, .42), (2.5, -.18, .435), (2.82, -.18, .42)], .018, mat("white", .2, glow=.5))
    slab(.13, .5, .065, .42, .045, st, (1.55, -.0, 0))
    for zz in (-.13, .13):
        lathe([(0, 0), (.04, 0), (.036, .025), (0, .035)], steel(), (1.55, -.21, zz), FRONT, r=.008)
    flat("tool-opener", PPU, marks=[("pivot", (0, -.1, 0)), ("grip (tooth tip)", (2.53, 0, 0)), ("far end", (3.37, 0, 0))],
         spans=[("mouth length", 1.02), ("mouth height", .55)])


def tool_brush():
    fe, o = mat("violet_light", .24, .75), gloss("orange")
    shank(1.34, .42)
    turned([(1.2, 0), (1.2, .22), (1.55, .22), (1.55, 0)], steel("#e0dee8", .22))
    # Ferrule
    plate(soft([(1.44, -.27), (1.62, -.45), (2.36, -.5), (2.36, .5), (1.62, .45), (1.44, .27)], .08, 6, True), .3, .06, fe)
    for x in (2.1, 2.28):
        slab(.085, 1.07, .042, .38, .035, fe, (x, 0, 0))
    for zz in (-.2, .2):
        lathe([(0, 0), (.062, 0), (.056, .03), (0, .046)], steel(), (1.78, -.15, zz), FRONT, r=.01)
    # Bristles, hair by hair, then the load of paint on their ends
    random.seed(11)
    hairs = [mat(c, .45) for c in ("#8a5a3a", "#a9764c", "#c29468")]
    for row, y in enumerate((-.09, -.02, .07)):
        for i in range(30):
            a = -.455 + .91 * i / 29 + random.uniform(-.008, .008)
            end = 3.06 + random.uniform(-.06, .07) - .1 * (a / .47) ** 2
            tube([(2.34, y, a * .98), (2.7, y - .01, a * 1.04 + random.uniform(-.008, .008)), (end, y, a * .95)],
                 .0165, random.choice(hairs))
    paint = gloss("orange")
    blob = []
    for i in range(11):
        a = -.4 + .8 * i / 10
        end = 3.26 - .13 * (a / .45) ** 2 + .035 * math.sin(i * 2.1)
        start = 2.82 + .13 * math.sin(i * 1.7 + .6)
        blob.append(tube([(start, -.06, a * 1.02), ((start + end) / 2, -.07, a), (end, -.05, a * .93)], .06, paint))
        blob.append(ball(.075, (end, -.05, a * .93), paint, (1.15, 1, 1)))
        blob.append(ball(.06, (start, -.06, a * 1.02), paint, (1.6, .8, 1)))
    blob.append(plate(soft([(3.0, -.42), (3.2, -.34), (3.27, 0), (3.2, .34), (3.0, .42)], .12, 5, True), .13, .04, paint, -.04))
    melt(blob, paint, .016, 6)
    flat("tool-brush", PPU, marks=[("pivot", (0, -.1, 0)), ("brush tip", (3.34, 0, 0))])


def tool_lens():
    bl, st = gloss("royal"), steel("#e0dee8", .22)
    shank(1.8, .42)
    turned([(1.62, 0), (1.62, .24), (1.92, .27), (1.92, 0)], st)
    turned([(1.86, 0), (1.86, .2), (2.04, .24), (2.3, .24), (2.3, 0)], gloss("orange"), r=.04)
    cx, a, b = 2.78, .34, .57
    lathe([(a, 0), (a, .12), (a + .04, .17), (b - .08, .17), (b, .09), (b, -.09), (b - .08, -.17),
           (a + .04, -.17), (a, -.12), (a, 0)], bl, (cx, 0, 0), FRONT, r=.035)
    lathe([(a - .002, .1), (a + .008, .15), (a + .028, .182), (a + .045, .17)], st, (cx, 0, 0), FRONT, r=.008)
    for a0, a1, t in ((105, 160, .028), (173, 181, .028)):
        tube([(cx + .475 * math.cos(math.radians(q)), -.19, .475 * math.sin(math.radians(q)))
              for q in (a0, (a0 + a1) / 2, a1)], t, mat("white", .2, glow=.55))
    flat("tool-lens", PPU, marks=[("pivot", (0, -.1, 0)), ("lens hole centre", (cx, 0, 0))],
         spans=[("lens hole radius", a), ("lens outer radius", b)])


# 2. The cake

R, TOP = 1.35, 1.24


def wrapped(a):
    return (a + PI) % (2 * PI) - PI


def sector(profile, a0, a1, m, inner=None):
    """A closed (radius, height) outline, which may change with the angle, swept from
    a0 to a1. The two cut faces are left flat."""
    n = max(4, round((a1 - a0) / (2 * PI) * 900))
    rings = []
    for i in range(n + 1):
        t = a0 + (a1 - a0) * i / n
        rings.append([(r * math.cos(t), r * math.sin(t), z) for r, z in profile(t)])
    k = len(rings[0])
    out = [loft(rings, m, ends=False)]
    if a1 - a0 < 2 * PI - .001:
        for ring_ in (rings[0], rings[-1]):
            out.append(mesh(ring_, [tuple(range(k))], inner or m, flat=True))
    return out


def drips():
    random.seed(21)
    out, a = [], -PI
    while a < PI - .2:
        out.append((a + random.uniform(-.04, .04), random.uniform(.085, .13), random.choice((.1, .18, .3, .42, .52, .24))))
        a += random.uniform(.27, .36)
    return out


def cake_parts(a0, a1):
    """Everything of the cake between two angles. Both halves of a cut come from the
    same seeds, so they fit together."""
    sponge = grain("#f6c27a", "#e7a455", 11, .75, .55)
    yellow, cream, pink = mat("sun", .35, coat=.4), mat("#fff6e4", .5), gloss("#ff9ccb")
    out = []

    def layer(z0, z1, r, m, soft_=.05):
        pts = [(0, z0), (r - soft_, z0), (r - soft_ * .3, z0 + soft_ * .3), (r, z0 + soft_),
               (r, z1 - soft_), (r - soft_ * .3, z1 - soft_ * .3), (r - soft_, z1), (0, z1)]
        out.extend(sector(lambda t: pts, a0, a1, m))
    layer(0, .45, R, sponge)
    layer(.45, .555, R + .03, yellow, .045)
    layer(.555, .63, R + .015, cream, .033)
    layer(.63, 1.1, R, sponge)
    ds = drips()

    def icing(t):
        L = .03 + .018 * math.sin(9 * t) + .012 * math.sin(17 * t + 2)
        for a, w, long in ds:
            d = abs(wrapped(t - a)) / w
            if d < 1:
                L = max(L, long * (1 - d ** 2.6) ** .42)
        base, th = 1.09, .075
        b = base - .05 - L
        bulb = .03 * min(1, max(0, (L - .12) / .2))
        pts = [(0, TOP), (R * .5, TOP), (R - .13, TOP), (R - .03, TOP - .012), (R + .045, TOP - .05), (R + th, TOP - .11)]
        pts += [(R + th * .9 + bulb * f ** 3, base - (base - b - .06) * f) for f in (0, .25, .5, .75, 1)]
        pts += [(R + th + bulb, b + .035), (R + th * .55 + bulb * .5, b + .004), (R + .012, b - .004),
                (R - .004, b + .04), (R - .004, base), (R * .5, base), (0, base)]
        return pts
    out.extend(sector(icing, a0, a1, pink))

    def inside(t):
        d = (t - a0) % (2 * PI)
        return a1 - a0 >= 2 * PI - .001 or d < a1 - a0
    # Piped swirls round the edge: one faces the camera, so every slice carries it
    cream2 = gloss("paper")
    for i in range(20):
        t = -PI / 2 + 2 * PI * i / 20
        if not inside(t):
            continue
        n, levels = 72, 14
        rings = []
        for j in range(levels + 1):
            f = j / levels
            base_r = .158 * (1 - f ** 1.7) ** .75 + .004
            rings.append([(base_r * (1 + .16 * math.cos(7 * q + 4.5 * f)) * math.cos(q),
                           base_r * (1 + .16 * math.cos(7 * q + 4.5 * f)) * math.sin(q), .25 * f)
                          for q in [2 * PI * s / n for s in range(n)]])
        o = loft(rings, cream2)
        o.location = (1.14 * math.cos(t), 1.14 * math.sin(t), TOP - .02)
        out.append(o)
        if i % 2 == 0:
            out.append(ball(.072, (1.14 * math.cos(t), 1.14 * math.sin(t), TOP + .25), gloss("orange" if i % 4 else "violet")))
    # Sprinkles
    random.seed(8)
    cols = [gloss(c) for c in ("violet", "sun", "orange", "royal", "leaf", "paper")]
    spots = [(.0, -.93)]
    tries = 0
    while len(spots) < 46 and tries < 4000:
        tries += 1
        q, t = .93 * math.sqrt(random.random()), random.uniform(-PI, PI)
        x, y = q * math.cos(t), q * math.sin(t)
        if all((x - a) ** 2 + (y - b) ** 2 > .034 for a, b in spots):
            spots.append((x, y))
    for i, (x, y) in enumerate(spots):
        turn, c = random.uniform(0, PI), cols[i % len(cols)]
        if not inside(math.atan2(y, x)):
            continue
        d = Vector((math.cos(turn), math.sin(turn), 0)) * .065
        p = Vector((x, y, TOP + .035))
        out.append(tube([p - d, p + d], .034, c))
        out.append(ball(.034, p - d, c))
        out.append(ball(.034, p + d, c))
    return out


def stand_parts():
    v, vl = gloss("violet"), gloss("violet_light")
    out = [lathe([(0, -.17), (1.66, -.17), (1.77, -.12), (1.8, -.02), (1.74, .03), (1.68, -.002), (0, -.002)], v, r=.035, n=192)]
    out.append(lathe([(0, -.9), (.98, -.9), (1.0, -.83), (.86, -.76), (.4, -.66), (.27, -.52), (.27, -.34),
                      (.42, -.22), (.7, -.16), (0, -.16)], v, r=.07))
    out.append(ring(.29, .06, (0, 0, -.43), vl))
    for i in range(56):
        t = 2 * PI * i / 56
        out.append(ball(.052, (1.775 * math.cos(t), 1.775 * math.sin(t), -.085), vl))
    return out


def cake():
    mid, span = Vector((0, 0, .3)), 3.9
    # Two loose corners hold the frame still across all the pictures
    pin = [(mid + Vector((sx, sy, sz)) * (span / 2 / math.sqrt(3))) for sx, sy, sz in ((-1, -1, -1), (1, 1, 1))]
    want = [n for n in sys.argv[2:] if n != "draft"]
    names = [f"{k}-{p}" for p in (10, 9, 8) for k in ("cake", "slice")]
    for name in want or names + ["cake-whole"]:
        reset()
        mesh(pin, [], mat("white"))
        base = stand_parts()
        if name == "cake-whole":
            cake_parts(-PI / 2, 3 * PI / 2)
        else:
            kind, p = name.split("-")
            half = PI * int(p) / 100
            a0, a1 = -PI / 2 - half, -PI / 2 + half
            rest = cake_parts(a1, a0 + 2 * PI)
            if kind == "slice":
                # The rest of the cake still shades and hides the slice, but is cut out of it
                for o in base + rest:
                    o.is_holdout = True
                cake_parts(a0, a1)
        shoot(name, turn=0, tilt=30, size=1950, crop=False, quality=100, samples=28, draft=DRAFT, lens=85)


def cakecrop():
    """One shared box for the six, read from the folder of uncropped renders given."""
    src = sys.argv[2]
    names = [f"{k}-{p}" for p in (10, 9, 8) for k in ("cake", "slice")]
    ims = {n: Image.open(os.path.join(src, f"{n}.webp")).convert("RGBA") for n in names}
    boxes = [opaque(i, .006) for i in ims.values()]
    box_ = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    w = min(1000, box_[2] - box_[0])
    os.makedirs(OUT, exist_ok=True)
    for n, i in ims.items():
        out = i.crop(box_)
        out = out.resize((w, round(out.height * w / out.width)), Image.LANCZOS)
        f = os.path.join(OUT, f"{n}.webp")
        out.save(f, quality=83, method=6)
        print(f"{n}: {out.width}x{out.height}, {os.path.getsize(f) // 1024} KB", file=sys.stderr)


def cakefork():
    st, v = steel("#e4e2ea", .2), gloss("violet")
    # The tines and neck as one piece of steel; the outer left tine is the broad cutting one
    head = [(-.11, -.3), (-.1, .1), (-.2, .3), (-.42, .55), (-.46, 1.0), (-.42, 1.62), (-.31, 1.68), (-.19, 1.48),
            (-.17, .95), (-.12, .88), (-.07, .95), (-.06, 1.6), (.02, 1.72), (.1, 1.6), (.11, .95), (.16, .88),
            (.21, .95), (.23, 1.52), (.32, 1.67), (.41, 1.52), (.42, 1.0), (.39, .55), (.2, .3), (.1, .1), (.11, -.3)]
    # Melted into one skin, then dished and curved so the steel catches the light
    melt([plate(soft(head, .03, 4, True), .12, .018, st)], st, .009, 5)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = bpy.context.object
    bpy.ops.object.convert(target="MESH")
    for q in o.data.vertices:
        x, z = q.co.x, q.co.z
        q.co.y += 1.5 * x * x * min(1, max(0, z + .1)) + .2 * max(0, z - .55) ** 2 - .12 * math.sin(PI * min(1, max(0, (z + .3) / 1.4)))
    lathe([(0, -.48), (.17, -.48), (.2, -.42), (.2, -.3), (.15, -.24), (0, -.24)], st, r=.035)
    lathe([(0, -2.05), (.12, -2.04), (.22, -1.96), (.245, -1.75), (.2, -1.3), (.145, -.8), (.155, -.52),
           (.17, -.46), (0, -.46)], v, r=.08, scale=(1.1, .82, 1))
    ring(.155, .028, (0, 0, -.56), st)
    lathe([(0, -2.12), (.08, -2.11), (.14, -2.03), (.12, -1.98), (0, -1.98)], st, r=.03)
    tube([(-.07, -.19, -1.75), (-.085, -.2, -1.45), (-.065, -.17, -1.15)], .024, mat("#f1ebff", .2, glow=.45))
    pose(everything(), (-.12, math.radians(38), math.radians(8)))
    fly("cakefork", turn=10, tilt=14, px=700)


# 3. The bottle and its cap

def bottle():
    drink = mat("#f55a00", .3, coat=.35, glow=.22)
    drink.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = .15
    glass, edge = see_through("#bfeadb", .05), see_through("#d8f7ee", .8)
    neck = see_through("#c4ecdf", .24)
    out = [(0, 0), (.62, 0), (.76, .06), (.8, .2), (.77, .34), (.8, .44), (.8, 1.62), (.77, 1.72), (.8, 1.82),
           (.75, 2.02), (.56, 2.27), (.36, 2.52), (.28, 2.78), (.27, 3.34), (.31, 3.38), (.31, 3.42), (.28, 3.44)]
    # The drink fills the bottle up to the foot of the neck
    lathe([(0, .11), (.6, .11), (.745, .15), (.775, .27), (.745, .36), (.775, .46), (.775, 1.62), (.745, 1.72),
           (.775, 1.82), (.725, 2.01), (.54, 2.24), (.34, 2.5), (.265, 2.7), (0, 2.7)], drink, r=.05)
    lathe(out, glass, r=.07)
    lathe([(.272, 2.7), (.272, 3.34), (.312, 3.38), (.312, 3.42)], neck, r=.02)
    # Thick foot, the lip of the open mouth
    lathe([(0, 0), (.62, 0), (.76, .06), (.795, .15), (0, .15)], see_through("#9fd6c4", .9), r=.04)
    lathe([(.26, 3.36), (.34, 3.39), (.37, 3.47), (.34, 3.55), (.28, 3.57), (.22, 3.55), (.21, 3.45), (.26, 3.36)],
          edge, r=.035)
    ring(.275, .018, (0, 0, 3.562), mat("violet_ink", .3))
    ring(.295, .022, (0, 0, 3.27), edge)
    # Fizz
    random.seed(5)
    for _ in range(16):
        t = math.radians(random.uniform(-150, -30))
        z = random.choice((random.uniform(.25, .55), random.uniform(1.72, 2.05)))
        q = .785 if z < 1.8 else .745
        ball(random.uniform(.016, .034), (q * math.cos(t), q * math.sin(t), z), mat("#ffd9a0", .2, glow=.5))
    # Shine on the glass, broken where the label goes round
    for t, q, z0, z1, w in ((-142, .808, .28, .6, .034), (-142, .808, 1.62, 1.86, .034), (-131, .808, .36, .56, .013),
                            (-38, .808, 1.66, 1.9, .012), (-132, .285, 2.82, 3.2, .026)):
        a = math.radians(t)
        tube([(q * math.cos(a), q * math.sin(a), z) for z in (z0, (z0 + z1) / 2, z1)], w, mat("white", .2, glow=.7))
    # Label
    W, Hh = 2000, round(2000 * .82 / (2 * PI * .815))
    im = Image.new("RGB", (W, Hh), C["paper"])
    d = ImageDraw.Draw(im)
    for y0, y1, c in ((0, 34, "violet"), (48, 60, "orange"), (Hh - 34, Hh, "violet"), (Hh - 60, Hh - 48, "orange")):
        d.rectangle((0, y0, W, y1), C[c])
    size = 10
    while ImageFont.truetype(FONT, size + 2).getlength("Payday") < W * .245:
        size += 2
    d.text((W / 2, Hh / 2), "Payday", font=ImageFont.truetype(FONT, size), fill=C["violet"], anchor="mm")
    for x in (W * .345, W * .655):
        d.polygon([(x + (30 if i % 2 == 0 else 12) * math.sin(PI * i / 5), Hh / 2 - (30 if i % 2 == 0 else 12) * math.cos(PI * i / 5))
                   for i in range(10)], C["orange"])
    f = os.path.join(TMP, "label.png")
    im.save(f)
    wrap(.815, .7, 1.52, picture(f, .55))
    flat("bottle", 300, marks=[("mouth centre", (0, 0, 3.56))], spans=[("mouth outer width", .74), ("mouth opening width", .44)])
    settle("bottle")


def bottlecap():
    y_, st = gloss("sun"), steel("#d9d6e0", .28)
    n = 504

    def rings(levels):
        return [[((r * (1 + f * math.cos(21 * t))) * math.cos(t), (r * (1 + f * math.cos(21 * t))) * math.sin(t),
                  z + drop * (.5 - .5 * math.cos(21 * t))) for t in [2 * PI * i / n for i in range(n)]]
                for r, z, f, drop in levels]
    top = [(.01, .5, 0, 0), (.4, .49, 0, 0), (.72, .465, 0, 0), (.8, .45, 0, 0), (.84, .475, 0, 0), (.9, .48, 0, 0),
           (.97, .44, 0, 0), (1.01, .36, .012, 0), (1.04, .24, .035, 0), (1.09, .12, .05, 0), (1.15, .02, .055, .02),
           (1.17, -.02, .055, .03), (1.14, -.045, .055, .03)]
    loft(rings(top), y_, ends=False)
    under = [(1.14, -.045, .055, .03), (1.06, -.01, .045, .01), (.98, .15, .02, 0), (.9, .34, 0, 0), (.01, .36, 0, 0)]
    loft(rings(under), st, ends=False)
    star_ = shape(star(5, .52, .235, .05), .02, (0, 0, .5), gloss("violet"), .016, (0, 0, 0))
    star_.data.bevel_resolution = 6
    pose(everything(), (math.radians(30), math.radians(-18), math.radians(8)))
    fly("bottlecap", turn=16, tilt=22, px=600)


# 4. The locker

OW, OH, OZ = 2.04, 2.56, 1.52  # The opening, and the height of its middle.


def locker():
    g, deep = gloss("leaf"), mat("#0e4a30", .55)
    front = slab(2.4, 3.0, .2, .3, .09, g, (0, -.55, 1.5), holes=[rounded(OW + .18, OH + .18, .15)[::-1]])
    # Sides and back of the case
    box((2.02, .9, .06), (0, .0, .06), g, .02)
    box((2.02, .9, .06), (0, .0, 2.94), g, .02)
    for s in (-1, 1):
        box((.08, .9, 2.6), (s * 1.14, .0, 1.5), g, .03)
    # A raised lip round the opening
    shape(rounded(OW + .14, OH + .14, .13), .02, (0, -.7, OZ), satin("#2aa873"), .02, holes=[rounded(OW, OH, .08)[::-1]])
    # Inside: walls that narrow towards the back
    w, h, k, y0, y1 = OW / 2 + .06, OH / 2 + .06, .2, -.56, .35
    near = [(-w, y0, OZ - h), (w, y0, OZ - h), (w, y0, OZ + h), (-w, y0, OZ + h)]
    far = [(-w + k, y1, OZ - h + k), (w - k, y1, OZ - h + k), (w - k, y1, OZ + h - k), (-w + k, y1, OZ + h - k)]
    for i, c in enumerate(("#1a6b47", "#14583a", "#0b3d28", "#14583a")):
        mesh([near[i], near[(i + 1) % 4], far[(i + 1) % 4], far[i]], [(0, 1, 2, 3)], mat(c, .5), flat=True)
    mesh(far, [(0, 1, 2, 3)], deep, flat=True)
    # Two shelves, tipped so their tops show
    for z in (OZ - OH / 6 - .02, OZ + OH / 6 - .02):
        t = .7
        a, b = OW / 2 + .03, OW / 2 - .14
        mesh([(-a, -.5, z), (a, -.5, z), (b, .34, z + .13), (-b, .34, z + .13)], [(0, 1, 2, 3)], mat("#35b07d", .35), flat=True)
        slab(OW + .08, .11, .03, .08, .02, g, (0, -.52, z - .045))
    # Header light and feet
    z = OZ + OH / 2 + .13
    for x, c, glow in ((.86, "sun", .7), (.7, "paper", .1)):
        lathe([(0, 0), (.045, 0), (.042, .03), (0, .045)], mat(c, .2, coat=1, glow=glow), (x, -.7, z), FRONT, r=.012)
    slab(.5, .085, .04, .04, .012, mat("#0e4a30", .5), (-.66, -.7, z))
    for x in (-.86, .86):
        slab(.36, .14, .05, .5, .04, gloss("violet_ink"), (x, -.2, -.06))
    flat("locker", 300, marks=[("opening top left", (-OW / 2, -.7, OZ + OH / 2)), ("opening bottom right", (OW / 2, -.7, OZ - OH / 2))],
         spans=[("opening width", OW), ("opening height", OH)], fill=40)


def locker_door():
    g, st, dark = gloss("leaf"), steel("#e0dee8", .22), mat("#0a3825", .6)
    slab(OW, OH, .09, .2, .05, g, (0, 0, OZ))
    slab(OW - .2, OH - .2, .08, .06, .028, satin("#25996a"), (0, -.11, OZ))
    F = -.14
    for i in range(4):
        z = OZ + .98 - i * .15
        slab(.96, .075, .037, .03, .008, dark, (-.2, F - .004, z))
        slab(.96, .05, .025, .07, .02, g, (-.2, F - .025, z + .052))
    # Number plate
    at = (-.2, F - .03, OZ + .02)
    slab(.8, .52, .1, .1, .035, gloss("orange"), at)
    words("24", .4, (at[0], at[1] - .058, at[2] - .005), mat("white", .3, coat=.6), depth=.012)
    for s in (-1, 1):
        lathe([(0, 0), (.028, 0), (.025, .02), (0, .026)], st, (at[0] + s * .32, at[1] - .05, at[2]), FRONT, r=.006)
    # Keyhole in its round plate
    kx, kz = .66, OZ
    lathe([(0, 0), (.19, 0), (.19, .045), (.15, .08), (.12, .062), (0, .066)], st, (kx, F, kz), FRONT, r=.02)
    key_ = [(.028 * 1, -.095), (.034, -.02)] + [(.056 * math.cos(math.radians(a)), .025 + .056 * math.sin(math.radians(a)))
                                                for a in range(-55, 236, 12)] + [(-.034, -.02), (-.028, -.095)]
    shape(key_, .012, (kx, F - .078, kz), mat("#17121f", .4), .004)
    # Hinge barrels down the left, and a plate low down
    for z in (OZ + .82, OZ - .82):
        cyl(.06, .34, (-OW / 2 + .13, F - .03, z), st, .02)
        for q in (-.06, .06):
            ring(.06, .006, (-OW / 2 + .13, F - .03, z + q), mat("#8d89a0", .3, 1))
    for i, L in enumerate((.62, .4)):
        slab(L, .065, .032, .03, .009, mat("paper", .45), (-.2 - (.62 - L) / 2, F - .006, OZ - .76 - i * .15))
    flat("locker-door", 300, marks=[("keyhole centre", (kx, F - .08, kz))], fill=60,
         window=(-OW / 2, OZ - OH / 2, OW / 2, OZ + OH / 2))


# 5. The record bin's front

def binfront():
    wood = grain("#d89a5b", "#b9753c", 2.2, .42, .15, .35, (.45, 3, 7))
    v, st = gloss("violet"), steel("#e0dee8", .22)
    for z, h in ((1.085, .65), (.43, .65)):
        slab(5.94, h, .14, .34, .06, wood, (0, 0, z))
    slab(5.8, 1.2, .1, .14, .02, mat("#6d4022", .6), (0, .1, .75))
    # Violet trim: a fat rail on top, a thin one below, and capped corners
    slab(6.04, .2, .1, .5, .085, v, (0, 0, 1.44))
    slab(6.0, .12, .055, .44, .045, v, (0, 0, .07))
    for s in (-1, 1):
        slab(.24, 1.42, .11, .42, .08, v, (s * 2.92, 0, .75))
        for z in (.27, 1.23):
            lathe([(0, 0), (.055, 0), (.05, .03), (0, .045)], st, (s * 2.92, -.21, z), FRONT, r=.012)
    # The empty label holder
    at = (0, -.21, .75)
    slab(1.62, .6, .12, .08, .03, v, at)
    slab(1.42, .4, .045, .03, .008, mat("paper", .75), (0, -.262, .75))
    shape(rounded(1.45, .43, .06), .025, (0, -.272, .75), st, .018, holes=[rounded(1.37, .35, .035)[::-1]])
    for s in (-1, 1):
        lathe([(0, 0), (.038, 0), (.034, .022), (0, .03)], st, (s * .755, -.25, .75), FRONT, r=.008)
    flat("binfront", 194.4, tilt=8, marks=[("label centre", (0, -.28, .75))], spans=[("label width", 1.37), ("label height", .35)], fill=40)


def wedge(a0, a1, r0, r1, n=24):
    """A slice of a half ring, in degrees from the left."""
    at = lambda r, a: (-r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
    steps = [a0 + (a1 - a0) * i / n for i in range(n + 1)]
    return [at(r1, a) for a in steps][::-1] + [at(r0, a) for a in steps]


def dial():
    """The floor dial over a lift: one colour a floor, in the order of the wall behind it."""
    o, st = gloss("orange"), steel("#e0dee8", .22)
    R = 2.0
    half = [(-R - .2, -.34)] + [(-(R + .2) * math.cos(PI * i / 72), (R + .2) * math.sin(PI * i / 72)) for i in range(73)] + [(R + .2, -.34)]
    plate(soft(half[::-1], .12, 6, True), .34, .1, o, y=.1)
    plate(wedge(0, 180, .5, R + .04, 72), .06, .02, satin("violet_deep"), y=-.09)
    for i, c in enumerate(("violet_pale", "sun", "blue", "pink", "peach", "sand")):
        a = i * 30
        plate(wedge(a + 1.1, a + 28.9, .56, R - .02), .09, .03, satin(c), y=-.13)
        m = math.radians(a + 15)
        words(str(i + 1), .56, (-1.52 * math.cos(m), -.185, 1.52 * math.sin(m)), mat("ink", .5), rot=(PI / 2, m - PI / 2, 0), depth=.012)
    lathe([(0, 0), (.44, 0), (.44, .1), (.36, .16), (0, .16)], st, (0, -.06, 0), FRONT, r=.03)
    for s in (-1, 1):
        lathe([(0, 0), (.07, 0), (.064, .035), (0, .05)], st, (s * 2.02, -.06, -.16), FRONT, r=.012)
    flat("dial", 230, marks=[("pin", (0, 0, 0))], fill=60)


def needle():
    """The dial's hand, straight up, at the same scale."""
    v = gloss("violet")
    hand = [(-.1, 0), (.1, 0), (.055, 1.5), (0, 1.74), (-.055, 1.5)]
    plate(soft(hand[::-1], .04, 5, True), .1, .035, v, y=-.3)
    lathe([(0, 0), (.24, 0), (.24, .1), (.17, .17), (0, .17)], v, (0, -.24, 0), FRONT, r=.03)
    ball(.075, (0, -.42, 0), gloss("sun"), (1, .5, 1))
    flat("needle", 230, marks=[("pin", (0, 0, 0))], fill=60)


def cookie():
    """A fortune cookie: a disc folded in half, then bent round until its corners nearly meet."""
    R, P, nu, nv = .5, .27, 128, 64
    m = mat("#e8b061", .62, coat=.08, bump=.45)
    t = m.node_tree
    col = t.nodes.new("ShaderNodeVertexColor")
    col.layer_name = "bake"
    t.links.new(col.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"])
    light, dark = rgb("#ffcb78"), rgb("#c0701f")
    v, f, c = [], [], []
    for s in (-1, 1):
        base = len(v)
        for j in range(nv + 1):
            r = j / nv
            for i in range(nu + 1):
                th = PI * i / nu
                u, w = r * math.cos(th), r * math.sin(th)
                puff = P * min(1, w / .34) ** .5 * (1 - .5 * w * w) * (.6 + .55 * math.sin(min(1, abs(u) * 1.7) * PI / 2)) * max(0, 1 - u * u) ** .4
                a, q = u / R, R + s * puff
                deep = .3 * math.exp(-(u / .22) ** 2) * (1 - w) ** 2
                wave = .012 * math.sin(th * 9 + s) * r ** 6
                v.append((q * math.sin(a), -q * math.cos(a), w + deep + wave))
                spots = max(0, math.sin(u * 9 + w * 4 + s) * math.sin(w * 11 - u * 5)) ** 2
                k = min(1, max(0, (r - .8) / .2)) ** 1.5 * .9 + .35 * spots 
                k = min(1, k)
                c.append([light[n] + (dark[n] - light[n]) * k for n in range(3)] + [1])
        for j in range(nv):
            for i in range(nu):
                k = base + j * (nu + 1) + i
                f.append((k, k + 1, k + nu + 2, k + nu + 1))
    me = bpy.data.meshes.new("cookie")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    ca = me.color_attributes.new("bake", "FLOAT_COLOR", "POINT")
    for i, x in enumerate(c):
        ca.data[i].color = x
    me.polygons.foreach_set("use_smooth", [True] * len(f))
    o = bpy.data.objects.new("cookie", me)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=.0005)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    x = o.modifiers.new("thick", "SOLIDIFY")
    x.thickness, x.offset = .045, 0
    x = o.modifiers.new("round", "BEVEL")
    x.width, x.segments, x.limit_method = .015, 3, "ANGLE"
    # The slip, tucked in one side and turned a little our way
    b = -.62 / R
    slip = [shape(rounded(.42, 1.3, .02), .006, (0, 0, 0), mat("paper", .8), .003)]
    slip += [words("?", .42, (0, s * .012, .4), mat("ink", .6), rot=(PI / 2, 0, r)) for s, r in ((-1, 0), (1, PI))]
    pose(slip, (.1, -.1, b + .36), (R * math.sin(b), -R * math.cos(b), .98))
    bpy.ops.object.select_all(action="DESELECT")
    for o in list(bpy.context.scene.objects):
        if o.type in {"CURVE", "FONT"}:  # As curves they'd report boxes far too big.
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    shoot("cookie", turn=155, tilt=-14, size=1000, quality=84, draft=DRAFT, samples=48)


# 7. The people counter from a shop door. Its digits are drawn on the page.

CLICK = 300


def clicker():
    o, st, dark = gloss("orange"), steel("#e6e4ec", .2), mat("violet_ink", .4)
    F = -.62
    # The finger loop hangs behind the body
    ring(.5, .085, (0, .1, -1.72), steel("#dcdae2", .24), FRONT)
    box((.5, .34, .3), (0, .1, -1.3), st, .08)
    # Case: a steel tyre round an enamel drum
    lathe([(0, -.42), (1.3, -.42), (1.42, -.3), (1.42, .2), (1.3, .34), (0, .34)], st, (0, 0, 0), FRONT, r=.09)
    lathe([(0, .3), (1.27, .3), (1.25, .5), (1.12, .62), (0, .62)], o, (0, 0, 0), FRONT, r=.1)
    # The window: a steel frame with three paper drums behind it
    slab(2.2, 1.24, .22, .16, .045, st, (0, F - .02, .2))
    slab(2.03, 1.07, .14, .06, .012, dark, (0, F - .09, .2))
    for i in (-1, 0, 1):
        slab(.62, .98, .05, .05, .02, paper("paper"), (i * .655, F - .115, .2))
    # Two rivets, and the mark inlaid under the window
    for x in (-1, 1):
        lathe([(0, 0), (.075, 0), (.07, .035), (0, .05)], st, (x * .78, F + .02, -.72), FRONT, r=.015)

    def leaf(w, h, x, lean, m, y, r):
        plate(rot2(rounded(w, h, r), lean, (x, -.78)), .034, .012, m, y)
    leaf(.3, .42, -.13, .0, gloss("violet_pale"), F - .004, .07)
    leaf(.36, .48, .1, -math.radians(12), o, F - .016, .09)
    leaf(.29, .41, .1, -math.radians(12), gloss("paper"), F - .03, .07)
    # The knob that sets it back to nought
    turned([(1.36, .14), (1.5, .14), (1.5, .27), (1.78, .27), (1.78, 0)], gloss("violet"), z=0, y=-.05, r=.03)
    for i in range(7):
        turned([(1.545 + i * .032, .27), (1.553 + i * .032, .282), (1.561 + i * .032, .27)], gloss("violet"), z=0, y=-.05, r=0)
    flat("clicker", CLICK, marks=[("window", (0, F, .2)), ("rim", (0, F, 1.42))],
         spans=[("drums wide", 1.93), ("drums high", .98), ("case", 2.84)], fill=80)


def clicker_thumb():
    """The lever you press. It goes down behind the case."""
    st, v = steel("#dcdae2", .24), gloss("violet")
    slab(.46, .9, .06, .3, .05, st, (0, 0, .45))
    box((1.3, .62, .3), (0, 0, 1.0), v, .13)
    for i in range(5):
        box((.05, .5, .05), ((i - 2) * .2, -.02, 1.15), gloss("violet_light"), .02)
    flat("clicker-thumb", CLICK, spans=[("pad", 1.3)])


if __name__ == "__main__":
    reset()
    globals()[sys.argv[1].replace("-", "_")]()
