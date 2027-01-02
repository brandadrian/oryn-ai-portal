"""Builds the near figures of 2027 (FR-089): shape as .glb with a skeleton, pictures and colour maps.

The pictures are painted in the colours of PAINTED. The colour map says which part every place belongs to,
and the game gives each person own colours for these parts (src/world/people/near-batch.ts).

Base body, shape changes, skeleton and weights: MakeHuman / MPFB, CC0 (see docs/assets/sources/QUELLEN.md).
Clothes, hair and pictures are made by this script.

    pip install bpy==5.3.1 numpy pillow            (Python 3.13)
    git clone https://github.com/makehumancommunity/mpfb2
    python build_people.py mpfb2/src/mpfb/data public/assets/models/2027/people
"""

import gzip
import json
import math
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image

from people_kit import (BODY, EYES, HAIR, HIDDEN, KEPT_BONES, PAINTED, PARTS, SECOND, SHIRT, SHOES, SKIN, TIGHTS, TRIM,
                        TROUSERS, colour, noise, rotation_between)
from player_figures import (PLAYER_LOOKS, PLAYERS, fill_trunk, hang_forearms, paint_edelweiss,
                            paint_outfit, scale_body, shirt_collar, straight_trousers, thicken_limbs)

DATA, OUT = Path(sys.argv[1]), Path(sys.argv[2])
# Names after the two folders build only these figures
ONLY = sys.argv[3:]
TRIANGLES = 11500
PICTURE_PX = 1024
METRES_PER_UNIT = 0.1
ARM_FROM_VERTICAL = math.radians(4.5)
LEG_FROM_VERTICAL = math.radians(1)
PARENTS = {
    'pelvis': None, 'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02',
    'neck_01': 'spine_03', 'head': 'neck_01',
    **{f'{bone}_{s}': f'{parent}_{s}' if parent != 'spine_03' else parent
       for s in 'lr' for bone, parent in [('clavicle', 'spine_03'), ('upperarm', 'clavicle'),
                                          ('lowerarm', 'upperarm'), ('hand', 'lowerarm')]},
    **{f'{bone}_{s}': f'{parent}_{s}' if parent != 'pelvis' else parent
       for s in 'lr' for bone, parent in [('thigh', 'pelvis'), ('calf', 'thigh'), ('foot', 'calf')]},
}

# How far clothes stand out from the body, in metres, and over which distance they reach that at their edge
CLOTH_M = {SHIRT: 0.011, TROUSERS: 0.009, SHOES: 0.011}
EDGE_M = 0.02
# The neck is not wider than this from its middle. Beside it lies the shirt
NECK_M = 0.07
SMOOTHING = {SHIRT: 45, TROUSERS: 14, SHOES: 25}
# What is known of every place of the body besides its position: height above the hairline in metres, and
# how much it belongs to the head and to an arm
ABOVE_HAIRLINE, HEAD, ARM = range(3)

# Hairline around the head: angle from the face (0) to the back (180), height over the eyes in metres.
# It runs down to the sideburns, over the ear and down to the nape.
HAIRLINES = {
    'usual': [(0, 0.064), (24, 0.066), (40, 0.056), (54, 0.034), (64, 0.004), (72, -0.016), (80, -0.014),
              (90, 0.026), (106, 0.024), (118, -0.02), (136, -0.056), (180, -0.07)],
    'high': [(0, 0.078), (20, 0.084), (38, 0.082), (52, 0.05), (64, 0.01), (72, -0.012), (80, -0.012),
             (90, 0.012), (106, 0.01), (118, -0.018), (136, -0.05), (180, -0.064)],
    # Without sideburns, the curls of the game cover its edge
    'curly': [(0, 0.064), (24, 0.066), (40, 0.06), (54, 0.046), (64, 0.03), (72, 0.02), (80, 0.02),
              (90, 0.03), (106, 0.024), (118, -0.02), (136, -0.056), (180, -0.07)],
}

FIGURES = {
    # hair: 'short' cap, 'bob' down to the chin, 'long' down to the shoulders. face: shape changes of MakeHuman.
    # weight: 0 average to 1 heavy, below 0 slim
    'man': {'gender': 'male', 'age': 'young', 'hair': 'short', 'sleeves': 'long', 'hairline': 'usual',
            'volume': 0.013, 'face': {'mouth/mouth-angles-up': 0.45, 'eyebrows/eyebrows-trans-up': 0.5}},
    'man-slim': {'gender': 'male', 'age': 'young', 'hair': 'short', 'sleeves': 'long', 'hairline': 'usual',
                 'volume': 0.026, 'weight': -0.6,
                 'face': {'mouth/mouth-angles-up': 0.6, 'eyebrows/eyebrows-trans-up': 0.5, 'head/head-oval': 0.7,
                          'nose/nose-scale-horiz-decr': 0.5}},
    'man-older': {'gender': 'male', 'age': 'old', 'hair': 'short', 'sleeves': 'long', 'hairline': 'high',
                  'collar_drop': 0.014, 'weight': 0.45,
                  'volume': 0.008, 'face': {'mouth/mouth-angles-up': 0.7, 'eyebrows/eyebrows-trans-up': 0.6}},
    'woman': {'gender': 'female', 'age': 'young', 'hair': 'long', 'sleeves': 'short', 'hairline': 'usual',
              'volume': 0.013, 'face': {'mouth/mouth-angles-up': 0.7, 'eyebrows/eyebrows-trans-up': 0.5}},
    'woman-bob': {'gender': 'female', 'age': 'young', 'hair': 'bob', 'sleeves': 'long', 'hairline': 'usual',
                  'volume': 0.016, 'face': {'mouth/mouth-angles-up': 0.35, 'eyebrows/eyebrows-trans-up': 0.7}},
    'woman-skirt': {'gender': 'female', 'age': 'young', 'hair': 'bun', 'sleeves': 'long', 'hairline': 'usual',
                    'volume': 0.008, 'skirt': True, 'weight': 0.25,
                    'face': {'mouth/mouth-angles-up': 0.6, 'eyebrows/eyebrows-trans-up': 0.5, 'head/head-round': 0.6}},
    'woman-older': {'gender': 'female', 'age': 'old', 'hair': 'bob', 'sleeves': 'long', 'hairline': 'usual',
                    'collar_drop': 0.01, 'volume': 0.02, 'weight': 0.4,
                    'face': {'mouth/mouth-angles-up': 0.8, 'eyebrows/eyebrows-trans-up': 0.6}},
    **PLAYERS,
}

# Clothes that are only painted. A new piece of clothing is a new line here and an entry in models.json
PICTURES = {
    'man': {'plain': dict(brow=0.0185)},
    'man-slim': {'jacket': dict(open=0.03, beard=0.45, brow=0.02)},
    'man-older': {'jacket': dict(open=0.045, brow=0.021, brows='#8d877e')},
    'woman': {'stripes': dict(stripes=True, brow=0.0205)},
    'woman-bob': {'plain': dict(brow=0.018), 'jacket': dict(open=0.036, brow=0.0205)},
    'woman-skirt': {'plain': dict(brow=0.0195)},
    'woman-older': {'cardigan': dict(open=0.02, buttons=True, brow=0.021, brows='#8d877e')},
    **PLAYER_LOOKS,
}


def read_obj():
    positions, uvs, groups = [], [], {}
    group = None
    for line in (DATA / '3dobjs/base.obj').read_text().splitlines():
        kind, *rest = line.split() or ['']
        if kind == 'v':
            positions.append([float(v) for v in rest])
        elif kind == 'vt':
            uvs.append([float(v) for v in rest])
        elif kind == 'g':
            group = rest[0]
        elif kind == 'f':
            corners = [corner.split('/') for corner in rest]
            groups.setdefault(group, []).append(
                ([int(c[0]) - 1 for c in corners], [int(c[1]) - 1 for c in corners]))
    return np.array(positions), np.array(uvs), groups


