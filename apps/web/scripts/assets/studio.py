"""The photo studio for the home page's objects: one light, one lens, one set of
materials, so everything looks shot on the same day. Run with Blender's Python
module (`pip install bpy pillow`). See README.md."""

import math
import os
import sys

import bpy
from mathutils import Vector
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("ASSETS_OUT", os.path.join(HERE, "../../public/landing/props"))
FONT = os.environ.get("ASSETS_FONT", "")

# Flik's palette, from globals.css.
C = {
    "violet": "#6d28d9", "violet_light": "#9d7cf6", "violet_pale": "#d8cbff",
    "violet_deep": "#4a1c91", "violet_ink": "#2e1462",
    "peach": "#ffd2b0", "pink": "#f9bcd9", "blue": "#bdd0ff", "sand": "#e9d2b4",
    "orange": "#ff6a2b", "sun": "#ffc93c", "leaf": "#1f8a5b", "royal": "#2f5bea",
    "ink": "#191918", "paper": "#faf8f3", "white": "#ffffff", "grey": "#c9c7c0",
}


def rgb(name):
    """A palette name or hex as linear RGBA."""
    h = C.get(name, name).lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(color, rough=0.45, metal=0.0, coat=0.0, glass=0.0, glow=0.0, bump=0.0):
    """rough .45 is satin plastic, .8 paper, .25 + coat 1 enamel, metal 1 metal."""
    m = bpy.data.materials.new(str(color))
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    b.inputs["Transmission Weight"].default_value = glass
    if glow:
        b.inputs["Emission Color"].default_value = rgb(color)
        b.inputs["Emission Strength"].default_value = glow
    if bump:
        t = m.node_tree
        n = t.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = 260
        u = t.nodes.new("ShaderNodeBump")
        u.inputs["Strength"].default_value = bump
        t.links.new(n.outputs[0], u.inputs["Height"])
        t.links.new(u.outputs[0], b.inputs["Normal"])
    return m


def picture(path, rough=0.6, coat=0.0):
    """A material printed with an image (UV mapped)."""
    m = mat("white", rough, coat=coat)
    t = m.node_tree
    n = t.nodes.new("ShaderNodeTexImage")
    n.image = bpy.data.images.load(path)
    n.extension = "EXTEND"
    t.links.new(n.outputs["Color"], t.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def finish(o, m=None, bevel=0.0, smooth=True, segments=4):
    if m:
        o.data.materials.clear()
        o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, segments, "ANGLE"
    if smooth and hasattr(o.data, "polygons"):
        for p in o.data.polygons:
            p.use_smooth = True
        w = o.modifiers.new("normals", "WEIGHTED_NORMAL")
        w.keep_sharp = True
    return o


def box(size, at=(0, 0, 0), m=None, bevel=0.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False)
    return finish(o, m, bevel)


def cyl(r, h, at=(0, 0, 0), m=None, bevel=0.02, rot=(0, 0, 0), verts=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=at, rotation=rot, vertices=verts)
    return finish(bpy.context.object, m, bevel)


def ball(r, at=(0, 0, 0), m=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=96, ring_count=48)
    o = bpy.context.object
    o.scale = scale
    return finish(o, m)


def ring(r, tube, at=(0, 0, 0), m=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=tube, location=at, rotation=rot,
                                     major_segments=128, minor_segments=32)
    return finish(bpy.context.object, m)


def shape(points, depth, at=(0, 0, 0), m=None, bevel=0.02, rot=(math.pi / 2, 0, 0), holes=()):
    """A flat outline (x, y pairs) given a thickness. Stands facing the camera."""
    c = bpy.data.curves.new("shape", "CURVE")
    c.dimensions, c.fill_mode = "2D", "BOTH"
    c.extrude, c.bevel_depth, c.bevel_resolution = depth / 2, bevel, 4
    for ps in (points, *holes):
        s = c.splines.new("POLY")
        s.points.add(len(ps) - 1)
        for p, (x, y) in zip(s.points, ps):
            p.co = (x, y, 0, 1)
        s.use_cyclic_u = True
    o = bpy.data.objects.new("shape", c)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = at, rot
    if m:
        c.materials.append(m)
    return o


def rounded(w, h, r, n=12):
    """Points for a rounded rectangle around the origin."""
    pts = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (r - w / 2, h / 2 - r, 90),
                      (r - w / 2, r - h / 2, 180), (w / 2 - r, r - h / 2, 270)):
        for i in range(n + 1):
            t = math.radians(a + 90 * i / n)
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return pts


def tube(points, r, m=None, cyclic=False):
    """A smooth cord, cable or wire through the points."""
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.resolution_u = "3D", r, 10, 24
    c.use_fill_caps = True
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for p, co in zip(s.bezier_points, points):
        p.co = co
        p.handle_left_type = p.handle_right_type = "AUTO"
    s.use_cyclic_u = cyclic
    o = bpy.data.objects.new("tube", c)
    bpy.context.collection.objects.link(o)
    if m:
        c.materials.append(m)
    return o


