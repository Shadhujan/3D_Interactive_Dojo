"""Rebuild the editable direction-B service and its runtime model in Blender."""
from pathlib import Path
from math import sin, cos, tau, pi, acos
import bpy
from mathutils import Vector

DIR = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def xyz(p):
    return (p[0], -p[2], p[1])

def empty(name, point, parent=None):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = xyz(point)
    obj.empty_display_size = .014
    return obj

def material(name, rgb, rough, image=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bs = mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs['Base Color'].default_value = (*rgb, 1)
    bs.inputs['Roughness'].default_value = rough
    mat.diffuse_color = (*rgb, 1)
    if image:
        tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image = image
        mat.node_tree.links.new(tex.outputs['Color'], bs.inputs['Base Color'])
    return mat

def clay_texture():
    from math import exp
    from random import Random
    rng = Random(54)
    width, height = 768, 384
    image = bpy.data.images.new("Iron clay and dry brushed slip", width, height)
    pixels = []
    for j in range(height):
        v = j / (height - 1)
        for i in range(width):
            u = i / (width - 1)
            grain = rng.random()
            wave = .055*sin(tau*(3*u+v)) + .035*cos(tau*(11*u-1.8*v)) + (grain-.5)*.075
            f = 1 + wave + .14*sin(pi*v) - .16*v
            color = (.52*f, .234*f, .162*f)
            if grain < .014: color = tuple(c * .63 for c in color)
            q = (u-.075)/.31
            if 0 < q < 1:
                envelope = sin(pi*q)**.48
                middle = .38 + .26*q + .034*sin(pi*q) + .012*sin(tau*q)
                dist = abs(v-middle)
                bristle = .004*sin(tau*(89*u+3*v))+.003*cos(tau*(41*u-13*v))
                edge = .034*envelope + bristle + (grain-.5)*.01
                opacity = min(1, max(0, (edge-dist)/.009))
                opacity *= min(.85, envelope+.32)*(0.65+.35*grain)
                if grain < .055: opacity *= .24
                slip = (.81+.045*grain, .70+.055*grain, .53+.05*grain)
                color = tuple(a+(b-a)*opacity for a,b in zip(color, slip))
            pixels.extend((*color, 1))
    image.pixels.foreach_set(pixels)
    image.update()
    image.pack()
    return image

earth = material("Matte iron-red clay • brushed slip", (.28,.075,.04), .87, clay_texture())
rust = material("Matte iron-red clay", (.26,.079,.049), .86)
interior = material("Fired umber inner spout", (.095,.025,.016), .89)
glaze = material("Warm ivory cup glaze", (.73,.56,.38), .28)
foot = material("Untreated stoneware foot", (.44,.28,.17), .82)

def loft(name, rows, mats, parent, material_at=lambda i: 0, reverse=False):
    n = len(rows[0])
    verts = [xyz(p) for ring in rows for p in ring]
    faces = []
    for i in range(len(rows)-1):
        for j in range(n):
            face = (i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n)
            faces.append(tuple(reversed(face)) if reverse else face)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.parent = parent
    for mat in mats: mesh.materials.append(mat)
    uv = mesh.uv_layers.new(name="Ceramic UV")
    for poly in mesh.polygons:
        i, j = divmod(poly.index,n)
        poly.use_smooth = True
        poly.material_index = material_at(i)
        points = [(j/n,i/(len(rows)-1)),(j/n,(i+1)/(len(rows)-1)),((j+1)/n,(i+1)/(len(rows)-1)),((j+1)/n,i/(len(rows)-1))]
        if reverse: points.reverse()
        for k, point in zip(poly.loop_indices,points): uv.data[k].uv=point
    return obj

def revolve(name, profile, mats, parent, facet=0, material_at=lambda i:0, phase=0):
    rings = []
    for h,r,mix in profile:
        row = []
        for j in range(80):
            t = j*tau/80+phase
            k = (t+.17*sin(3*t)+.08*cos(5*t))*8/tau
            frac = (k+.5)%1-.5
            flat = cos(pi/8)/cos(frac*tau/8)
            shape = 1+facet*mix*(flat-1)+.013*sin(t*3+h*18)+.009*cos(t*5-h*17)
            row.append((r*shape*cos(t), h+min(r,.13)*.014*sin(t*3+h*15), r*shape*sin(t)))
        rings.append(row)
    return loft(name,rings,mats,parent,material_at)

def tubed(name, profile, mats, parent, material_at):
    rows=[]
    for x,y,z,rad,aspect,nx,nz in profile:
        horizontal = Vector((nx,0,nz)).normalized()
        along = Vector((nx,aspect,nz)).normalized()
        side = horizontal.cross(Vector((0,1,0))).normalized()
        normal = side.cross(along).normalized()
        row=[]
        for j in range(48):
            t=j*tau/48
            pt=Vector((x,y,z)) + (normal*cos(t)+side*sin(t))*rad*(1+.035*sin(3*t+y*9))
            row.append(tuple(pt))
        rows.append(row)
    return loft(name,rows,mats,parent,material_at, True)

root = empty("EmberSlipService", (0,0,0))
pivot = empty("PourPivot", (0,.135,0), root)
revolve("Hand-cut kyusu body", [
(-.135,.0003,0),(-.135,.071,0),(-.131,.081,.1),(-.123,.095,.5),(-.100,.124,1),(-.063,.143,1),
(-.020,.151,.9),(.025,.146,.65),(.061,.131,.23),(.079,.111,.08),(.084,.093,0),(.088,.088,0),
(.101,.088,0),(.105,.085,0),(.105,.074,0),(.082,.073,0),(.065,.0002,0)
],[earth,foot],pivot,1.3,lambda i: i<2)
revolve("Inset lid", [(h,r,0) for h,r in [(.101,.001),(.101,.076),(.108,.087),(.114,.086),(.120,.073),(.129,.055),(.133,.026),(.135,.001)]],[rust],pivot)
revolve("Stub thumb knob", [(h,r,0) for h,r in [(.131,.017),(.140,.018),(.145,.022),(.152,.025),(.163,.025),(.168,.021),(.169,.001)]],[rust],pivot)
X=.263; Y=.123
tubed("Hollow flared spout",
[(x,y,0,r,d,1,0) for x,y,r,d in [(.096,-.016,.036,.34),(.143,.003,.034,.56),(.168,.022,.029,.8),(.188,.046,.023,1.1),(.210,.076,.019,1.1),(.237,.106,.022,.85),(.256,.119,.023,.47),(X,Y,.021,.43),(X,Y,.016,.43),(.254,.118,.014,.47),(.235,.103,.013,.82),(.214,.081,.013,1)]],[rust,interior],pivot,lambda i:i>=8)
empty("SpoutTip",(X,Y,0),pivot)
tubed("Conical hollow side handle",
[(x,y,z,r,d,-.89,.46) for x,y,z,r,d in [(-.102,.005,.06,.038,.13),(-.135,.012,.078,.034,.13),(-.166,.014,.095,.030,.13),(-.203,.017,.114,.030,.13),(-.238,.021,.132,.034,.13),(-.269,.025,.148,.038,.13),(-.276,.026,.152,.038,.13),(-.277,.026,.153,.028,.13),(-.267,.024,.147,.026,.13),(-.223,.018,.124,.021,.13),(-.189,.016,.105,.001,.13)]],[rust,interior],pivot,lambda i:i>=7)

def cup(name,x,phase):
    obj=empty(name,(x,0,.2),root)
    profile=[(0,.0001,0),(0,.034,0),(.004,.040,0),(.010,.041,.8),(.019,.044,1),(.032,.050,1),(.055,.057,1),(.078,.063,.5),(.096,.064,.12),(.100,.062,0),(.100,.058,0),(.095,.057,0),(.075,.056,0),(.056,.051,0),(.040,.046,0),(.029,.041,0),(.025,.033,0),(.025,.0001,0)]
    revolve("Receiving ceramic" if x>0 else "Companion ceramic",profile,[rust,glaze,foot],obj,.73,lambda i:2 if i < 3 else 1 if i>=8 else 0,phase)
    return obj

receiving=cup("ReceivingCup",.30,0)
empty("CupFillTarget",(0,.090,0),receiving)
cup("CompanionCup",-.30,.26)
bpy.ops.wm.save_as_mainfile(filepath=str(DIR/"Ember-Slip.blend"), compress=True)
bpy.ops.export_scene.gltf(filepath=str(DIR.parent.parent/"public"/"models"/"ember-slip.glb"), export_format='GLB')