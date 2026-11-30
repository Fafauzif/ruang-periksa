"""Build the Ruang Periksa teaching meshes in Blender 4.3.

Run: blender -b --factory-startup -t 4 --python tools/build-anatomy.py --
     --source-dir /tmp/ruang-anatomy --gltfpack gltfpack
See public/models/README.md for the pinned HRA inputs and attribution.
"""
import argparse
from collections import defaultdict
from math import cos, exp, pi, sin, tau
from pathlib import Path
import subprocess
import sys
import tempfile

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


REPO = Path(__file__).resolve().parents[1]
OUTPUT = REPO / 'public' / 'models'


def blender_coordinates(point):
    x, y, z = point
    return Vector((x, -z, y))


def atlas_coordinates(point):
    return np.array((point.x, point.z, -point.y))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def active(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def group(name, parent=None, point=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = blender_coordinates(point)
    return obj


def mark(name, parent, point):
    obj = group(f'mark-{name}', parent, point)
    obj['landmarkId'] = name
    return obj


def color(hex_color):
    encoded = [int(hex_color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(s / 12.92 if s < .04045 else ((s + .055) / 1.055) ** 2.4 for s in encoded)


def image(name, array, linear):
    height, width = array.shape[:2]
    bitmap = bpy.data.images.new(name + '.png', width=width, height=height, alpha=False)
    bitmap.colorspace_settings.name = 'Non-Color' if linear else 'sRGB'
    rgba = np.ones((height, width, 4), dtype=np.float32)
    rgba[..., :3] = array
    bitmap.pixels.foreach_set(rgba.ravel())
    bitmap.file_format = 'PNG'
    bitmap.pack()
    return bitmap


def texture_field():
    edge = np.linspace(0, 1, 1024, endpoint=False, dtype=np.float32)
    x, y = np.meshgrid(edge, edge)
    base = (sin_wave(x, y, 3, 2, .90) + sin_wave(x, y, -5, 4, .37)) * .27
    fibers = np.sin(tau * (31*x + 2 * np.sin(tau * y*5))) * .17
    fibers += sin_wave(x, y, 81, -32, .61) * .07 + sin_wave(x, y, 144, 129, .05) * .04
    return base + fibers


def sin_wave(x, y, u, v, phase):
    return np.sin(tau * (u*x + v*y + phase))


def texture_node(nodes, bitmap):
    image_node = nodes.new('ShaderNodeTexImage')
    image_node.image = bitmap
    return image_node


def material(name, tone, *, roughness=.73, alpha=1, textured=False, relief=.35):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color(tone), alpha)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    pbr = nodes.get('Principled BSDF')
    pbr.inputs['Base Color'].default_value = mat.diffuse_color
    pbr.inputs['Roughness'].default_value = roughness
    pbr.inputs['Alpha'].default_value = alpha
    pbr.inputs['Specular IOR Level'].default_value = .29
    if alpha < 1:
        mat.surface_render_method = 'DITHERED'
        mat.use_backface_culling = False
    if textured:
        relief_field = texture_field()
        base_color = np.array([int(tone[i:i+2], 16)/255 for i in (0,2,4)])
        motif = (1 + relief_field[..., None] * .050) * base_color
        albedo = texture_node(nodes, image(f'{name} albedo', np.clip(motif, 0, 1), False))
        links.new(albedo.outputs['Color'], pbr.inputs['Base Color'])
        dy, dx = np.gradient(relief_field)
        tangent = np.stack((-dx * relief, -dy * relief, np.ones_like(dx)), axis=-1)
        tangent /= np.linalg.norm(tangent, axis=-1, keepdims=True)
        normal = texture_node(nodes, image(f'{name} normals', tangent*.5+.5, True))
        normal_map = nodes.new('ShaderNodeNormalMap')
        links.new(normal.outputs['Color'], normal_map.inputs['Color'])
        links.new(normal_map.outputs['Normal'], pbr.inputs['Normal'])
        r = np.clip(roughness + relief_field * .13, .15, 1)
        rough = texture_node(nodes, image(f'{name} roughness', r[..., None], True))
        links.new(rough.outputs['Color'], pbr.inputs['Roughness'])
        shading = np.clip(.95 + relief_field * .06, .75, 1)
        ao_texture = texture_node(nodes, image(f'{name} AO', shading[..., None], True))
        settings = bpy.data.node_groups.get('glTF Material Output')
        if settings is None:
            settings = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
            settings.interface.new_socket(name='Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
        setting_node = nodes.new('ShaderNodeGroup')
        setting_node.node_tree = settings
        links.new(ao_texture.outputs['Color'], setting_node.inputs['Occlusion'])
    return mat


def uv_project(obj):
    active(obj)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.38, island_margin=.013)
    bpy.ops.object.mode_set(mode='OBJECT')


def smooth_mesh(obj):
    repair = bmesh.new()
    repair.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(repair, faces=repair.faces)
    repair.to_mesh(obj.data)
    repair.free()
    for face in obj.data.polygons:
        face.use_smooth = True
    obj.data.update()


def mesh(name, points, faces, mat=None, parent=None, *, uv=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata([blender_coordinates(v) for v in points], [], faces)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    if mat:
        data.materials.append(mat)
    smooth_mesh(obj)
    if uv:
        uv_project(obj)
    return obj


def bounds(obj):
    p = np.array([atlas_coordinates(v.co) for v in obj.data.vertices])
    return p.min(axis=0), p.max(axis=0)


def midpoint(obj):
    lo, hi = bounds(obj)
    return (lo+hi)*.5


def catmull(points, samples=12):
    values = [np.array(p, dtype=float) for p in points]
    for i, (b, c) in enumerate(zip(values, values[1:])):
        a = values[max(0, i-1)]
        d = values[min(len(values)-1, i+2)]
        for j in range(samples):
            t = j/samples
            yield .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
    yield values[-1]


def ring_faces(rows, sides, *, loop=False, cap=True):
    faces = []
    for ri in range(rows if loop else rows-1):
        a, b = ri*sides, ((ri+1) % rows)*sides
        for j in range(sides):
            k = (j+1) % sides
            faces.append((a+j, a+k, b+k, b+j))
    if cap and not loop:
        faces.extend([tuple(reversed(range(sides))), tuple(range((rows-1)*sides, rows*sides))])
    return faces


def sweep(name, controls, mat=None, parent=None, *, sides=18, samples=12,
          loop=False, uv=False, ridges=0):
    """Loft a section-varying, tapered anatomical contour with a transported frame."""
    source = list(controls)
    if loop:
        source.append(source[0])
    values = list(catmull(source, samples))
    if loop:
        values.pop()
    points = []
    before = None
    for i, (x, y, z, r1, r2) in enumerate(values):
        if loop:
            tangent = values[(i+1) % len(values)][:3]-values[(i-1) % len(values)][:3]
        else:
            tangent = values[min(i+1, len(values)-1)][:3]-values[max(0, i-1)][:3]
        tangent /= np.linalg.norm(tangent) or 1
        normal = before if before is not None else np.array((0., 0., 1.))
        if abs(np.dot(normal, tangent)) > .99:
            normal = np.array((1., 0., 0.))
        normal = normal - tangent*np.dot(normal, tangent)
        normal /= np.linalg.norm(normal) or 1
        before = normal
        binormal = np.cross(tangent, normal)
        for j in range(sides):
            theta = j*tau/sides
            detail = 1 + ridges*cos(6*theta + i*.06)
            position = [x, y, z] + (normal*cos(theta)*max(.001,r1) + binormal*sin(theta)*max(.001,r2))*detail
            points.append(position)
    return mesh(name,points,ring_faces(len(values),sides,loop=loop),mat,parent,uv=uv)


def sculpt_profile(name, sections, mat=None, parent=None, *, sides=96, samples=8, bump=None, uv=False):
    points = []
    rows = list(catmull(sections,samples))
    for y, rx, rz, shift in rows:
        for i in range(sides):
            a = i*tau/sides
            x, z = cos(a)*max(.001,rx), shift+sin(a)*max(.001,rz)
            if bump:
                x, y2, z = bump(x,y,z,a)
            else:
                y2=y
            points.append((x,y2,z))
    return mesh(name,points,ring_faces(len(rows),sides),mat,parent,uv=uv)


def limit_triangles(obj, limit):
    obj.data.calc_loop_triangles()
    count=len(obj.data.loop_triangles)
    if count <= limit:
        return
    active(obj)
    reduce=obj.modifiers.new('Atlas polygon budget', 'DECIMATE')
    reduce.ratio=limit/count
    reduce.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=reduce.name)


def combine(objects, name, mat, parent, *, voxel=None, smoothing=3, uv=True, budget=None):
    poses, faces = [], []
    for obj in objects:
        start=len(poses)
        matrix = obj.matrix_local.copy()
        poses.extend(atlas_coordinates(matrix @ v.co) for v in obj.data.vertices)
        faces.extend(tuple(start+i for i in poly.vertices) for poly in obj.data.polygons)
        bpy.data.objects.remove(obj, do_unlink=True)
    combined=mesh(name,poses,faces,mat,parent)
    if voxel:
        active(combined)
        combined.data.remesh_voxel_size=voxel
        bpy.ops.object.voxel_remesh()
        relax = combined.modifiers.new('Relax sculpt', 'SMOOTH')
        relax.factor=.55
        relax.iterations=smoothing
        bpy.ops.object.modifier_apply(modifier=relax.name)
    if budget:
        limit_triangles(combined,budget)
    smooth_mesh(combined)
    if uv:
        uv_project(combined)
    return combined


def import_reference(source, asset, transform):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(source / f'VH_F_{asset}.glb'))
    imported=[o for o in bpy.data.objects if o not in before]
    result={}
    for obj in imported:
        if obj.type != 'MESH':
            continue
        points=[transform(atlas_coordinates(obj.matrix_world @ v.co)) for v in obj.data.vertices]
        faces=[tuple(poly.vertices) for poly in obj.data.polygons]
        result[obj.name]=mesh(obj.name.removeprefix('VH_F_'), points, faces)
    for obj in imported:
        bpy.data.objects.remove(obj,do_unlink=True)
    return result


def finish(obj, mat, parent, name=None, *, uv=True):
    obj.parent=parent
    if name:
        obj.name=name
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if uv:
        uv_project(obj)
    return obj


def plane(name, root, points, tone):
    return sweep(name, [(*point,.011,.011) for point in points], material(name,tone),root,sides=10,samples=9,loop=True)


def build_pelvis(source):
    bone = material('Pelvic cortical bone', 'D4BA94', textured=True, relief=.8)
    cartilage = material('Symphyseal fibrocartilage', 'AFBCAB', roughness=.65)
    root=group('maternal-pelvis')
    center=np.array((-.0086,.057,-.093))
    scan=import_reference(source,'Pelvis',lambda p:(p-center)*9.4)
    for side, raw in (('left','L'),('right','R')):
        pieces=[scan.pop(f'VH_F_{piece}_compact_bone_{raw}') for piece in ('ilium','pubis','ischium')]
        combine(pieces,f'os-coxae-{side}',bone,root,voxel=.011,smoothing=3,budget=52_000)
    finish(scan.pop('VH_F_sacrum'),bone,root,'sacrum')
    finish(scan.pop('VH_F_coccyx'),bone,root,'coccyx')
    for obj in scan.values():
        bpy.data.objects.remove(obj,do_unlink=True)
    sweep('pubic-symphysis', [
        (-.008,-.732,.463,.035,.027),(-.005,-.696,.508,.061,.027),
        (-.004,-.621,.593,.086,.025),(-.006,-.566,.665,.078,.027),
        (-.008,-.512,.709,.036,.026)
    ],cartilage,root,sides=40,uv=True)
    landmarks={
        'pubic-symphysis':(0,-.576,.737), 'sacral-promontory':(0,.495,.108),
        'sacrum':(0,.48,-.74), 'coccyx':(0,-.23,-.66),
        'ischial-spine-left':(.549,-.337,-.20),'ischial-spine-right':(-.558,-.342,-.24),
        'asis-left':(1.205,.345,.869),'asis-right':(-1.269,.332,.824),
        'maternal-left':(1.37,.24,0),'maternal-right':(-1.37,.24,0),
    }
    for name, point in landmarks.items():
        mark(name,root,point)
    plane('plane-inlet',root,[(0,-.49,.732),(.48,-.26,.62),(.75,.01,.30),(.55,.30,.18),(0,.49,.112),(-.53,.30,.17),(-.74,.01,.29),(-.47,-.25,.61)],'5B9388')
    plane('plane-midpelvis',root,[(0,-.61,.52),(.49,-.51,.34),(.55,-.33,-.20),(0,-.21,-.49),(-.56,-.34,-.24),(-.51,-.51,.34)],'BB835C')
    plane('plane-outlet',root,[(0,-.743,.48),(.48,-.88,.14),(.54,-.78,-.28),(0,-.32,-.59),(-.55,-.82,-.28),(-.49,-.88,.13)],'A49358')
    for i, point in enumerate(((0,.35,.17),(0,.06,.05),(0,-.19,-.015),(0,-.39,.13),(0,-.62,.38),(0,-.81,.52),(0,-1.27,.67))):
        mark(f'canal-{i}',root,point)


def gauss(value, center, width):
    return exp(-((value-center)/width)**2)


def shape_face(x, y, z, theta):
    face=max(0,-sin(theta))**4
    cheek = .039*gauss(abs(x),.168,.087)*gauss(y,-.182,.085)
    brow = .031*gauss(abs(x),.131,.088)*gauss(y,-.354,.041)
    orbit = -.038*gauss(abs(x),.143,.079)*gauss(y,-.285,.036)
    bridge=.043*gauss(x,0,.051)*gauss(y,-.260,.074)
    nose=.112*gauss(x,0,.073)*gauss(y,-.181,.044)
    nostril_wings=.036*gauss(abs(x),.054,.028)*gauss(y,-.153,.026)
    chin=.04*gauss(x,0,.13)*gauss(y,.002,.04)
    lips=(.025*gauss(y,-.081,.022)+.018*gauss(y,-.058,.017))*gauss(x,0,.095)
    return x,y,z-face*(cheek+brow+orbit+bridge+nose+nostril_wings+chin+lips)


def head_marks(head_obj, head, line, font, apex):
    vertices=[v.co.copy() for v in head_obj.data.vertices]
    polys=[tuple(p.vertices) for p in head_obj.data.polygons]
    tree=BVHTree.FromPolygons(vertices,polys)
    def skull(x,z):
        hit=tree.ray_cast(blender_coordinates((x,-2,z)),blender_coordinates((0,1,0)))
        if hit[0] is None:
            raise ValueError(f'Suture control leaves cranium: {x} {z}')
        y=atlas_coordinates(hit[0])[1]
        return (x,y-.006,z)
    def trace(id, shape, radius, parent):
        centers=list(catmull(shape,14))
        points=[]
        for i,(x,z) in enumerate(centers):
            # The tiny alternating displacement is the visible cranial interdigitation.
            x += .004*sin(i*1.52)
            z += .003*cos(i*1.37)
            points.append((*skull(x,z),radius,radius*.6))
        return sweep(id,points,line,parent,sides=9,samples=1)
    fair=group('sagittal-suture',head)
    trace('sagittal-interdigitation',[(0,-.136),(0,-.065),(-.004,.032),(0,.126),(0,.209)],.008,fair)
    for id,shape in [('coronal-suture',[(0,-.201),(.081,-.169),(.166,-.172),(.24,-.21),(.322,-.186)]),
                     ('lambdoid-suture',[(0,.218),(.073,.231),(.141,.248),(.212,.26),(.277,.24)])]:
        seam=group(id,head)
        for side in (-1,1):
            trace(f'{id}-{side}',[(side*x,z) for x,z in shape], .007,seam)
        mark(id,head,skull(.134,shape[2][1]))
    mark('sagittal-suture',head,skull(0,.02))
    for name,outline in [('anterior-fontanelle',[(0,-.287),(.062,-.212),(0,-.137),(-.062,-.212)]),
                         ('posterior-fontanelle',[(0,.194),(.048,.259),(-.048,.259)])]:
        center=np.array(outline).mean(axis=0)
        points=[skull(*center)]
        for x,z in outline:
            points.append(skull(x,z))
        beveled=[(x,y+.013,z) for x,y,z in points[1:]]
        size=len(outline)
        faces=[(0,i,1+i%size) for i in range(1,size+1)]
        faces.extend((i,i+size,size+1+i%size,1+i%size) for i in range(1,size+1))
        faces.append(tuple(range(size+1,size*2+1)))
        mesh(name,points+beveled,faces,font,head)
        mark(name,head,points[0])
    mark('occiput',head,skull(0,.30))
    mark('vertex',head,skull(0,.03))
    trace('metopic-suture',[(0,-.287),(0,-.31),(0,-.329)],.005,head)
    # Facial creases follow the surface instead of sitting above it as solid ornaments.
    def face_point(x,y):
        hit=tree.ray_cast(blender_coordinates((x,y,-2)),blender_coordinates((0,0,1)))
        return (x,y,atlas_coordinates(hit[0])[2]-.001) if hit[0] is not None else (x,y,-.28)
    for side in (-1,1):
        for name, curve, radius in (
            ('eyelid',[(.071,-.27),(.104,-.282),(.15,-.286),(.185,-.28),(.208,-.268)],.0038),
            ('nostril',[(.036,-.151),(.052,-.157),(.07,-.15)],.0044)):
            anchors=[(*face_point(side*x,y),radius,radius*.85) for x,y in curve]
            sweep(f'{name}-{side}',anchors,apex,head,sides=12,samples=7)
    mouth_points=[(*face_point(x,y),.0045,.0038) for x,y in [(-.085,-.076),(-.05,-.064),(0,-.068),(.05,-.064),(.085,-.076)]]
    sweep('lip-crease',mouth_points,apex,head,sides=10,samples=10)


def ear(side, head, skin, crease):
    center=(side*.343,-.228,.068)
    points=[]
    profile=[(0,.015),(.27,.029),(.45,.043),(.63,.055),(.77,.041),(.88,.023),(.995,0),(1,-.017),(.82,-.028),(.35,-.025),(0,-.018)]
    for radius,depth in profile:
        for j in range(42):
            a=j*tau/42
            lobe = 1+.15*cos(a-.9)
            x=center[0]+side*depth
            y=center[1]+(.093*cos(a)*lobe-.009*sin(a))*max(.001,radius)
            z=center[2]+(.052*sin(a)-.014*cos(a))*max(.001,radius)
            points.append((x,y,z))
    mesh(f'ear-{side}',points,ring_faces(len(profile),42),skin,head,uv=True)
    sweep(f'auricle-{side}',[(side*.369,-.189,.055,.005,.005),(side*.378,-.214,.044,.007,.006),
                             (side*.385,-.248,.044,.006,.005),(side*.371,-.266,.06,.005,.004)],crease,head,sides=12)


def build_fetus(_source):
    root=group('fetus-term')
    head=group('fetal-head',root,(0,-.17,.02))
    body=group('fetal-body',root)
    skin=material('Warm umber tissue atlas','CB9278',textured=True,relief=.65)
    suture=material('Cranial suture','89635D',roughness=.82)
    fontanelle=material('Fontanelle membrane','E3BA77',roughness=.67)
    crease=material('Soft tissue creases','935E56',roughness=.83)
    scalp=[(-.704,.001,.001,.019),(-.684,.104,.124,.022),(-.653,.212,.211,.020),
           (-.618,.285,.281,.011),(-.574,.342,.325,.008),(-.488,.38,.354,.002),
           (-.393,.387,.348,.006),(-.306,.369,.32,.013),(-.219,.345,.291,.026),
           (-.126,.32,.260,.033),(-.067,.271,.221,.037),(-.016,.198,.19,.047),
           (.029,.139,.132,.067),(.075,.128,.123,.07),(.132,.121,.109,.066)]
    cranium=sculpt_profile('craniofacial-sculpt',scalp,skin,head,sides=112,samples=7,bump=shape_face,uv=True)
    head_marks(cranium,head,suture,fontanelle,crease)
    for side in (-1,1):
        ear(side,head,skin,crease)
    torso=sculpt_profile('trunk-sculpt', [(-.071,.11,.108,.08),(.011,.171,.16,.075),(.139,.289,.20,.018),
        (.292,.343,.229,-.051),(.438,.323,.257,-.117),(.596,.339,.273,-.203),
        (.75,.359,.257,-.26),(.909,.329,.227,-.291),(1.034,.191,.131,-.304),(1.082,.015,.019,-.309)], bump=lambda x,y,z,a:(x,y,z+.025*gauss(x,0,.099)*max(0,sin(a))**2*gauss(y,.51,.37)))
    arms=[]
    for side in (-1,1):
        arm=[(side*.219,.186,.001,.108,.092),(side*.327,.208,-.024,.124,.118),
             (side*.404,.337,-.164,.112,.102),(side*.383,.461,-.338,.085,.087),
             (side*.297,.383,-.458,.083,.080),(side*.206,.261,-.478,.061,.052),
             (side*.122,.212,-.494,.071,.052),(side*.086,.168,-.487,.054,.036)]
        arms.append(sweep(f'flexed-arm-{side}',arm,sides=38,samples=12))
        for j in range(4):
            x=side*(.08+j*.014)
            path=[(x,.179,-.51-j*.003,.023,.02),(x-side*.013,.147-j*.009,-.532,.021,.019),
                  (x-side*.022,.13-j*.009,-.514,.013,.016),(x-side*.02,.149-j*.008,-.493,.008,.01)]
            arms.append(sweep(f'finger-{side}-{j}',path,sides=18,samples=7))
        arms.append(sweep(f'thumb-{side}',[(side*.182,.21,-.495,.03,.026),(side*.161,.188,-.538,.025,.022),(side*.129,.193,-.546,.011,.012)],sides=22))
    combine([torso,*arms],'torso-with-arms',skin,body,voxel=.010,smoothing=4,budget=40_000)
    for pose in ('bent','extended'):
        legs=group('legs-'+pose,root)
        for side in (-1,1):
            controls=[(side*.168,.851,-.288,.136,.141),(side*.269,.792,-.409,.154,.141),
                      (side*.334,.648,-.509,.124,.107),(side*.332,.489,-.55,.099,.094)]
            if pose=='bent':
                controls.extend([(side*.289,.492,-.668,.091,.083),(side*.235,.592,-.748,.076,.073),
                                 (side*.197,.721,-.739,.057,.056),(side*.158,.762,-.683,.073,.046),
                                 (side*.12,.749,-.622,.055,.036),(side*.105,.719,-.594,.028,.021)])
            else:
                controls.extend([(side*.315,.335,-.559,.089,.078),(side*.282,.158,-.54,.073,.070),
                                 (side*.244,-.026,-.525,.054,.055),(side*.19,-.06,-.545,.072,.049),
                                 (side*.155,-.111,-.526,.050,.038),(side*.14,-.129,-.50,.026,.020)])
            sweep(f'{pose}-leg-{side}',controls,skin,legs,sides=38,samples=8,uv=True)


def trim_top(obj, height):
    edit=bmesh.new()
    edit.from_mesh(obj.data)
    result=bmesh.ops.bisect_plane(edit,geom=[*edit.verts,*edit.edges,*edit.faces],dist=.0001,
        plane_co=blender_coordinates((0,height,0)),plane_no=blender_coordinates((0,1,0)),clear_outer=True)
    boundary=[e for e in result['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and e.is_valid and e.is_boundary]
    if boundary:
        bmesh.ops.holes_fill(edit,edges=boundary,sides=0)
    edit.to_mesh(obj.data)
    edit.free()
    smooth_mesh(obj)
    return obj


def split_uterus(shell, organ, shade):
    # This is one continuous surface. Shared split normals keep named picking zones seamless.
    shell.data.calc_loop_triangles()
    normals=[v.normal.copy() for v in shell.data.vertices]
    points=[atlas_coordinates(v.co) for v in shell.data.vertices]
    low,high=bounds(shell)
    height=high[1]-low[1]
    ranges=[('cervix',.29),('isthmus',.39),('body',.81),('fundus',1.10)]
    regions=defaultdict(list)
    for triangle in shell.data.loop_triangles:
        indices=tuple(triangle.vertices)
        y=sum(points[i][1] for i in indices)/3
        ratio=(y-low[1])/height
        label=next(name for name, upper in ranges if ratio <= upper)
        regions[label].append(indices)
    for label, triangles in regions.items():
        all_indices=list(dict.fromkeys(i for triangle in triangles for i in triangle))
        index_by_vertex={n:i for i,n in enumerate(all_indices)}
        part=mesh(label,[points[i] for i in all_indices],
                  [tuple(index_by_vertex[i] for i in triangle) for triangle in triangles],shade,organ,uv=True)
        part.data.normals_split_custom_set_from_vertices([normals[i] for i in all_indices])
        part['structureId']=label
        point=np.array([points[i] for i in all_indices])
        center=(point.min(axis=0)+point.max(axis=0))/2
        center[2]=point[:,2].max()-.016
        mark(label,organ,center)


def half_wall(name, rows, mat, root, count=42):
    """Watertight section through paired curved tissue boundaries.

    Each row holds the outer and inner coronal half-widths and the corresponding
    sagittal depths. The shared plane edges join the two surfaces directly.
    """
    points=[]
    for y, zo, zi, rx, rz, ix, iz in rows:
        for j in range(count):
            angle=pi*(j/(count-1)-.5)
            points.append((.012-cos(angle)*rx,y,zo+sin(angle)*rz))
        for j in range(count-1,-1,-1):
            angle=pi*(j/(count-1)-.5)
            points.append((.012-cos(angle)*ix,y,zi+sin(angle)*iz))
    faces=ring_faces(len(rows),count*2)
    obj=mesh(name,points,faces,mat,root,uv=True)
    obj['structureId']=name
    for polygon in obj.data.polygons:
        # Keep the two exposed cut surfaces flat, while preserving the curved walls.
        vertices=[atlas_coordinates(obj.data.vertices[idx].co) for idx in polygon.vertices]
        if all(abs(v[0]-.012)<.0001 for v in vertices):
            polygon.use_smooth=False
    return obj


def uterus_section(root, profiles, matter, lining, canal_shade, os_light):
    cut=group('cutaway',root)
    outline=list(catmull(profiles,6))
    positions=[-1.19,-1.14,-1.01,-.88,-.70,-.54,-.40,-.27,-.12,.10,.34,.54,.70,.84,.95,1.03,1.085]
    coronal=[.008,.046,.041,.062,.074,.055,.043,.066,.12,.21,.29,.35,.40,.29,.141,.041,.006]
    sagittal=[.011,.044,.047,.059,.065,.048,.031,.039,.05,.068,.080,.104,.111,.079,.043,.017,.007]
    wall=[]
    layers=[]
    for y, rx, rz, center in outline:
        canal_x=min(rx*.75, np.interp(y,positions,coronal))
        canal_z=min(rz*.74, np.interp(y,positions,sagittal))
        layer=min(.035,rz*.11,rx*.11)
        center_in=center+.019*gauss(y,-.68,.41)-.018*gauss(y,.39,.54)
        wall.append((y,center,center_in,rx,rz,canal_x+layer,canal_z+layer))
        layers.append((y,center_in,center_in,canal_x+layer,canal_z+layer,canal_x,canal_z))
    half_wall('myometrium',wall,matter,cut)
    border=min(range(1,len(outline)-1), key=lambda i:abs(outline[i][0]+.40))
    half_wall('endometrium',layers[border:],lining,cut)
    half_wall('endocervical-canal',layers[:border+1],canal_shade,cut)
    mark('myometrium',cut,(.014,.51,-.004))
    mark('endometrium',cut,(.014,.46,-.09))
    mark('endocervical-canal',cut,(.014,-.68,-.184))
    for name,target in [('external-os',-1.14),('internal-os',-.40)]:
        y,_,z,_,_,_,rz=min(layers,key=lambda r:abs(r[0]-target))
        shape=[]
        for j in range(32):
            angle=tau*j/32
            shape.append((.017+.008*cos(angle),y+.014*sin(angle),z+(rz+.010)*cos(angle),.006,.006))
        os=sweep(name,shape,os_light,cut,sides=9,samples=2,loop=True)
        os['structureId']=name
        mark(name,cut,(.016,y,z))


def build_uterus(source):
    root=group('uterus-pelvis')
    organ=group('uterus-shell',root)
    center=np.array((-.0128,.029,-.0533))
    angle=pi*56/180
    ca,sa=cos(angle),sin(angle)
    def fit(p):
        x,y,z=p-center
        return np.array((x,ca*y+sa*z,-sa*y+ca*z))*35.5
    uterus=material('Uterine muscle atlas','BC7970',textured=True,relief=.75)
    surface=material('Sectioned myometrium','C18478',textured=True,relief=1.0)
    lining=material('Endometrial lining','AA5E5E',roughness=.82)
    void=material('Endocervical lining','914849',roughness=.93)
    os=material('Cervical os landmark','E7B57D',roughness=.74)
    tube=material('Tubal tissue','BD796D',textured=True,relief=.63)
    fringe=material('Fimbrial folds','AB625E')
    ovary=material('Ovarian cortex','D5AA7E',textured=True,relief=1.4)
    bridge=material('Fibrous ligaments','B29975',roughness=.86)
    sacral=material('Deep pelvic fascia','9C9B82',roughness=.84)
    broad=material('Peritoneal serosa','C38D76',alpha=.26,roughness=.47)
    pbr=broad.node_tree.nodes.get('Principled BSDF')
    pbr.inputs['Coat Weight'].default_value=.35
    pbr.inputs['Coat Roughness'].default_value=.36
    pbr.inputs['Transmission Weight'].default_value=.08
    artery=material('Pelvic arterial branches','A94642',roughness=.66)
    ureter_tone=material('Ureter atlas','668D82',roughness=.75)
    context=material('Urinary bladder context','A7AF94',alpha=.22,roughness=.78)
    back=material('Rectal wall context','968A83',alpha=.23,roughness=.87)
    douglas=material('Rectouterine peritoneal reflection','7A9291',alpha=.64,roughness=.74)
    # Measurements from serial HRA uterine sections define this closed teaching contour.
    # The vascular and adnexal meshes retain the original atlas coordinates around it.
    profiles=[(-1.19,.018,.025,-.045),(-1.17,.15,.14,-.078),(-1.12,.285,.245,-.101),
              (-1.00,.407,.352,-.127),(-.89,.447,.411,-.149),(-.76,.427,.402,-.170),
              (-.63,.368,.365,-.185),(-.50,.304,.326,-.186),(-.36,.286,.305,-.181),
              (-.21,.328,.305,-.174),(-.05,.448,.317,-.176),(.10,.566,.334,-.198),
              (.27,.666,.365,-.210),(.43,.767,.384,-.198),(.56,.884,.403,-.179),
              (.68,.899,.397,-.155),(.78,.784,.375,-.137),(.88,.596,.343,-.113),
              (.98,.430,.275,-.089),(1.046,.231,.170,-.071),(1.085,.014,.023,-.056)]
    def shape_uterus(x,y,z,angle):
        center_shift=.058*gauss(y,-.83,.43)-.023*gauss(y,.63,.39)
        cornua=.075*gauss(y,.63,.14)*gauss(abs(x),.82,.19)*(1-abs(sin(angle)))
        asymmetry=.014*sin(3*angle+.31)*gauss(y,.42,.67)
        return x+center_shift,y+cornua,z+asymmetry
    shell=sculpt_profile('continuous-uterine-surface',profiles,uterus,root,sides=128,samples=6,bump=shape_uterus)
    split_uterus(shell,organ,uterus)
    uterus_section(root,profiles,surface,lining,void,os)
    bpy.data.objects.remove(shell,do_unlink=True)
    parts=defaultdict(list)
    for side in ('L','R'):
        segments=import_reference(source,f'Fallopian_Tube_{side}',fit)
        for key,obj in segments.items():
            label='ampulla' if 'ampulla' in key else 'tubal-isthmus' if 'isthmus' in key else 'fimbriae'
            parts[label].append((obj,fringe if label=='fimbriae' else tube))
        sex=import_reference(source,f'Ovary_{side}',fit)
        for obj in sex.values():
            active(obj)
            refine=obj.modifiers.new('Ovarian cortex', 'SUBSURF')
            refine.levels=2
            bpy.ops.object.modifier_apply(modifier=refine.name)
            parts['ovaries'].append((obj,ovary))
    supports=import_reference(source,'Ligaments_Uterus_Ovaries',fit)
    categories={ 'round_ligament':'round','uterosacral_ligament':'uterosacral',
                'cardinal_ligament':'cardinal','ovarian_ligament':'ovarian-ligament',
                'broad_ligament':'broad','mesosalpinx':'broad','mesovarium':'broad' }
    for key,obj in supports.items():
        part=next((v for k,v in categories.items() if k in key),None)
        if part:
            mat=broad if part=='broad' else sacral if part in ('uterosacral','cardinal') else bridge
            parts[part].append((obj,mat))
        else:
            bpy.data.objects.remove(obj,do_unlink=True)
    for key,obj in import_reference(source,'Blood_Vasculature_Uterus',fit).items():
        if 'artery' in key:
            parts['uterine-artery'].append((obj,artery))
        else:
            bpy.data.objects.remove(obj,do_unlink=True)
    for side in ('L','R'):
        for key,obj in import_reference(source,f'Ureter_{side}',fit).items():
            if key.endswith('_ureter'):
                parts['ureter'].append((trim_top(obj,1.25),ureter_tone))
            else:
                bpy.data.objects.remove(obj,do_unlink=True)
    for obj in import_reference(source,'Urinary_Bladder',fit).values():
        parts['bladder'].append((obj,context))
    for label, records in parts.items():
        parent=group(label,root)
        parent['structureId']=label
        for obj, mat in records:
            if obj.data.vertices:
                finish(obj,mat,parent)
            else:
                bpy.data.objects.remove(obj,do_unlink=True)
        first=next((obj for obj in parent.children if obj.type == 'MESH'),None)
        if first:
            pin=midpoint(first)
            pin[2]=bounds(first)[1][2]-.015
            mark(label,parent,pin)
    ovaries=parts['ovaries']
    vessels=group('ovarian-artery',root)
    vessels['structureId']='ovarian-artery'
    for i,(gonad,_) in enumerate(ovaries):
        x,y,z=midpoint(gonad)
        sign=1 if x>0 else -1
        points=[(x+sign*.49,y+1.14,z-.72,.025,.031),(x+sign*.28,y+.78,z-.45,.029,.032),
                (x+sign*.13,y+.45,z-.31,.025,.031),(x+sign*.07,y+.22,z-.21,.025,.026),
                (x-sign*.07,y+.02,z-.02,.018,.017)]
        sweep(f'adnexal-artery-{i}',points,artery,vessels,sides=19,uv=True)
        if i==0:
            mark('ovarian-artery',vessels,points[2][:3])
    pocket=group('douglas',root)
    pocket['structureId']='douglas'
    # A double surface preserves the thin fold of the peritoneal recess.
    n=32
    points=[]
    for sign in (1,-1):
        for i in range(n):
            t=i/(n-1)
            a=-pi/2+pi*t
            for j in range(9):
                v=j/8
                x=.42*sin(a)*(.77+.23*v)
                y=-.60+.55*abs(sin(a))**1.9+.31*v+.014*sign
                z=-.73-.36*v+.18*cos(a)+.011*sign
                points.append((x,y,z))
    faces=[]
    layer=n*9
    for side in (0,1):
        offset=side*layer
        for i in range(n-1):
            for j in range(8):
                a=offset+i*9+j
                faces.append((a,a+1,a+10,a+9))
    rim=[9*i for i in range(n)]+[9*(n-1)+i for i in range(1,9)]+[9*i+8 for i in range(n-2,-1,-1)]+list(range(7,0,-1))
    faces.extend((a,b,b+layer,a+layer) for a,b in zip(rim,rim[1:]+rim[:1]))
    mesh('peritoneal-recess-reflection',points,faces,douglas,pocket,uv=True)
    mark('douglas',pocket,(0,-.43,-.77))
    rectum=group('rectum',root)
    rectum['structureId']='rectum'
    sweep('rectal-curvature',[(0,.55,-1.25,.24,.28),(.04,.18,-1.30,.26,.31),
        (-.025,-.38,-1.25,.23,.27),(-.014,-.87,-1.10,.16,.20),(0,-1.20,-.93,.14,.15)],back,rectum,
        sides=64,samples=13,ridges=.07,uv=True)
    mark('rectum',rectum,(0,-.20,-1.22))


def asset_arguments():
    parser=argparse.ArgumentParser()
    parser.add_argument('--source-dir',type=Path,required=True)
    parser.add_argument('--gltfpack',default='gltfpack')
    parser.add_argument('--asset',choices=('maternal-pelvis','fetus-term','uterus-pelvis','all'),default='all')
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    return parser.parse_args(args)


def main():
    config=asset_arguments()
    OUTPUT.mkdir(parents=True,exist_ok=True)
    assets={'maternal-pelvis':build_pelvis,'fetus-term':build_fetus,'uterus-pelvis':build_uterus}
    with tempfile.TemporaryDirectory(prefix='ruang-anatomy-export-') as scratch:
        for name, build in assets.items():
            if config.asset not in {'all',name}:
                continue
            clear_scene()
            print(f'Building {name}',flush=True)
            build(config.source_dir)
            raw=Path(scratch)/f'{name}.glb'
            bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_extras=True,
                export_apply=True,export_animations=False,export_copyright='See public/models/README.md',
                export_image_format='WEBP',export_image_quality=86)
            result=Path(scratch)/f'{name}-meshopt.glb'
            subprocess.run([config.gltfpack,'-i',str(raw),'-o',str(result),'-c','-kn','-ke','-km',
                            '-vp','16','-vn','12','-vt','14'],check=True)
            target=OUTPUT/f'{name}.glb'
            staged=target.with_suffix('.glb.tmp')
            staged.write_bytes(result.read_bytes())
            staged.replace(target)
            print(f'Wrote {target.name}: {target.stat().st_size:,} bytes',flush=True)


if __name__=='__main__':
    main()