def apply_target(positions, name, strength=1.0):
    path = DATA / 'targets' / f'{name}.target.gz'
    for line in gzip.open(path, 'rt'):
        if line.startswith('#') or not line.strip():
            continue
        index, *delta = line.split()
        positions[int(index)] += strength * np.array([float(v) for v in delta])


def morph(base, figure):
    gender, age, weight = figure['gender'], figure['age'], figure.get('weight', 0)
    positions = base.copy()
    apply_target(positions, f'macrodetails/caucasian-{gender}-{age}')
    shape = f'macrodetails/universal-{gender}-{age}-averagemuscle'
    apply_target(positions, f'{shape}-averageweight', 1 - abs(weight))
    if weight:
        apply_target(positions, f"{shape}-{'maxweight' if weight > 0 else 'minweight'}", abs(weight))
    for name, strength in figure['face'].items():
        apply_target(positions, name, strength)
    # MakeHuman: decimetres with y up and z to the front. Blender: metres with z up, front is -y
    return np.stack([positions[:, 0], -positions[:, 2], positions[:, 1]], axis=1) * METRES_PER_UNIT


def read_skeleton(positions, groups, names=None):
    bones = json.loads((DATA / 'rigs/standard/rig.game_engine.json').read_text())
    bones = bones.get('bones', bones)

    def joint(point):
        if point.get('strategy') == 'CUBE':
            used = sorted({v for face, _ in groups[point['cube_name']] for v in face})
            return positions[used].mean(axis=0)
        return np.array(point['default_position'])

    return {name: (joint(bones[name]['head']), joint(bones[name]['tail'])) for name in names or KEPT_BONES}


def kept_bone(name):
    """Fingers move with the hand and toes with the foot."""
    if name in KEPT_BONES:
        return name
    side = name[-1]
    if name.startswith(('index', 'middle', 'ring', 'pinky', 'thumb')):
        return f'hand_{side}'
    return f'foot_{side}' if name.startswith('ball') else 'pelvis'


def read_weights(count):
    data = json.loads((DATA / 'rigs/standard/weights.game_engine.json').read_text())
    weights = np.zeros((count, len(KEPT_BONES)))
    for bone, pairs in data['weights'].items():
        column = KEPT_BONES.index(kept_bone(bone))
        for vertex, weight in pairs:
            weights[vertex, column] += weight
    total = weights.sum(axis=1, keepdims=True)
    return weights / np.where(total == 0, 1, total)


FINGERS = ('index', 'middle', 'ring', 'pinky')
# Bend of the three joints of a finger, in degrees. Loose enough to hang, closed enough to hold a glass
FINGER_BEND = (34, 46, 28)
THUMB_TURN, THUMB_BEND = 38, (0, 12, 18)


def turn_about(axis, degrees):
    x, y, z = axis / np.linalg.norm(axis)
    skew = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    angle = math.radians(degrees)
    return np.eye(3) + math.sin(angle) * skew + (1 - math.cos(angle)) * skew @ skew


def curl_fingers(positions, groups):
    """Relaxed hands. The fingers have no bones in the game, so the bend is built in."""
    names = [f'{finger}_0{k}_{side}' for side in 'lr' for finger in (*FINGERS, 'thumb') for k in (1, 2, 3)]
    joints = read_skeleton(positions, groups, [*names, 'hand_l', 'hand_r'])
    data = json.loads((DATA / 'rigs/standard/weights.game_engine.json').read_text())['weights']
    share = {name: np.zeros(len(positions)) for name in names}
    for name in names:
        for vertex, weight in data[name]:
            share[name][vertex] = weight
    result = positions.copy()
    for side, sign in [('l', 1), ('r', -1)]:
        wrist = joints[f'hand_{side}'][0]
        along = joints[f'middle_01_{side}'][0] - wrist
        across = joints[f'index_01_{side}'][0] - joints[f'pinky_01_{side}'][0]
        palm = sign * np.cross(along, across)
        palm /= np.linalg.norm(palm)
        for finger in (*FINGERS, 'thumb'):
            for k in (3, 2, 1):  # the tip first, then all that hangs on the next joint
                moved = sum(share[f'{finger}_0{i}_{side}'] for i in range(k, 4))[:, None]
                start, end = joints[f'{finger}_0{k}_{side}']
                bends = THUMB_BEND if finger == 'thumb' else FINGER_BEND
                turn = turn_about(np.cross(end - start, palm), bends[k - 1])
                if finger == 'thumb' and k == 1:  # to the front of the palm, opposite the fingers
                    turn = turn_about(np.cross(end - start, palm), THUMB_TURN) @ turn
                result += np.clip(moved, 0, 1) * ((result - start) @ turn.T + start - result)
    return result


def lower_arms(positions, weights, skeleton, from_vertical=ARM_FROM_VERTICAL):
    """The base body stands with spread arms; the figures of the game let them hang."""
    result = positions.copy()
    for side, sign in [('l', 1), ('r', -1)]:
        shoulder = skeleton[f'upperarm_{side}'][0].copy()
        wrist = skeleton[f'hand_{side}'][0]
        hanging = np.array([sign * math.sin(from_vertical), 0, -math.cos(from_vertical)])
        turn = rotation_between(wrist - shoulder, hanging)
        arm = [KEPT_BONES.index(f'{bone}_{side}') for bone in ('upperarm', 'lowerarm', 'hand')]
        share = weights[:, arm].sum(axis=1, keepdims=True)
        result += share * ((positions - shoulder) @ turn.T + shoulder - positions)
        for bone in ('upperarm', 'lowerarm', 'hand'):
            name = f'{bone}_{side}'
            skeleton[name] = tuple(turn @ (point - shoulder) + shoulder for point in skeleton[name])
    return result


def close_legs(positions, weights, skeleton, from_vertical=LEG_FROM_VERTICAL):
    """The base body stands with its legs apart."""
    result = positions.copy()
    chain = ('thigh', 'calf', 'foot')
    for side, sign in [('l', 1), ('r', -1)]:
        hip, ankle = skeleton[f'thigh_{side}'][0].copy(), skeleton[f'foot_{side}'][0]
        across, down = ankle[0] - hip[0], hip[2] - ankle[2]
        angle = math.atan2(sign * across, down) - from_vertical
        sin, cos = math.sin(sign * angle), math.cos(angle)
        turn = np.array([[cos, 0, sin], [0, 1, 0], [-sin, 0, cos]])
        share = weights[:, [KEPT_BONES.index(f'{bone}_{side}') for bone in chain]].sum(axis=1, keepdims=True)
        result += share * ((positions - hip) @ turn.T + hip - positions)
        for bone in chain:
            skeleton[f'{bone}_{side}'] = tuple(turn @ (point - hip) + hip for point in skeleton[f'{bone}_{side}'])
    return result


