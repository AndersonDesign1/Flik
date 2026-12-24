"""The sample shop's counter and fittings: a till, a basket, a staff badge, a
switchboard, a bell, a paint roller and an armchair.
`python shop.py <name> [draft]`; see studio.py."""

from life import *  # First: it loads bpy, which brings the next one.

from mathutils import noise


def prism(points, w, m, bevel=.08, x=0):
    """A side outline (y, z) pushed across the width, every edge rounded."""
    n = len(points)
    v = [(x + s * w / 2, y, z) for s in (-1, 1) for y, z in points]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    f += [tuple(range(n)), tuple(range(n, 2 * n))]
    return finish(mesh(v, f, m, flat=True), None, bevel)


def loft(rings, m, ends=True):
    """Skins a stack of rings that have the same number of points."""
    n, k = len(rings[0]), len(rings)
    v = [p for r in rings for p in r]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
         for j in range(k - 1) for i in range(n)]
    if ends:
        f += [tuple(range(n)), tuple(range((k - 1) * n, k * n))]
    return mesh(v, f, m)


def coin(at, rot=(0, 0, 0), r=.17):
    gold = mat("sun", .3, .3, coat=1)
    a = lathe([(0, 0), (r, 0), (r, .06), (r * .76, .06), (r * .72, .045), (0, .045)], gold, at, rot, r=.012, n=64)
    b = lathe([(0, .04), (r * .42, .04), (r * .38, .062), (0, .066)], gold, at, rot, r=.01, n=48)
    return [a, b]