def words(text, size, at, m, rot=(math.pi / 2, 0, 0), depth=0.004, align="CENTER", tight=0.95):
    c = bpy.data.curves.new("words", "FONT")
    c.body, c.size, c.extrude, c.align_x, c.align_y = text, size, depth, align, "CENTER"
    c.space_character, c.space_line = tight, 0.85
    c.font = bpy.data.fonts.load(FONT)
    o = bpy.data.objects.new("words", c)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = at, rot
    c.materials.append(m)
    return o


def card(w, h, m, at=(0, 0, 0), rot=(math.pi / 2, 0, 0)):
    """A flat sheet with UVs, for labels and prints made as pictures."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=at, rotation=rot)
    o = bpy.context.object
    o.scale = (w, h, 1)
    o.data.materials.append(m)
    return o


def join(objects, name="group"):
    """Parents objects to an empty, so they can be turned together."""
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    for o in objects:
        o.parent = e
    return e


def _lamp(at, size, power, color="#ffffff"):
    d = bpy.data.lights.new("lamp", "AREA")
    d.shape, d.size, d.energy, d.color = "DISK", size, power, rgb(color)[:3]
    o = bpy.data.objects.new("lamp", d)
    o.location = at
    o.rotation_euler = (Vector((0, 0, 0.8)) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)


def shoot(name, turn=24, tilt=12, size=900, samples=40, pad=0.04, lens=85, ortho=False, quality=86,
          crop=True, draft=False, target=None):
    """Lights, frames and renders everything in the scene to `<name>.webp` with a
    clear background. `turn` and `tilt` move the camera round and up, in degrees.
    Prints the picture's final size and, with `ortho`, how many units wide it is."""
    s = bpy.context.scene
    bpy.context.view_layer.update()
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    dg = bpy.context.evaluated_depsgraph_get()
    for o in s.objects:
        if o.type in {"MESH", "CURVE", "FONT"} and not o.hide_render:
            e = o.evaluated_get(dg)
            for c in e.bound_box:
                w = e.matrix_world @ Vector(c)
                lo = Vector(map(min, lo, w))
                hi = Vector(map(max, hi, w))
    mid, span = (lo + hi) / 2, (hi - lo).length
    k = span / 3
    _lamp((-3.2 * k + mid.x, -4 * k + mid.y, 5.2 * k + mid.z), 3.4 * k, 420 * k * k)
    _lamp((4.6 * k + mid.x, -2.6 * k + mid.y, 1.6 * k + mid.z), 3 * k, 90 * k * k, "#e4dcff")
    _lamp((1.5 * k + mid.x, 4.5 * k + mid.y, 3.8 * k + mid.z), 2 * k, 330 * k * k, "#fff0e2")
    world = bpy.data.worlds.new("w")
    s.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.86, 0.85, 0.92, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.42
    a, b = math.radians(turn), math.radians(tilt)
    way = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    s.camera = cam
    far = span * lens / 36 * 1.12
    aim = Vector(target) if target else mid
    cam.location = aim + way * far
    cam.rotation_euler = (-way).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    if ortho:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = span * 1.15
    r = s.render
    r.engine = "CYCLES"
    s.cycles.samples = 12 if draft else samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.04
    s.cycles.adaptive_min_samples = 8
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 5
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.cycles.tile_size = 2048
    r.threads_mode, r.threads = "FIXED", int(os.environ.get("ASSETS_THREADS", "2"))
    px = int(size * (0.45 if draft else 1) * 1.15)
    r.resolution_x = r.resolution_y = px
    r.film_transparent = True
    s.view_settings.view_transform = "Khronos PBR Neutral"
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
    os.makedirs(OUT, exist_ok=True)
    raw = os.path.join(OUT, f"{name}.png")
    r.filepath = raw
    bpy.ops.render.render(write_still=True)
    im = Image.open(raw).convert("RGBA")
    if crop:
        l, t, rr, bb = im.getchannel("A").point(lambda v: 255 if v > 5 else 0).getbbox()
        p = int(max(rr - l, bb - t) * pad)
        im = im.crop((max(0, l - p), max(0, t - p), min(px, rr + p), min(px, bb + p)))
    most = size * (0.45 if draft else 1)
    f = min(1, most / max(im.size))
    im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
    file = os.path.join(OUT, f"{name}.webp")
    im.save(file, quality=quality, method=6)
    os.remove(raw)
    wide = f", {im.width / f / px * cam.data.ortho_scale:.3f} units wide" if ortho else ""
    print(f"{name}: {im.width}x{im.height}, {os.path.getsize(file) // 1024} KB{wide}", file=sys.stderr)