def smooth_step(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def head_middle(eyes):
    """The upright axis of the head, as its place from front to back."""
    return eyes[0][1] + 0.075


def face_angle(x, y, eyes):
    """0 in the middle of the face, 90 at the ears, 180 at the back of the head."""
    return np.degrees(np.arctan2(np.abs(x), head_middle(eyes) - y))


def know_places(positions, weights, figure, eyes):
    """The three values of every vertex that decide with its position what covers it."""
    line = np.array(HAIRLINES[figure['hairline']])
    angles = np.arange(181)
    heights = np.interp(angles, line[:, 0], line[:, 1])
    # Round corners instead of a chain of straight pieces
    heights = np.convolve(np.pad(heights, 5, mode='reflect'), np.hanning(13)[1:-1] / np.hanning(13).sum(), 'valid')
    slope = np.gradient(heights) / math.radians(1) / 0.08
    angle = face_angle(positions[:, 0], positions[:, 1], eyes)
    above = positions[:, 2] - eyes[0][2] - np.interp(angle, angles, heights)
    # The fringe is combed to one side, so it is no ruled line
    front = smooth_step((70 - angle) / 30)
    above += front * (0.11 * positions[:, 0] + 0.002 * np.sin(positions[:, 0] * 210))
    # Where the line is steep the way to it is shorter than the height
    above = above / np.sqrt(1 + np.interp(angle, angles, slope) ** 2)
    arm = [i for i, bone in enumerate(KEPT_BONES) if bone.startswith(('upperarm', 'lowerarm', 'hand'))]
    return np.stack([above, weights[:, KEPT_BONES.index('head')], weights[:, arm].sum(axis=1)], axis=1)


class Cut:
    """Where the clothes of a figure begin and end."""

    def __init__(self, figure, skeleton, eyes):
        self.neck = skeleton['neck_01'][0]
        self.eye = eyes[0][2]
        self.has_skirt = figure.get('skirt', False)
        self.collar_drop = figure.get('collar_drop', 0)
        self.neck_width = figure.get('neck', NECK_M)
        self.waist = skeleton['spine_01'][0][2] + 0.03 + figure.get('waist', 0)
        self.loose_hem = 'height' not in figure  # the shirts of the players end at the belt
        self.shoes = skeleton['foot_l'][0][2] + figure.get('hem', 0.035)
        elbow, shoulder = skeleton['lowerarm_l'][0][2], skeleton['upperarm_l'][0][2]
        sleeve = shoulder + figure.get('cuff', 0.5) * (elbow - shoulder)
        self.cuff = skeleton['hand_l'][0][2] + 0.015 if figure['sleeves'] == 'long' else sleeve

    def collar(self, y):
        """The collar lies lower in front than at the nape."""
        return self.neck[2] + 0.014 - self.collar_drop + 0.36 * (y - self.neck[1])

    def zones(self, points, known):
        y, z = points[:, 1], points[:, 2]
        zone = np.full(len(points), SHIRT)
        below = TIGHTS if self.has_skirt else TROUSERS
        zone[z < self.waist - (0.02 if self.loose_hem else 0)] = below  # hidden below the hem
        zone[z < self.shoes] = SHOES
        zone[(z > self.collar(y)) & ((np.abs(points[:, 0]) < self.neck_width) | (z > self.neck[2] + 0.06))] = SKIN
        arm = known[:, ARM] > 0.5
        zone[arm] = np.where(z[arm] > self.cuff, SHIRT, SKIN)
        zone[(known[:, HEAD] > 0.5) & (zone == SKIN) & (known[:, ABOVE_HAIRLINE] > 0)] = HAIR
        return zone

    def thickness(self, points, known, volume):
        """How far clothes and hair stand out. Both begin flat at their edge."""
        y, z = points[:, 1], points[:, 2]
        zone = self.zones(points, known)
        result = np.zeros(len(points))
        for cloth, thick in CLOTH_M.items():
            result[zone == cloth] = thick
        shirt = zone == SHIRT
        arm = known[:, ARM] > 0.5
        edge = np.where(arm, z - self.cuff, self.collar(y) - z)
        result[shirt] *= 0.3 + 0.7 * smooth_step(edge[shirt] / EDGE_M)
        # Loose above the hem
        loose = shirt & ~arm & self.loose_hem
        result[loose] += 0.009 * (1 - smooth_step((z[loose] - self.waist) / 0.1))
        hair = zone == HAIR
        result[hair] = volume * smooth_step(known[hair, ABOVE_HAIRLINE] / 0.032)
        # Cut shorter towards the nape
        result[hair] *= 0.3 + 0.7 * smooth_step((z[hair] - self.eye + 0.06) / 0.09)
        return result


def vertex_normals(positions, faces):
    normals = np.zeros_like(positions)
    for face in faces:
        a, b, c = positions[face[0]], positions[face[1]], positions[face[2]]
        d = positions[face[-1]]
        normal = np.cross(c - a, d - b)
        for vertex in face:
            normals[vertex] += normal
    length = np.linalg.norm(normals, axis=1, keepdims=True)
    return normals / np.where(length == 0, 1, length)


def smooth_chest(positions, neighbours, skeleton, known):
    """Cloth spans over the chest and shows no detail of it."""
    high, low = skeleton['upperarm_l'][0][2], skeleton['spine_02'][0][2]
    chest = [v for v in neighbours if known[v, ARM] < 0.3 and low < positions[v][2] < high]
    for side in (1, -1):
        half = [v for v in chest if positions[v][0] * side > 0.04]
        tip = positions[min(half, key=lambda v: positions[v][1])].copy()
        near = [v for v in half if np.linalg.norm(positions[v] - tip) < 0.085]
        around = [list(neighbours[v]) for v in near]
        for _ in range(220):
            positions[near] = [positions[ring].mean(axis=0) for ring in around]


def dress(positions, faces, zones, skeleton, known, thickness):
    """Clothes are the body itself: smoothed, so that no detail shows through, and pushed outwards."""
    result = positions.copy()
    zone_of_vertex = {}
    neighbours = {}
    for face, zone in zip(faces, zones):
        for i, vertex in enumerate(face):
            zone_of_vertex.setdefault(vertex, set()).add(zone)
            neighbours.setdefault(vertex, set()).update({face[i - 1], face[(i + 1) % len(face)]})
    smooth_chest(result, neighbours, skeleton, known)
    for zone, rounds in SMOOTHING.items():
        inner = [v for v, used in zone_of_vertex.items() if used == {zone}]
        around = [list(neighbours[v]) for v in inner]
        for _ in range(rounds):
            moved = [result[near].mean(axis=0) for near in around]
            for vertex, place in zip(inner, moved):
                result[vertex] = 0.4 * result[vertex] + 0.6 * place
    return result + vertex_normals(result, faces) * thickness[:, None]


def surface_of(positions, faces):
    return BVHTree.FromPolygons([tuple(p) for p in positions], faces)


def closed_strip(outer, inner):
    """A strip with a thickness: two layers of points (rows, columns), joined along their edges."""
    rows, columns = outer.shape[:2]
    points = np.concatenate([outer.reshape(-1, 3), inner.reshape(-1, 3)])
    u, v = np.meshgrid(np.linspace(0, 1, columns), np.linspace(1, 0, rows))
    uvs = np.tile(np.stack([u.ravel(), v.ravel()], axis=1), (2, 1))
    back = rows * columns
    faces, hidden = [], []
    for row in range(rows - 1):
        for column in range(columns - 1):
            i = row * columns + column
            faces.append([i, i + columns, i + columns + 1, i + 1])
            hidden.append([back + i, back + i + 1, back + i + columns + 1, back + i + columns])
    for row in range(rows - 1):
        for i, flip in [(row * columns, False), (row * columns + columns - 1, True)]:
            side = [i, back + i, back + i + columns, i + columns]
            hidden.append(side[::-1] if flip else side)
    for column in range(columns - 1):
        i = (rows - 1) * columns + column
        hidden.append([i, back + i, back + i + 1, i + 1])
    return points, faces, faces, uvs, hidden


def hair_fall(surface, eyes, length, volume):
    """Hair below the cap. It lies on the head, hangs down from its widest place and ends in a round edge."""
    middle, eye = head_middle(eyes), eyes[0][2]
    top, bottom = eye + 0.075, eye - (0.215 if length == 'long' else 0.115)
    columns, rows = 33, 16
    first = 66  # beside the face, in front of the ears
    turn = np.linspace(first, 360 - first, columns)
    heights = np.linspace(top, bottom, rows)
    reach = np.zeros((rows, columns))
    for row, z in enumerate(heights):
        for column, angle in enumerate(np.radians(turn)):
            way = Vector((math.sin(angle), -math.cos(angle), 0))
            hit = surface.ray_cast(Vector((0, middle, z)) + way * 0.5, -way)[0]
            found = 0.5 if hit is None else (hit - Vector((0, middle, z))).length
            # Hair ends on the shoulders, it does not spread over them
            widest = 0.09 + 0.085 * smooth_step((90 - abs(turn[column] - 180)) / 90)
            reach[row, column] = min(found, widest)
    # The ears stay below the hair: every place reaches as far as its neighbours
    wide = np.pad(reach, 1, mode='edge')
    peak = np.max([wide[1 + i:rows + 1 + i, 1 + k:columns + 1 + k] for i in (-1, 0, 1) for k in (-1, 0, 1)], axis=0)
    at_ears = smooth_step((eye + 0.03 - heights) / 0.02) * smooth_step((heights - eye + 0.08) / 0.02)
    smooth = reach + at_ears[:, None] * (peak - reach)
    for _ in range(3):
        smooth[:, 1:-1] = (smooth[:, :-2] + 2 * smooth[:, 1:-1] + smooth[:, 2:]) / 4
    outer = smooth + 0.004
    for row in range(1, rows):
        # Downwards it never comes back to the neck by more than a little
        outer[row] = np.maximum(outer[row], outer[row - 1] - (0.0006 if length == 'long' else 0.0022))
    down = np.linspace(0, 1, rows)[:, None]
    from_edge = np.minimum(np.arange(columns), np.arange(columns)[::-1])[None, :]
    body = smooth_step(from_edge / 4) * smooth_step(down / 0.45)
    outer = outer + 0.5 * volume * body - 0.004 * (1 - smooth_step(down / 0.12))
    outer[-1] -= 0.005
    thick = 0.003 + 0.012 * smooth_step(from_edge / 3)
    inner = outer - thick * np.ones_like(outer)
    ways = np.stack([np.sin(np.radians(turn)), -np.cos(np.radians(turn))], axis=1)
    # The tips beside the face are a little shorter than at the back
    shorter = (0.06 if length == 'long' else 0.022) * (1 - smooth_step(from_edge / 9)) * down ** 2
    z = heights[:, None] + shorter

    def layer(radius):
        return np.stack([radius * ways[:, 0], middle + radius * ways[:, 1], z], axis=-1)
    return closed_strip(layer(outer), layer(inner))


def ring_faces(rows, around):
    """Faces between closed rings. In the picture the first column comes again at the end, so that none runs back."""
    faces, faces_uv = [], []
    for row in range(rows - 1):
        for k in range(around):
            i, j = row * around + k, row * around + (k + 1) % around
            u = row * (around + 1) + k
            faces.append([i, j, j + around, i + around])
            faces_uv.append([u, u + 1, u + around + 2, u + around + 1])
    u, v = np.meshgrid(np.linspace(0, 1, around + 1), np.linspace(0, 1, rows))
    return faces, faces_uv, np.stack([u.ravel(), v.ravel()], axis=1)


def band(surface, middle, height_at, high, thick, around=28):
    """A knitted edge around the neck or the wrist, which closes the clothes there."""
    turn = np.linspace(0, 2 * math.pi, around, endpoint=False)
    reach = []
    for angle in turn:
        way = np.array([math.sin(angle), -math.cos(angle), 0])
        # The edge climbs to the nape, so the look outwards follows it
        end = middle + way * 0.3
        way3 = np.array([*(end - middle)[:2], height_at(end[1]) - height_at(middle[1])])
        start = np.array([middle[0], middle[1], height_at(middle[1])])
        hit = surface.ray_cast(Vector(start), Vector(way3).normalized())[0]
        reach.append(0.06 if hit is None else float(np.linalg.norm(np.array(hit)[:2] - start[:2])))
    reach = np.array(reach)
    for _ in range(4):
        reach = (np.roll(reach, 1) + 2 * reach + np.roll(reach, -1)) / 4
    shape = [(-0.9, -1.0), (0.75, -0.9), (1.0, -0.2), (0.8, 0.6), (0.2, 1.0), (-0.9, 0.9)]
    points = []
    for out, up in shape:
        for k, angle in enumerate(turn):
            r = reach[k] + out * thick
            y = middle[1] - math.cos(angle) * r
            points.append([middle[0] + math.sin(angle) * r, y, height_at(y) + up * high / 2])
    return np.array(points), *ring_faces(len(shape), around)


def skirt(surface, hip, skeleton, around=32, rows=9):
    """Falls from the waist over the hips to just above the knee and gets a little wider."""
    turn = np.linspace(0, 2 * math.pi, around, endpoint=False)
    top, bottom = hip[2], skeleton['calf_l'][0][2] + 0.03
    points = []
    widest = np.zeros(around)
    for row, z in enumerate(np.linspace(top, bottom, rows)):
        reach = []
        for angle in turn:
            way = Vector((math.sin(angle), -math.cos(angle), 0))
            middle = Vector((hip[0], hip[1], z))
            # Seen from the legs outwards, the hands beside them do not count
            hits = [surface.ray_cast(middle + way * 0.26, -way)[0]] if abs(way.x) < 0.75 else []
            hits += [surface.ray_cast(middle, way)[0]]
            reach.append(min([(hit - middle).length for hit in hits if hit is not None] or [0.1]))
        reach = np.array(reach)
        for _ in range(4):
            reach = np.maximum(reach, (np.roll(reach, 1) + 2 * reach + np.roll(reach, -1)) / 4)
        widest = np.maximum(widest + (0.004 if row else 0), np.minimum(reach, 0.2) + (0.008 if row > 1 else 0))
        folds = 1 + 0.035 * row / rows * np.sin(turn * 9)
        for k, angle in enumerate(turn):
            r = widest[k] * folds[k]
            points.append([hip[0] + math.sin(angle) * r, hip[1] - math.cos(angle) * r, z])
    return np.array(points).reshape(rows, around, 3)[::-1].reshape(-1, 3), *ring_faces(rows, around)


def bun(surface, eyes, around=12, rows=7):
    """Hair tied together at the back of the head."""
    start = Vector((0, head_middle(eyes) + 0.4, eyes[0][2] + 0.035))
    back = surface.ray_cast(start, Vector((0, -1, 0)))[0]
    points = []
    for row in range(rows):
        up = math.pi * (0.03 + 0.94 * row / (rows - 1))
        for k in range(around):
            angle = 2 * math.pi * k / around
            r = 0.04 * math.sin(up)
            points.append([math.sin(angle) * r, back.y + 0.022 + math.cos(angle) * r, back.z + 0.036 * math.cos(up)])
    return np.array(points).reshape(rows, around, 3)[::-1].reshape(-1, 3), *ring_faces(rows, around)


# Cross sections of a shoe from heel to toe: place along the foot, half width, height of the upper edge
SHOE_SECTIONS = [(0.0, 0.028, 0.075), (0.07, 0.044, 0.092), (0.25, 0.05, 0.105), (0.42, 0.05, 0.095),
                 (0.62, 0.053, 0.066), (0.82, 0.052, 0.052), (0.94, 0.043, 0.043), (1.0, 0.022, 0.032)]
SHOE_AROUND = 10


def shoe(foot_points):
    """A closed shoe around a bare foot, as rings from the heel to the toe."""
    low, high = foot_points.min(axis=0), foot_points.max(axis=0)
    middle = (low[0] + high[0]) / 2
    heel, toe = high[1] + 0.012, low[1] - 0.014
    points, uvs = [], []
    for ring, (along, half, height) in enumerate(SHOE_SECTIONS):
        for k in range(SHOE_AROUND):
            angle = 2 * math.pi * k / SHOE_AROUND
            across, up = math.cos(angle), math.sin(angle)
            # Flat sole, round upper leather
            z = height / 2 + height / 2 * math.copysign(abs(up) ** (0.35 if up < 0 else 0.8), up)
            points.append([middle + half * math.copysign(abs(across) ** 0.7, across), heel + (toe - heel) * along, z])
            uvs.append([ring / (len(SHOE_SECTIONS) - 1), z / 0.11])
    faces = []
    for ring in range(len(SHOE_SECTIONS) - 1):
        for k in range(SHOE_AROUND):
            i, j = ring * SHOE_AROUND + k, ring * SHOE_AROUND + (k + 1) % SHOE_AROUND
            faces.append([i, j, j + SHOE_AROUND, i + SHOE_AROUND])
    faces.append(list(range(SHOE_AROUND))[::-1])
    faces.append([len(points) - SHOE_AROUND + k for k in range(SHOE_AROUND)])
    return np.array(points), faces, faces, np.array(uvs)


def free_square(uvs, faces_uv, wanted):
    """A part of the picture that no face uses, if need be a smaller one. Returns its corner and its size."""
    used = np.zeros((64, 64), bool)
    for face in faces_uv:
        corners = uvs[face]
        low = np.clip((corners.min(axis=0) * 64).astype(int) - 1, 0, 63)
        high = np.clip((corners.max(axis=0) * 64).astype(int) + 1, 0, 63)
        used[low[1]:high[1] + 1, low[0]:high[0] + 1] = True
    for cells in range(int(wanted * 64), 2, -1):
        for row in range(65 - cells):
            for column in range(65 - cells):
                if not used[row:row + cells, column:column + cells].any():
                    return np.array([column, row]) / 64, cells / 64
    raise RuntimeError('no free place in the picture')


def eye_middles(positions, groups):
    return [positions[sorted({v for face, _ in groups[f'helper-{s}-eye'] for v in face})].mean(axis=0) for s in 'lr']


# Share of the picture
EYE_SQUARE = 0.0625


def spread_eyes(positions, uvs, faces, faces_uv, centres):
    """Every eye gets a large square of its own in the picture, so that the pupils are round."""
    faces_uv = list(faces_uv)
    result = []
    for centre in centres:
        corner, size = free_square(uvs, faces_uv + result, EYE_SQUARE)
        first = len(uvs)
        own = [face for face in faces if positions[face][:, 0].mean() * centre[0] > 0]
        places = np.concatenate([positions[face] for face in own])
        flat = (places - centre)[:, [0, 2]]
        flat = flat / (2.2 * np.abs(flat).max()) + 0.5
        uvs = np.vstack([uvs, corner + flat * size])
        for face in own:
            result.append(list(range(first, first + len(face))))
            first += len(face)
    ordered = [face for centre in centres for face in faces if positions[face][:, 0].mean() * centre[0] > 0]
    return uvs, list(zip(ordered, result))


def mouth_middle(positions, faces, eyes):
    """The line between the lips: where the profile of the face steps back below the nose."""
    surface = surface_of(positions, faces)
    heights = eyes[0][2] - np.arange(0.055, 0.085, 0.0005)
    profile = [surface.ray_cast(Vector((0, -1, z)), Vector((0, 1, 0)))[0].y for z in heights]
    bend = profile - np.convolve(np.pad(profile, 8, mode='edge'), np.ones(17) / 17, 'valid')
    deepest = int(np.argmax(bend[6:-6])) + 6
    return np.array([0, profile[deepest], heights[deepest]])


def assemble(figure):
    base, uvs, groups = read_obj()
    positions = morph(base, figure)
    body = groups['body']
    eyes = groups['helper-l-eye'] + groups['helper-r-eye']
    is_player = 'height' in figure
    if is_player:
        used = sorted({v for face, _ in body for v in face})
        positions[:, 2] -= positions[used, 2].min()
        positions = scale_body(positions, used, figure)
    skeleton = read_skeleton(positions, groups)
    weights = read_weights(len(positions))
    for side in 'lr':  # the eyes belong to the helpers and have no weights of their own
        used = sorted({v for face, _ in groups[f'helper-{side}-eye'] for v in face})
        weights[used] = 0
        weights[used, KEPT_BONES.index('head')] = 1
    if is_player:
        positions = thicken_limbs(positions, weights, skeleton, figure['limbs'])
        positions = close_legs(positions, weights, skeleton, math.radians(figure['legs']))
        positions = lower_arms(positions, weights, skeleton, math.radians(figure['arms']))
        positions = hang_forearms(positions, weights, skeleton, math.radians(figure['forearms']))
        positions = straight_trousers(positions, weights, skeleton, 1.35)
    else:
        positions = curl_fingers(positions, groups)
        positions = close_legs(positions, weights, skeleton)
        positions = lower_arms(positions, weights, skeleton)
    ground = positions[sorted({v for face, _ in body for v in face}), 2].min()
    positions[:, 2] -= ground
    skeleton = {bone: tuple(point - [0, 0, ground] for point in ends) for bone, ends in skeleton.items()}
    eye_centres = eye_middles(positions, groups)
    known = know_places(positions, weights, figure, eye_centres)
    cut = Cut(figure, skeleton, eye_centres)

    faces = [face for face, _ in body]
    faces_uv = [face_uv for _, face_uv in body]
    zones = list(cut.zones(np.array([positions[face].mean(axis=0) for face in faces]),
                           np.array([known[face].mean(axis=0) for face in faces])))
    thickness = cut.thickness(positions, known, figure['volume'])
    positions = dress(positions, faces, zones, skeleton, known, thickness)
    if is_player:
        positions = fill_trunk(positions, faces, weights, skeleton, figure, cut.waist)
    surface = surface_of(positions, faces)
    # The bare feet inside the shoes are left out
    ankle = skeleton['foot_l'][0][2]
    feet = {i for i, (face, zone) in enumerate(zip(faces, zones))
            if zone == SHOES and positions[face][:, 2].mean() < ankle + 0.005}
    foot_vertices = {v for i in feet for v in faces[i]}
    # So are the hips below a skirt, which would show through it. The thighs stay, they are seen when sitting
    left_out = feet | {i for i, face in enumerate(faces)
                       if figure.get('skirt') and known[face][:, ARM].mean() < 0.5
                       and cut.waist - 0.24 < positions[face][:, 2].max()
                       and positions[face][:, 2].mean() < cut.waist + 0.005}
    faces = [face for i, face in enumerate(faces) if i not in left_out]
    faces_uv = [face_uv for i, face_uv in enumerate(faces_uv) if i not in left_out]
    zones = [zone for i, zone in enumerate(zones) if i not in left_out]
    on_body = len(faces)
    if is_player:
        uvs, eyes = spread_eyes(positions, uvs, [face for face, _ in eyes], faces_uv, eye_centres)
    for face, face_uv in eyes:
        faces.append(face)
        faces_uv.append(face_uv)
        zones.append(EYES)

    # Pieces of their own: points, faces, their places in the picture, these places, faces nobody sees, zone, bone
    pieces = []
    for side, sign in [('l', 1), ('r', -1)]:
        bare = positions[[v for v in foot_vertices if positions[v][0] * sign > 0]]
        pieces.append((*shoe(bare), [], SHOES, f'foot_{side}'))
        elbow, wrist = skeleton[f'lowerarm_{side}'][0], skeleton[f'hand_{side}'][0]
        shoulder = skeleton[f'upperarm_{side}'][0]
        above, below = (elbow, wrist) if figure['sleeves'] == 'long' else (shoulder, elbow)
        at = above + (below - above) * (above[2] - cut.cuff) / (above[2] - below[2])
        high, thick = (0.03, 0.006) if figure['sleeves'] == 'long' else (0.016, 0.007)
        if is_player:  # turned up, so they stand out from the sleeve
            high, thick = 0.042, 0.011
        edge = TRIM if is_player else SHIRT
        pieces.append((*band(surface, at, lambda y: cut.cuff, high, thick, 18), [], edge, 'arm'))
    if is_player:
        on_figure = sorted({v for face in faces[:on_body] for v in face})
        collar = shirt_collar(positions[on_figure], skeleton, known[on_figure, ARM], cut.collar)
        pieces.append((*collar, [], TRIM, 'torso'))
    else:
        neck_way = skeleton['neck_01'][1] - skeleton['neck_01'][0]
        collar_middle = skeleton['neck_01'][0] + neck_way * 0.1
        pieces.append((*band(surface, collar_middle, cut.collar, 0.022, 0.008), [], SHIRT, 'torso'))
        # The sweater ends in a loose edge over the trousers
        hip = np.array([0, skeleton['spine_01'][0][1], cut.waist])
        pieces.append((*band(surface, hip, lambda y: cut.waist - 0.008, 0.05, 0.01, 36), [], SHIRT, 'torso'))
    if figure.get('skirt'):
        pieces.append((*skirt(surface, hip, skeleton), [], TROUSERS, 'skirt'))
    if figure['hair'] == 'bun':
        pieces.append((*bun(surface, eye_centres), [], HAIR, 'head'))
    if figure['hair'] in ('bob', 'long'):
        pieces.append((*hair_fall(surface, eye_centres, figure['hair'], figure['volume']), HAIR, None))

    body_points = np.array(sorted({v for face in faces[:on_body] for v in face}))
    for points, seen, seen_uv, piece_uvs, hidden, zone, bone in pieces:
        corner, size = free_square(uvs, faces_uv, 0.125 if zone == HAIR or bone == 'skirt' else 0.0625)
        first_vertex, first_uv = len(positions), len(uvs)
        own = np.zeros((len(points), len(KEPT_BONES)))
        if bone in ('arm', 'torso'):  # moves like the arm or the body below it
            below = body_points[(known[body_points, ARM] > 0.5) == (bone == 'arm')]
            for i, point in enumerate(points):
                own[i] = weights[below[np.argmin(((positions[below] - point) ** 2).sum(axis=1))]]
        elif bone == 'skirt':  # goes with the legs, in the middle with both
            down = smooth_step((points[:, 2].max() - points[:, 2] - 0.04) / 0.16)
            left = smooth_step(0.5 + points[:, 0] / 0.16)
            own[:, KEPT_BONES.index('pelvis')] = 1 - down
            own[:, KEPT_BONES.index('thigh_l')] = down * left
            own[:, KEPT_BONES.index('thigh_r')] = down * (1 - left)
        elif bone:
            own[:, KEPT_BONES.index(bone)] = 1
        else:  # long hair hangs from the head onto the shoulders
            falls = np.clip((skeleton['head'][0][2] - 0.03 - points[:, 2]) / 0.16, 0, 1) * 0.7
            own[:, KEPT_BONES.index('head')] = 1 - falls
            own[:, KEPT_BONES.index('spine_03')] = falls
        positions = np.vstack([positions, points])
        known = np.vstack([known, np.zeros((len(points), 3))])
        uvs = np.vstack([uvs, corner + piece_uvs * (size - 0.014) + 0.007])
        weights = np.vstack([weights, own])
        for piece_faces, piece_faces_uv, piece_zone in [(seen, seen_uv, zone), (hidden, hidden, HIDDEN)]:
            for face, face_uv in zip(piece_faces, piece_faces_uv):
                faces.append([first_vertex + v for v in face])
                faces_uv.append([first_uv + v for v in face_uv])
                zones.append(piece_zone)
    return dict(positions=positions, uvs=uvs, weights=weights, skeleton=skeleton, faces=faces, faces_uv=faces_uv,
                zones=zones, known=known, on_body=on_body, eyes=eye_centres, cut=cut,
                mouth=mouth_middle(positions, faces[:on_body], eye_centres))


# ---------------------------------------------------------------------------------------------------- picture

# The parts of a person with a colour of their own, and their place in the colour map
COLOURED = {SKIN: 'skin', HAIR: 'hair', SHIRT: 'top', SECOND: 'second', TROUSERS: 'bottom', SHOES: 'shoes'}
MAP_COLOURS = {zone: PARTS[name] for zone, name in COLOURED.items()}
FIXED = (1, 0, 1)
MAP_PX = 512


def clothe(points, normals, zones, known, look, body):
    """Painted pieces of clothing: the shirt below an open jacket, stripes."""
    x, z = points[:, 0], points[:, 2]
    torso = (zones == SHIRT) & (known[:, ARM] < 0.5) & (known.any(axis=1))
    if 'open' in look:
        front = (normals[:, 1] < 0) & (points[:, 1] < body['cut'].neck[1] - 0.02)
        zones[torso & front & (np.abs(x) < opening(z, look, body['cut']))] = SECOND
    if look.get('stripes'):
        zones[(zones == SHIRT) & known.any(axis=1) & (z % 0.046 < 0.017) & (z > body['cut'].waist + 0.02)] = SECOND
    return zones


def opening(z, look, cut):
    """Half the width of the opening of a jacket: wider at the neck."""
    return look['open'] + 0.045 * smooth_step((z - cut.neck[2] + 0.17) / 0.17)


def paint_jacket(shade, points, normals, zones, look, body):
    x, z = points[:, 0], points[:, 2]
    cut = body['cut']
    edge = np.abs(x) - opening(z, look, cut)
    front = normals[:, 1] < 0
    above = z > cut.waist - 0.02
    # The jacket throws a shadow on the shirt and has a stitched edge
    shirt = (zones == SECOND) & front
    shade[shirt] *= 1 - 0.4 * np.exp(edge[shirt] / 0.008)
    jacket = (zones == SHIRT) & front & above & (edge > 0) & (edge < 0.06)
    shade[jacket & (np.abs(edge - 0.012) < 0.0015)] *= 0.78
    shade[jacket & (edge < 0.003)] *= 1.15
    pocket = (zones == SHIRT) & front & (np.abs(z - cut.waist - 0.09 - 0.5 * (np.abs(x) - 0.1)) < 0.0025)
    shade[pocket & (np.abs(np.abs(x) - 0.1) < 0.028)] *= 0.62
    if look.get('buttons'):
        rows = (z - cut.waist) % 0.075 - 0.0375
        shade[jacket & (x > 0) & (np.hypot(edge - 0.008, rows) < 0.005)] *= 0.45


def colours_of(look):
    """Passers-by are painted in the colours of PAINTED, the players in those of their look."""
    own = {'skin': 'skin', 'hair': 'hair', 'top': 'shirt', 'bottom': 'trousers', 'shoes': 'shoes'}
    return {**PAINTED, **{part: look[name] for part, name in own.items() if name in look}}


def paint_pixels(points, normals, zones, known, look, body):
    """Colour of every pixel from its place on the body: material, folds, seams, face and soft shading."""
    skeleton, eye_centres, cut = body['skeleton'], body['eyes'], body['cut']
    x, y, z = points[:, 0], points[:, 1], points[:, 2]
    rgb = np.zeros((len(points), 3))
    paints = colours_of(look)
    for zone, name in COLOURED.items():
        rgb[zones == zone] = colour(paints[name])
    rgb[zones == TIGHTS] = colour('#2e2c31')
    rgb[zones == EYES] = colour('#dcd6d0')
    rgb[zones == TRIM] = colour(look.get('collar', paints['top']))
    shade = np.ones(len(points))
    cloth = (zones == SHIRT) | (zones == TROUSERS) | (zones == SECOND)

    # Folds gather where cloth bends: elbows, armpits, waist, hips, knees and above the shoes
    def folds(joint, reach, strength, spacing):
        distance = np.linalg.norm(points - joint, axis=1)
        near = np.clip(1 - distance / reach, 0, 1)
        wave = np.sin((z + 0.55 * np.abs(x - joint[0]) + 0.012 * noise(points, 30)) * 2 * math.pi / spacing)
        return near * strength * np.sign(wave) * np.abs(wave) ** 1.6

    for side in 'lr':
        shade += cloth * folds(skeleton[f'lowerarm_{side}'][0], 0.13, 0.2, 0.045)
        shade += cloth * folds(skeleton[f'upperarm_{side}'][0] + [0, 0, -0.08], 0.14, 0.13, 0.055)
        shade += cloth * folds(skeleton[f'calf_{side}'][0], 0.16, 0.2, 0.055)
        shade += cloth * folds(skeleton[f'thigh_{side}'][0] + [0, -0.07, -0.03], 0.15, 0.17, 0.05)
        shade += cloth * folds(skeleton[f'foot_{side}'][0] + [0, 0, 0.09], 0.13, 0.22, 0.04)
    shade += (zones == SHIRT) * folds(skeleton['spine_01'][0] + [0, 0, 0.07], 0.24, 0.1, 0.06)
    shade[zones == TROUSERS] = 1 + 0.45 * (shade[zones == TROUSERS] - 1)
    shade += cloth * (0.04 * noise(points, 38) + 0.04 * noise(points, 190))

    waist = cut.waist
    if 'edelweiss' in look:
        paint_edelweiss(rgb, points, zones == SHIRT, skeleton)
    if 'open' in look:
        paint_jacket(shade, points, normals, zones, look, body)
    # Trousers: seam in the middle and between the legs
    seam = (zones == TROUSERS) & known.any(axis=1) & (np.abs(x) < 0.004) & (y < 0) & (z > waist - 0.2)
    shade[seam] *= 0.7
    sole = (zones == SHOES) & (z < 0.022)
    rgb[sole] = colour(look.get('sole', '#b9b3a8'))
    if 'belt' in look:
        paint_outfit(rgb, points, zones, look, skeleton, waist, known[:, ARM] < 0.5)

    hair = zones == HAIR
    eye = eye_centres[0][2]
    # Strands: they run from the crown outwards and hang down below it
    turn = np.arctan2(x, head_middle(eye_centres) - y)
    strands = np.stack([np.sin(turn) * 0.09, np.cos(turn) * 0.09, z * 0.1], axis=1)
    shade[hair] += 0.13 * noise(strands[hair], 260) + 0.1 * noise(strands[hair], 90)
    # A soft shine around the crown
    shade[hair] += 0.14 * np.exp(-((z[hair] - eye - 0.062 - 0.006 * noise(strands[hair], 200)) / 0.014) ** 2)
    skin = zones == SKIN
    shade[skin] += 0.025 * noise(points[skin], 90) + 0.015 * noise(points[skin], 420)
    # Hair begins with single strands and not with a hard line
    away = -known[:, ABOVE_HAIRLINE] + 0.0025 * noise(strands, 420)
    begins = skin & (known[:, HEAD] > 0.5) & (away < 0.006)
    share = (0.75 * (1 - np.clip(away[begins] / 0.006, 0, 1)) ** 1.5)[:, None]
    rgb[begins] = share * colour(paints['hair']) * 0.75 + (1 - share) * rgb[begins]

    # Face
    face = skin & (y < eye_centres[0][1] + 0.03) & (z > eye - 0.13)
    for middle in eye_centres:
        side = np.sign(middle[0])
        from_eye = np.hypot(x - middle[0], z - middle[2])
        white = zones == EYES
        rgb[white & (from_eye < 0.0066)] = colour(look.get('eyes', '#5b4331'))
        rgb[white & (from_eye < 0.0029)] = colour('#15100d')
        rgb[white & (np.hypot(x - middle[0] + 0.002, z - middle[2] - 0.0025) < 0.0012)] = colour('#f4f4f2')
        # Lashes along the upper lid
        across = (x - middle[0]) * side
        lid = face & (np.abs(across) < 0.0165) & (np.abs(z - middle[2] - 0.0075 + 14 * across ** 2) < 0.0016)
        shade[lid] *= look.get('lid', 0.6)
        # Brows: thin, arched, tapering outwards. They do not drop towards the nose, which would look grim
        along = (across + 0.016) / 0.042
        arch = middle[2] + look.get('brow', 0.0195) + 0.0055 * np.sin((0.3 + 0.62 * np.clip(along, 0, 1)) * math.pi)
        half = look.get('brow_half', 0.0034) * np.sqrt(np.clip(along * 3, 0, 1))
        half = half * (1 - 0.75 * np.clip(along, 0, 1) ** 1.5)
        soft = np.clip((half - np.abs(z - arch)) / 0.0012 + 0.5, 0, 1) * ((along > 0) & (along < 1)) * face
        share = (0.7 * soft * (1 + 0.25 * noise(points, 900)))[:, None]
        brows = 0.8 * colour(look['brow_hair']) if 'brow_hair' in look else colour(look.get('brows', '#3a2a1f'))
        rgb = (1 - share) * rgb + share * brows
    mouth = body['mouth']
    smile = mouth[2] + 7 * x ** 2
    if 'stubble' in look:
        # Around the mouth and along the jaw, without a hard edge
        depth = mouth[2] + 0.013 + 0.9 * np.maximum(np.abs(x) - 0.035, 0) - z
        # It fades out towards the ears and down the neck
        fade = smooth_step((eye_centres[0][1] + 0.075 - y) / 0.06) * smooth_step((z - eye + 0.15) / 0.045)
        share = (0.3 * smooth_step(depth / 0.022) * fade * (1 + 0.5 * noise(points, 620)) * skin)[:, None]
        rgb = (1 - share) * rgb + share * colour(look['stubble'])
    lips = np.clip(1.3 - ((x / 0.0245) ** 2 + ((z - smile) / 0.0085) ** 2), 0, 1) * face
    share = (0.5 * np.clip(lips * 2.2, 0, 1) * look.get('lips', 1))[:, None]
    rgb = (1 - share) * rgb + share * (0.55 * colour(paints['skin']) + 0.45 * colour('#a8423f'))
    line = face & (np.abs(x) < 0.0235) & (np.abs(z - smile) < 0.001)
    shade[line] *= 0.68
    if 'beard' in look:
        low = smooth_step((eye - 0.045 + 0.35 * np.clip(np.abs(x) - 0.03, 0, 1) - z) / 0.012)
        bare = np.clip(lips * 2.2, 0, 1)
        beard = skin & (y < eye_centres[0][1] + 0.085) & (z > eye - 0.125)
        share = (look['beard'] * low * (1 - bare) * beard * (1 + 0.3 * noise(points, 700)))[:, None]
        rgb = (1 - share) * rgb + share * colour('#4a3628')
    rosy = np.exp(-(((np.abs(x) - 0.042) / 0.016) ** 2 + ((z - eye + 0.04) / 0.014) ** 2)) * face
    rgb += rosy[:, None] * [9, -5, -4]

    # Soft light from above: surfaces that look down and places close to the ground are darker
    shade *= 0.86 + 0.14 * np.clip(normals[:, 2] + 0.7, 0, 1)
    shade *= 0.88 + 0.12 * np.clip(z / 0.9, 0, 1)
    return np.clip(rgb * shade[:, None], 0, 255)


def cross(a, b):
    return a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]