def till():
    v, vd, vl = gloss("violet"), satin("violet_deep"), gloss("violet_light")
    o, st = gloss("orange"), steel()
    # The drawer case
    box((2.5, 1.9, .12), (0, 0, .06), vd, .04)
    for s in (-1, 1):
        box((.2, 1.9, .5), (s * 1.15, 0, .33), v, .07)
    box((2.3, .2, .5), (0, .85, .33), v, .05)
    box((2.5, 1.9, .14), (0, 0, .62), v, .06)
    # Drawer, pulled out, with coins in it
    y0 = -1.36
    box((2.04, 1.1, .08), (0, y0 + .5, .17), vd, .02)
    for s in (-1, 1):
        box((.08, 1.05, .24), (s * .98, y0 + .5, .31), vl, .025)
        box((.05, .9, .14), (s * .33, y0 + .5, .25), vl, .015)
    box((2.2, .15, .4), (0, y0 - .02, .32), v, .06)
    shape(rounded(.6, .14, .07), .03, (0, y0 - .1, .32), mat("violet_ink", .5), .008)
    tube([(-.22, y0 - .09, .32), (-.19, y0 - .2, .32), (.19, y0 - .2, .32), (.22, y0 - .09, .32)], .04, st)
    random.seed(4)
    for x, n in ((-.66, 5), (.0, 4), (.66, 6)):
        for i in range(n):
            coin((x + random.uniform(-.04, .04), y0 + .3 + random.uniform(-.03, .03), .25 + i * .065))
    coin((-.7, y0 + .58, .34), (.75, .2, 0))
    coin((.12, y0 + .52, .33), (.6, -.3, 0))
    coin((.66, y0 + .64, .24))
    # Body: a sloped key bed and a raised back
    a, b = (-.9, .96), (.16, 1.52)
    prism([(-.92, .68), a, b, (.3, 1.92), (.9, 1.92), (.95, .68)], 2.36, v, .11)
    tilt = math.atan2(b[1] - a[1], b[0] - a[0])
    along = Vector((0, math.cos(tilt), math.sin(tilt)))
    up = Vector((0, -math.sin(tilt), math.cos(tilt)))
    mid = Vector((0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
    box((2.0, 1.02, .08), mid + up * .01, vd, .035, (tilt, 0, 0))
    cols = ("pink", "sun", "paper")
    for j in range(3):
        for i in range(4):
            p = mid + along * ((j - 1) * .32) + Vector(((i - 1.5) * .37 - .22, 0, 0)) + up * .03
            lathe([(0, 0), (.09, 0), (.09, .08), (0, .08)], mat("violet_ink", .5), p, (tilt, 0, 0), r=.01, n=48)
            lathe([(0, .07), (.14, .07), (.14, .16), (.11, .19), (0, .175)], gloss(cols[(i + j) % 3]), p, (tilt, 0, 0), r=.035, n=64)
    for j, c in ((0, "orange"), (1, "paper")):
        p = mid + along * (-.22 if j == 0 else .27) + Vector((.73, 0, 0)) + up * .04
        h = .52 if j == 0 else .34
        box((.34, h, .16), p + up * .07, gloss(c), .07, (tilt, 0, 0))
    # The window on top
    box((.5, .26, .3), (-.1, .6, 2.0), vd, .06)
    box((1.82, .46, .8), (-.1, .57, 2.46), v, .15)
    shape(rounded(1.54, .54, .1), .04, (-.1, .33, 2.46), mat("violet_ink", .15, coat=1), .012)
    words("$29.00", .38, (-.1, .292, 2.455), mat("paper", .4, glow=.55))
    # A slip from the printer and a key lock
    box((.36, .12, .06), (.96, .62, 1.93), mat("ink", .5), .02)
    box((.24, .018, .34), (.98, .62, 2.1), paper("paper"), .006)
    for i in range(3):
        box((.15, .006, .025), (.98, .608, 2.2 - i * .07), mat("violet", .6), .002)
    # Crank on the side
    side = (0, PI / 2, 0)
    cyl(.27, .12, (1.23, .38, 1.2), o, .04, side)
    cyl(.1, .24, (1.34, .38, 1.2), st, .02, side)
    sweep([(1.45, .38, 1.2), (1.45, .02, 1.56)], rounded(.13, .1, .045, 5), st, up=(1, 0, 0))
    cyl(.09, .14, (1.45, .38, 1.2), o, .03, side)
    cyl(.05, .2, (1.54, .02, 1.56), st, .012, side)
    ball(.17, (1.68, .02, 1.56), o)
    stand("till", turn=25, tilt=21, px=800)


def basket():
    o, dark = gloss("orange"), satin("violet")
    H, z0 = 1.12, .06

    def loop(w, d, z, r=.34):
        return [(x, y, z) for x, y in rounded(w, d, r, 10)]

    def size(t):
        return 1.94 + .46 * t, 1.18 + .38 * t
    outer = [loop(*size(t), z0 + H * t) for t in (0, .5, 1)]
    inner = [loop(size(t)[0] - .14, size(t)[1] - .14, z0 + H * t, .28) for t in (1, .5, 0)]
    walls = loft(outer + inner + [outer[0]], o, ends=False)
    holes = []
    for i in range(7):
        x = (i - 3) * .25
        for s in (-1, 1):
            holes.append(box((.1, .6, .56), (x, s * .69, z0 + .56), None, .048))
    for i in range(4):
        y = (i - 1.5) * .23
        for s in (-1, 1):
            holes.append(box((.6, .1, .56), (s * 1.09, y, z0 + .56), None, .048))
    cut(walls, *holes)
    finish(walls, None, .018, segments=2)
    loft([loop(1.9, 1.14, z) for z in (.02, .14)], o)
    sweep(loop(2.04, 1.28, .09), rounded(.1, .14, .045, 4), o, closed=True)
    w, d = size(1)
    sweep(loop(w - .03, d - .03, z0 + H), rounded(.19, .16, .07, 6), o, closed=True)

    def handle(rot, rise):
        p = [(-1.1, 0, 0), (-1.02, 0, rise * .5), (-.72, 0, rise * .92), (0, 0, rise),
             (.72, 0, rise * .92), (1.02, 0, rise * .5), (1.1, 0, 0)]
        g = [sweep(curve(p), rounded(.11, .13, .05, 5), dark, up=(0, 1, 0)),
             sweep(curve([(-.42, 0, rise * .985), (0, 0, rise), (.42, 0, rise * .985)]), rounded(.19, .22, .09, 6), satin("violet_light"), up=(0, 1, 0))]
        pose(g, rot, (0, 0, z0 + H - .05))
    handle((-.08, 0, 0), 1.45)
    handle((-1.38, 0, 0), 1.2)
    for s in (-1, 1):
        cyl(.13, .12, (s * 1.2, 0, z0 + H - .05), dark, .035, (0, PI / 2, 0))

    def file(c, ink, at, rot):
        w, h, k = .94, 1.34, .3
        g = [shape([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2 - k), (w / 2 - k, h / 2), (-w / 2, h / 2)],
                   .05, (0, 0, 0), satin(c), .022),
             shape([(w / 2 - k, h / 2), (w / 2, h / 2 - k), (w / 2 - k, h / 2 - k)],
                   .04, (0, -.05, 0), satin("violet_pale" if c == "violet" else "paper"), .015)]
        for i, L in enumerate((.36, .62, .5)):
            z = .42 - i * .19
            g.append(box((L, .02, .07), (-w / 2 + .14 + L / 2, -.05, z), mat(ink, .6), .009))
        pose(g, rot, at)
    file("violet", "paper", (-.5, .08, 1.3), (.04, -.2, 0))
    file("pink", "violet_ink", (.1, -.16, 1.17), (-.02, .1, 0))
    # A yellow box peeking out
    g = [box((.66, .44, 1.0), (0, 0, 0), satin("sun"), .07),
         shape(rounded(.46, .34, .07), .02, (0, -.23, .2), paper("paper"), .006),
         shape(star(5, .12, .06), .015, (0, -.25, .2), mat("orange", .45), .006)]
    pose(g, (0, .2, -.12), (.7, .12, 1.18))
    stand("basket", turn=24, tilt=19, px=780)


def badge():
    W, H = 1.72, 2.3
    white, st, pink = gloss("white"), steel(), satin("pink")

    def art(p):
        p.box(0, 0, W, H, "white")
        p.box(0, H - .56, W, H, "royal")
        cx, cy = W / 2, 1.13
        p.dot(cx, cy, .52, "blue")
        p.dot(cx, cy, .43, "sun")
        for s in (-1, 1):
            p.dot(cx + s * .15, cy + .09, .06, "ink")
        p.line([(cx + .22 * math.cos(math.radians(a)), cy - .04 + .2 * math.sin(math.radians(a)))
                for a in range(208, 333, 6)], .062, "ink")
    shape(rounded(W + .1, H + .1, .22), .09, (0, 0, 0), white, .035)
    pts = rounded(W, H, .19)
    mesh([(x, -.084, z) for x, z in pts], [tuple(range(len(pts)))], print_(W, H, art, .35, .4),
         uv=[((x + W / 2) / W, (z + H / 2) / H) for x, z in pts], flat=True)
    words("STAFF", .38, (0, -.092, -.82), mat("violet_ink", .5), tight=1.02)
    words("FLIK SHOP", .13, (0, -.092, H / 2 - .39), mat("white", .5), tight=1.08)
    # Slot, clip and swivel
    top = H / 2
    shape(rounded(.46, .11, .054), .012, (0, -.092, top - .14), mat("violet_ink", .6), .004)
    sweep(curve([(-.13, -.14, top - .14), (-.14, -.15, top + .06), (-.07, -.08, top + .2), (.07, -.08, top + .2),
                 (.14, -.15, top + .06), (.13, -.14, top - .14)], 10), rounded(.07, .05, .022, 4), st, up=(0, 1, 0))
    tube([(-.13, -.14, top - .14), (0, -.14, top - .15), (.13, -.14, top - .14)], .035, st)
    box((.2, .13, .22), (0, -.07, top + .28), st, .05)
    ring(.12, .036, (0, -.07, top + .45), st, FRONT)
    box((.44, .17, .3), (0, -.05, top + .68), st, .06)
    for x in (-.11, .11):
        cyl(.032, .03, (x, -.14, top + .68), mat("grey", .3, 1), .008, FRONT)
    # Lanyard
    b = top + .78
    half = [(.08, b), (.34, b + .34), (.76, b + .82), (.77, b + 1.28), (.45, b + 1.62)]
    p = [(-x, -.02, z) for x, z in half] + [(0, -.02, b + 1.72)] + [(x, .02, z) for x, z in half[::-1]]
    sweep(curve(p, 16), rounded(.21, .06, .027, 4), pink, up=(0, 1, 0))
    box((.3, .14, .16), (0, -.02, b + .03), pink, .05)
    pose(everything(), (0, -.09, 0))
    fly("badge", turn=18, tilt=7, px=850)


def switchboard():
    blue, st, k = gloss("royal"), steel(), mat("ink", .5)
    box((2.3, .86, 2.66), (0, 0, 1.62), blue, .24)
    shape(rounded(1.96, 2.3, .18), .05, (0, -.44, 1.62), satin("blue"), .022)
    for s in (-1, 1):
        box((.52, .95, .3), (s * .7, 0, .15), gloss("violet"), .1)
        for z in (.62, 2.62):
            cyl(.055, .04, (s * .84, -.49, z), st, .014, FRONT)
            box((.075, .012, .018), (s * .84, -.514, z), k, .003, (0, .7, 0))
    # A cable lug on top
    cyl(.25, .2, (-.55, 0, 3.0), gloss("violet"), .06)
    tube([(-.55, 0, 3.0), (-.55, 0, 3.34), (-.9, .05, 3.5), (-1.3, .1, 3.22), (-1.34, .2, 2.5), (-1.0, .4, 2.0)], .08, gloss("orange"))
    # Dial
    at = (-.34, -.46, 2.2)
    lathe([(0, 0), (.52, 0), (.52, .1), (.47, .15), (.42, .13), (.42, .06), (0, .06)], gloss("white"), at, FRONT, r=.025)
    for i in range(9):
        a = math.radians(210 - i * 30)
        big = i % 2 == 0
        box((.035 if big else .022, .012, .11 if big else .07), (at[0] + .31 * math.cos(a), at[1] - .068, at[2] + .31 * math.sin(a)),
            mat("orange" if i > 6 else "violet_ink", .5), .004, (0, PI / 2 - a, 0))
    a = math.radians(56)
    d = Vector((math.cos(a), 0, math.sin(a)))
    n = Vector((-d.z, 0, d.x))
    c = Vector((at[0], at[1] - .09, at[2]))
    needle = [c + n * .045 - d * .08, c + d * .34, c - n * .045 - d * .08]
    shape([(p.x - c.x, p.z - c.z) for p in needle], .02, c, mat("orange", .35), .008)
    cyl(.075, .06, (at[0], at[1] - .11, at[2]), gloss("violet"), .022, FRONT)
    # Two lamps
    for z, col, glow in ((2.48, "orange", .55), (1.96, "sun", .08)):
        lathe([(0, 0), (.2, 0), (.2, .08), (.15, .1), (0, .1)], st, (.6, -.46, z), FRONT, r=.02)
        lathe([(0, .08), (.135, .08), (.13, .15), (.09, .21), (0, .235)], mat(col, .15, coat=1, glow=glow), (.6, -.46, z), FRONT, r=.04)
    # Three levers: up, down, up
    for x, col, t in ((-.62, "pink", .66), (0, "sun", -.66), (.62, "orange", .66)):
        z = 1.02
        shape(rounded(.38, .92, .18), .07, (x, -.47, z), gloss("violet"), .03)
        shape(rounded(.13, .62, .064), .012, (x, -.54, z), mat("violet_ink", .6), .004)
        d = Vector((0, -math.cos(t), math.sin(t)))
        p = Vector((x, -.5, z))
        cyl(.12, .2, p, st, .04, (0, PI / 2, 0))
        sweep([p, p + d * .56], [(.065 * math.cos(2 * PI * i / 24), .065 * math.sin(2 * PI * i / 24)) for i in range(24)],
              st, up=(1, 0, 0))
        ball(.2, p + d * .68, gloss(col))
    stand("switchboard", turn=25, tilt=10, px=800)


def bell():
    v, gold = gloss("violet"), mat("#ffd23f", .17, .42, coat=1)
    lathe([(0, 0), (1.3, 0), (1.34, .08), (1.34, .2), (1.24, .3), (1.16, .34), (1.14, .42), (0, .42)], v, r=.07)
    lathe([(1.342, .1), (1.362, .13), (1.362, .17), (1.342, .2)], gloss("violet_light"), r=.012)
    dome = [(1.1, .42), (1.17, .45), (1.17, .52), (1.07, .57)]
    dome += [(1.06 * math.cos(math.radians(a)), .57 + 1.02 * math.sin(math.radians(a))) for a in range(6, 91, 6)]
    dome[-1] = (0, 1.59)
    lathe([(0, .42)] + dome, gold, r=.02)
    lathe([(0, 1.55), (.27, 1.55), (.27, 1.62), (.19, 1.66), (.11, 1.66), (0, 1.66)], steel(), r=.02)
    cyl(.09, .24, (0, 0, 1.74), steel(), .02)
    lathe([(0, 1.82), (.25, 1.82), (.3, 1.87), (.28, 1.98), (.18, 2.06), (0, 2.09)], v, r=.05)
    stand("bell", turn=20, tilt=16, px=680)


def roller():
    st, o = steel(rough=.22), gloss("orange")
    R, L = .6, 2.2
    pink, paint = mat("pink", .9), mat("violet", .2, coat=1)
    # The roll: a tufted skin, wet with paint along its lower front
    n, k = 360, 220
    rings, wet = [], []
    front = math.radians(-108)
    for j in range(k + 1):
        x = -L / 2 + L * j / k
        edge = min(1, (L / 2 - abs(x)) / .12)
        base = R - .09 * (1 - edge) ** 2
        half = math.radians(78 + 14 * math.sin(x * 5.3 + 1) + 9 * math.sin(x * 11.7))
        ring_, flags = [], []
        for i in range(n):
            t = 2 * PI * i / n
            off = abs((t - front + PI) % (2 * PI) - PI)
            w = off < half
            p = Vector((x, math.cos(t) * base, math.sin(t) * base))
            fuzz = noise.noise(p * 17) * .045 + noise.noise(p * 37) * .022
            r = base + (.012 if w else fuzz)
            ring_.append((x, r * math.cos(t), r * math.sin(t)))
            flags.append(w)
        rings.append(ring_)
        wet.append(flags)
    roll = loft(rings, pink)
    roll.data.materials.append(paint)
    for f in roll.data.polygons:
        if len(f.vertices) == 4:
            j, i = divmod(min(f.vertices), n)
            f.material_index = 1 if wet[j][i] else 0
    # Drips run straight down once the whole roller is tipped over
    tip = .6
    fall = Vector((math.sin(tip), 0, -math.cos(tip)))
    for x, drop in ((-.55, .26), (.05, .12), (.62, .36)):
        a = Vector((x, -.2, -R + .07))
        sweep([(a + fall * drop * i / 6, s) for i, s in enumerate((2.1, 1.35, 1, .85, .85, 1.1, 1.3))],
              [(.042 * math.cos(2 * PI * i / 24), .042 * math.sin(2 * PI * i / 24)) for i in range(24)], paint, up=(0, 1, 0))
        ball(.062, a + fall * drop, paint)
    side = (0, PI / 2, 0)
    for s in (-1, 1):
        lathe([(0, 0), (.4, 0), (.42, .05), (.36, .09), (0, .09)], gloss("violet"), (s * (L / 2 - .02), 0, 0),
              (0, s * PI / 2, 0), r=.02)
    cyl(.14, .1, (L / 2 + .11, 0, 0), st, .03, side)
    # Frame
    wire = soft([(L / 2 + .05, 0, 0), (L / 2 + .46, 0, 0), (L / 2 + .46, 0, -.82), (0, 0, -1.24), (0, 0, -1.9)], .2, 10)
    path = [Vector(wire[0])]
    for q in map(Vector, wire[1:]):
        if (q - path[-1]).length > 1e-4:
            path.append(q)
    sweep(path, [(.078 * math.cos(2 * PI * i / 32), .078 * math.sin(2 * PI * i / 32)) for i in range(32)], st, up=(0, 1, 0))
    # Handle
    lathe([(0, -1.72), (.17, -1.72), (.19, -1.8), (.19, -1.92), (.15, -1.98), (.17, -2.3), (.21, -2.8),
           (.235, -3.08), (.2, -3.22), (0, -3.24)], o, r=.06)
    for i in range(4):
        ring(.188 + i * .008, .022, (0, 0, -2.36 - i * .14), satin("violet"))
    ring(.09, .035, (0, 0, -3.3), o, FRONT)
    pose(everything(), (0, tip, 0))
    fly("roller", turn=18, tilt=10, px=820)


def armchair():
    pk, deep, y = satin("pink"), satin("pink"), gloss("sun")
    # Legs
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe([(0, 0), (.11, 0), (.19, .48), (0, .48)], y, (sx * .93, sy * .74, 0), (sy * .2, -sx * .2, 0), r=.055)
    # Base and seat pad
    box((2.5, 2.1, .66), (0, 0, .72), pk, .3)
    box((1.76, 1.72, .42), (0, -.24, 1.14), deep, .2)
    # The wrap-round back and arms: one fat horseshoe
    n, m = 120, 64
    a0, a1 = -52, 232
    rings = []
    for i in range(n + 1):
        u = i / n
        a = math.radians(a0 + (a1 - a0) * u)
        rise = max(0, math.sin(a)) ** 1.6
        h, T = .9 + .95 * rise, .56
        d = min(u, 1 - u) / .085
        s = max(.04, math.sqrt(max(0, 1 - (1 - min(1, d)) ** 2)))
        ring_ = []
        for j in range(m):
            t = 2 * PI * j / m
            cu = math.copysign(abs(math.cos(t)) ** .75, math.cos(t))
            cv = math.copysign(abs(math.sin(t)) ** .6, math.sin(t))
            q = cu * T / 2 * s
            z = .82 + h / 2 + cv * h / 2 * (.55 + .45 * s)
            ring_.append(((1.02 + q) * math.cos(a) * 1.08, (.88 + q) * math.sin(a), z))
        rings.append(ring_)
    loft(rings, pk)
    # Piping along the foot of the chair
    sweep([(x, yy, .62) for x, yy in rounded(2.51, 2.11, .3, 10)], rounded(.045, .045, .022, 3), satin("orange"), closed=True)
    # A plump cushion, leaning on the back
    N = 48
    w = .52
    v, f = [], []
    for face in (-1, 1):
        base = len(v)
        for j in range(N + 1):
            b = -1 + 2 * j / N
            for i in range(N + 1):
                a = -1 + 2 * i / N
                puff = .24 * (max(0, 1 - a ** 4) * max(0, 1 - b ** 4)) ** .5
                v.append((a * w * (1 - .09 * (1 - b * b)), face * puff, b * w * (1 - .09 * (1 - a * a))))
        for j in range(N):
            for i in range(N):
                q = base + j * (N + 1) + i
                f.append((q, q + 1, q + N + 2, q + N + 1))
    c = mesh(v, f, satin("orange"))
    c.location, c.rotation_euler = (-.1, .2, 1.86), (-.26, .13, .1)
    button = ball(.085, (-.1, -.05, 1.86), gloss("sun"), (1, .6, 1))
    stand("armchair", turn=24, tilt=15, px=780)


def sign():
    W, H = 3.0, 1.74
    v, o, st = gloss("violet"), gloss("orange"), steel()
    # The board, its hook at the origin
    top = -.6
    z = top - H / 2
    lean = math.radians(-6)
    g = [shape(rounded(W - .12, H - .12, .3), .2, (0, 0, z), v, .08),
         shape(rounded(W - .3, H - .3, .23), .02, (0, -.185, z), mat("paper", .35), .012,
               holes=[rounded(W - .44, H - .44, .17)[::-1]])]
    t = words("Open", .96, (0, -.21, z - .03), mat("white", .3, coat=.6), depth=.04, tight=1.0)
    t.data.bevel_depth, t.data.bevel_resolution = .012, 4
    g.append(t)
    for sx in (-1, 1):
        x = sx * .84
        # Eyelets through the top edge, and a knot of cord in each
        g.append(cyl(.11, .08, (x, -.19, top - .1), st, .025, FRONT))
        g.append(cyl(.05, .02, (x, -.235, top - .1), mat("violet_ink", .6), .005, FRONT))
        g.append(tube([(x, -.25, top - .1), (sx * .06, -.19, -.02)], .065, o))
        g.append(ball(.1, (x, -.255, top - .1), o))
    pose(g, (0, lean, 0))
    # Suction cup and peg
    lathe([(0, 0), (.4, 0), (.4, .045), (.32, .09), (.2, .15), (.13, .17), (0, .17)], gloss("pink"), (0, .1, .02), FRONT, r=.04)
    cyl(.085, .26, (0, -.12, .02), st, .025, FRONT)
    ball(.13, (0, -.25, .02), o, (1, .7, 1))
    fly("sign", turn=14, tilt=6, px=900)


if __name__ == "__main__":
    reset()
    globals()[sys.argv[1]]()