def raster(positions, uvs, faces, faces_uv, zones, known, on_body):
    """Which place of the body every pixel of the picture shows."""
    size = PICTURE_PX
    normals = vertex_normals(positions, faces)
    point_of = np.zeros((size, size, 3))
    normal_of = np.zeros((size, size, 3))
    known_of = np.zeros((size, size, known.shape[1]))
    zone_of = np.full((size, size), -1)
    for number, (face, face_uv, zone) in enumerate(zip(faces, faces_uv, zones)):
        if zone == HIDDEN:
            continue
        for second in range(1, len(face) - 1):
            corners = [0, second, second + 1]
            vertex = [face[i] for i in corners]
            t = np.array([uvs[face_uv[i]] for i in corners]) * [size, -size] + [0, size]
            low = np.clip(np.floor(t.min(axis=0)).astype(int) - 1, 0, size - 1)
            high = np.clip(np.ceil(t.max(axis=0)).astype(int) + 1, 0, size - 1)
            gx, gy = np.meshgrid(np.arange(low[0], high[0] + 1), np.arange(low[1], high[1] + 1))
            area = cross(t[1] - t[0], t[2] - t[0])
            if abs(area) < 1e-9:
                continue
            p = np.stack([gx + 0.5, gy + 0.5], axis=-1)
            w1 = cross(p - t[0], t[2] - t[0]) / area
            w2 = cross(t[1] - t[0], p - t[0]) / area
            w = np.stack([1 - w1 - w2, w1, w2], axis=-1)
            inside = (w >= -0.02).all(axis=-1)
            rows, columns = gy[inside], gx[inside]
            point_of[rows, columns] = w[inside] @ positions[vertex]
            normal_of[rows, columns] = w[inside] @ normals[vertex]
            known_of[rows, columns] = w[inside] @ known[vertex]
            # What covers the body is decided for every pixel, so that edges do not follow the faces
            zone_of[rows, columns] = BODY if number < on_body else zone
    return point_of, normal_of, zone_of, known_of


def spread(image, filled, rounds=6):
    """Colours reach a few pixels beyond the edge of their part, so that no seam shows from far."""
    for _ in range(rounds):
        for shift, axis in [(1, 0), (-1, 0), (1, 1), (-1, 1)]:
            take = ~filled & np.roll(filled, shift, axis)
            image[take] = np.roll(image, shift, axis)[take]
            filled = filled | take
    return image


def colour_map(zones, filled):
    """Says for every place whose colour it takes."""
    image = np.zeros((*filled.shape, 3))
    image[filled] = [MAP_COLOURS.get(zone, FIXED) for zone in zones]
    image = Image.fromarray((spread(image, filled.copy()) * 255).astype(np.uint8))
    return image.resize((MAP_PX, MAP_PX), Image.BOX)


def paint(name, body):
    shown = {key: body[key] for key in ('positions', 'uvs', 'faces', 'faces_uv', 'zones', 'known', 'on_body')}
    point_of, normal_of, zone_of, known_of = raster(**shown)
    filled = zone_of >= 0
    points, known, normals = point_of[filled], known_of[filled], normal_of[filled]
    for variant, look in PICTURES[name].items():
        zones = zone_of[filled]
        on_body = zones == BODY
        zones[on_body] = body['cut'].zones(points[on_body], known[on_body])
        zones = clothe(points, normals, zones, known, look, body)
        image = np.zeros((PICTURE_PX, PICTURE_PX, 3))
        image[:] = colour(colours_of(look)['skin'])
        image[filled] = paint_pixels(points, normals, zones, known, look, body)
        image = spread(image, filled.copy())
        Image.fromarray(image.astype(np.uint8)).save(OUT / f'{name}-{variant}.webp', quality=86, method=6)
        if name not in PLAYERS:
            colour_map(zones, filled).save(OUT / f'{name}-{variant}-parts.webp', lossless=True, method=6)


# ------------------------------------------------------------------------------------------------------ shape

def export(name, positions, uvs, weights, skeleton, faces, faces_uv, **_):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    used = sorted({v for face in faces for v in face})
    index = {vertex: i for i, vertex in enumerate(used)}
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([positions[v] for v in used], [], [[index[v] for v in face] for face in faces])
    layer = mesh.uv_layers.new()
    loop = 0
    for face_uv in faces_uv:
        for corner in face_uv:
            layer.data[loop].uv = uvs[corner]
            loop += 1
    mesh.shade_smooth()
    body = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(body)
    for column, bone in enumerate(KEPT_BONES):
        group = body.vertex_groups.new(name=bone)
        for i, vertex in enumerate(used):
            if weights[vertex, column] > 0.002:
                group.add([i], float(weights[vertex, column]), 'REPLACE')

    bpy.context.view_layer.objects.active = body
    triangles = sum(len(face) - 2 for face in faces)
    decimate = body.modifiers.new('fewer', 'DECIMATE')
    decimate.ratio = min(1.0, TRIANGLES / triangles)
    decimate.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=decimate.name)

    armature = bpy.data.armatures.new('skeleton')
    rig = bpy.data.objects.new('skeleton', armature)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for bone in KEPT_BONES:
        edit = armature.edit_bones.new(bone)
        edit.head, edit.tail = skeleton[bone]
        if PARENTS[bone]:
            edit.parent = armature.edit_bones[PARENTS[bone]]
    bpy.ops.object.mode_set(mode='OBJECT')
    body.parent = rig
    body.modifiers.new('skin', 'ARMATURE').object = rig

    bpy.ops.export_scene.gltf(
        filepath=str(OUT / f'{name}.glb'), export_format='GLB', export_materials='NONE',
        export_animations=False, export_skins=True, export_tangents=False)
    return sum(len(p.vertices) - 2 for p in body.data.polygons), max(positions[used, 2])


def shrink(path):
    """Stores normals, places in the picture, weights and bones in small whole numbers, which halves the file."""
    raw = path.read_bytes()
    length = struct.unpack_from('<I', raw, 12)[0]
    head, binary = json.loads(raw[20:20 + length]), raw[20 + length + 8:]
    wanted = {'NORMAL': (np.int8, 5120, 127), 'TEXCOORD_0': (np.uint16, 5123, 65535),
              'WEIGHTS_0': (np.uint8, 5121, 255)}
    kind_of = {}
    for mesh in head['meshes']:
        for part in mesh['primitives']:
            kind_of.update({index: wanted[name] for name, index in part['attributes'].items() if name in wanted})
    types = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
    wide = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    views, packed = [], b''
    for i, accessor in enumerate(head['accessors']):
        view = head['bufferViews'][accessor['bufferView']]
        start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
        columns = wide[accessor['type']]
        values = np.frombuffer(binary, types[accessor['componentType']], accessor['count'] * columns, start)
        values = values.reshape(-1, columns)
        target = {'target': view['target']} if 'target' in view else {}
        if i in kind_of:
            dtype, code, most = kind_of[i]
            values = np.round(np.clip(values, -1 if dtype == np.int8 else 0, 1) * most)
            if code == 5121:  # the four weights of a place add up to exactly one
                values[np.arange(len(values)), values.argmax(axis=1)] += 255 - values.sum(axis=1)
            values = values.astype(dtype)
            accessor.update(componentType=code, normalized=True)
            for key in ('min', 'max'):
                accessor.pop(key, None)
        stride = {}
        if values.itemsize * columns % 4 and target.get('target') == 34962:
            filler = np.zeros((len(values), 4 - values.itemsize * columns % 4), values.dtype)
            values = np.hstack([values, filler])
            stride = {'byteStride': values.itemsize * values.shape[1]}
        data = values.tobytes()
        views.append({'buffer': 0, 'byteOffset': len(packed), 'byteLength': len(data), **stride, **target})
        packed += data + b'\0' * (-len(data) % 4)
        accessor.update(bufferView=i)
        accessor.pop('byteOffset', None)
    head.update(bufferViews=views, buffers=[{'byteLength': len(packed)}],
                extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'])
    text = json.dumps(head, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    size = 12 + 8 + len(text) + 8 + len(packed)
    path.write_bytes(struct.pack('<4sII', b'glTF', 2, size) + struct.pack('<I4s', len(text), b'JSON') + text
                     + struct.pack('<I4s', len(packed), b'BIN\0') + packed)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, figure in FIGURES.items():
        if ONLY and name not in ONLY:
            continue
        body = assemble(figure)
        paint(name, body)
        triangles, height = export(name, **body)
        if name not in PLAYERS:
            shrink(OUT / f'{name}.glb')
        print(f'{name}: {triangles} triangles, {height:.2f} m')
        if name in PLAYERS:
            # Where the game puts glasses and hair, for models.json: glTF has y up and z to the front
            left = body['eyes'][0]
            print(f'  eyes: x {abs(left[0]):.4f}, y {left[2]:.4f}, z {-left[1]:.4f}')


main()
