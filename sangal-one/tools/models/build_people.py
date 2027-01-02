"""Builds the near figures of 2027 (FR-089): shape as .glb with a skeleton, one picture per look.

Base body, shape changes, skeleton and weights: MakeHuman / MPFB, CC0 (see docs/assets/sources/QUELLEN.md).
Clothes, hair and pictures are made by this script.

    pip install bpy==5.3.1 numpy pillow            (Python 3.13)
    git clone https://github.com/makehumancommunity/mpfb2
    python build_people.py mpfb2/src/mpfb/data public/assets/models/2027/people
"""

import gzip
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

DATA, OUT = Path(sys.argv[1]), Path(sys.argv[2])
# Names after the two folders build only these figures
ONLY = sys.argv[3:]
TRIANGLES = 11500
PICTURE_PX = 1024
METRES_PER_UNIT = 0.1
ARM_FROM_VERTICAL = math.radians(9)
KEPT_BONES = [
    'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head',
    'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l',
    'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r',
    'thigh_l', 'calf_l', 'foot_l',
    'thigh_r', 'calf_r', 'foot_r',
]
PARENTS = {
    'pelvis': None, 'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02',
    'neck_01': 'spine_03', 'head': 'neck_01',
    **{f'{bone}_{s}': f'{parent}_{s}' if parent != 'spine_03' else parent
       for s in 'lr' for bone, parent in [('clavicle', 'spine_03'), ('upperarm', 'clavicle'),
                                          ('lowerarm', 'upperarm'), ('hand', 'lowerarm')]},
    **{f'{bone}_{s}': f'{parent}_{s}' if parent != 'pelvis' else parent
       for s in 'lr' for bone, parent in [('thigh', 'pelvis'), ('calf', 'thigh'), ('foot', 'calf')]},
}

SKIN, SHIRT, TROUSERS, SHOES, HAIR, EYES, TRIM = range(7)
# How far clothes and hair stand out from the body, in metres
OFFSETS = {SKIN: 0.0, SHIRT: 0.011, TROUSERS: 0.009, SHOES: 0.011, HAIR: 0.014, EYES: 0.0}
# Half the breadth from shoulder to shoulder
SHOULDER = 0.17
# The player's figures: end of the sleeve as a share of the upper arm, and of the trousers above the ankle
SHORT_SLEEVE = 0.78
HEM = 0.014
TRIM_AROUND = 20
SMOOTHING = {SHIRT: 45, TROUSERS: 14, SHOES: 25}

FIGURES = {
    # hair: 'short' cap, 'bob' down to the chin, 'long' down to the shoulders
    'man': {'gender': 'male', 'age': 'young', 'hair': 'short', 'sleeves': 'long'},
    'man-older': {'gender': 'male', 'age': 'old', 'hair': 'short', 'sleeves': 'long'},
    'woman': {'gender': 'female', 'age': 'young', 'hair': 'long', 'sleeves': 'short'},
    'woman-bob': {'gender': 'female', 'age': 'young', 'hair': 'bob', 'sleeves': 'long'},
    # The player's figures (FR-125). `weight` goes from -1 (thinnest) to 1 (heaviest). Glasses, moustache,
    # toothpick and curls are added by the game.
    'saba': {'gender': 'male', 'age': 'young', 'hair': 'short', 'sleeves': 'elbow', 'height': 1.75,
             'weight': 1.0, 'width': 1.16, 'head_width': 1.1, 'girth': 0.2, 'belly': 0.085, 'arms': 15, 'forearms': 3, 'legs': 0,
             'limbs': {'thigh': 1.12, 'calf': 1.15, 'upperarm': 1.15, 'lowerarm': 1.12}, 'waist': -0.075},
    'ueli': {'gender': 'male', 'age': 'young', 'hair': 'short', 'sleeves': 'long', 'height': 1.88,
             'weight': -0.35, 'width': 1.03, 'head_width': 1.0, 'girth': 0.13, 'belly': 0.012, 'arms': 8, 'forearms': 2, 'legs': 0,
             'limbs': {'thigh': 1.08, 'calf': 1.15}, 'waist': -0.05},
}

# One picture per look. A new look is a new line here (or a painted picture) and an entry in models.json
LOOKS = {
    'man': {
        'navy': dict(skin='#c99478', hair='#3a2a1f', shirt='#2c3e55', trousers='#4b5566', shoes='#2b2724'),
        'olive': dict(skin='#9a6a4f', hair='#1d1713', shirt='#6d6f4c', trousers='#2f2e31', shoes='#5a4636'),
    },
    'man-older': {
        'grey': dict(skin='#c7927a', hair='#a9a6a0', shirt='#6a6b6e', trousers='#3b3f47', shoes='#332b26'),
        'brown': dict(skin='#b98468', hair='#8d877e', shirt='#6b5544', trousers='#8a7c66', shoes='#3d3128'),
    },
    'woman': {
        'red': dict(skin='#d4a287', hair='#5b3a24', shirt='#8f3f35', trousers='#33405a', shoes='#d8d3ca'),
        'cream': dict(skin='#a8745a', hair='#241a15', shirt='#d6ccb6', trousers='#5d5a52', shoes='#3a3130'),
    },
    'woman-bob': {
        'green': dict(skin='#cf9c81', hair='#a5814f', shirt='#3f6b5b', trousers='#2d2c30', shoes='#4a3a30'),
        'blue': dict(skin='#ba8466', hair='#2d211a', shirt='#5b7f9c', trousers='#b3a58a', shoes='#ece8df'),
    },
    'saba': {
        'player': dict(skin='#d29a78', hair='#3c3b3d', shirt='#7d2430', trousers='#2f3b52', shoes='#e9e6df',
                       brow='#332e2c', iris='#4a3321', collar='#e9dfd2', placket='#6c1c27', belt='#1c1a19',
                       buckle='#b08d45', sole='#ffffff', stripe='#7d2430', stubble='#80746c',
                       watch=('#c9ced2', '#1f2a33')),
    },
    'ueli': {
        'player': dict(skin='#e2aa86', hair='#2b2320', shirt='#3f6fa8', trousers='#6a5a44', shoes='#5b3d28',
                       moustache='#241c18',
                       brow='#2a211d', iris='#3d5a63', collar='#7ba3d0', placket='#35609a', belt='#4b2f1d',
                       buckle='#b08d45', sole='#2b211b', edelweiss=True, watch=('#3a2a1e', '#f1ead8')),
    },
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


def morph(base, gender, age, weight=0.0):
    positions = base.copy()
    apply_target(positions, f'macrodetails/caucasian-{gender}-{age}')
    end = 'maxweight' if weight > 0 else 'minweight'
    apply_target(positions, f'macrodetails/universal-{gender}-{age}-averagemuscle-averageweight', 1 - abs(weight))
    if weight:
        apply_target(positions, f'macrodetails/universal-{gender}-{age}-averagemuscle-{end}', abs(weight))
    # MakeHuman: decimetres with y up and z to the front. Blender: metres with z up, front is -y
    return np.stack([positions[:, 0], -positions[:, 2], positions[:, 1]], axis=1) * METRES_PER_UNIT


def read_skeleton(positions, groups):
    bones = json.loads((DATA / 'rigs/standard/rig.game_engine.json').read_text())
    bones = bones.get('bones', bones)

    def joint(point):
        if point.get('strategy') == 'CUBE':
            used = sorted({v for face, _ in groups[point['cube_name']] for v in face})
            return positions[used].mean(axis=0)
        return np.array(point['default_position'])

    return {name: (joint(bones[name]['head']), joint(bones[name]['tail'])) for name in KEPT_BONES}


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


def rotation_between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    axis, cos = np.cross(a, b), float(a @ b)
    skew = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
    return np.eye(3) + skew + skew @ skew / (1 + cos)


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


def hang_forearms(positions, weights, skeleton, from_vertical):
    """Relaxed arms: below the elbow they hang almost straight down."""
    result = positions.copy()
    for side, sign in [('l', 1), ('r', -1)]:
        elbow, wrist = skeleton[f'lowerarm_{side}'][0].copy(), skeleton[f'hand_{side}'][0]
        forward = (wrist - elbow)[1] / np.linalg.norm(wrist - elbow)
        hanging = np.array([sign * math.sin(from_vertical), forward, -math.cos(from_vertical)])
        turn = rotation_between(wrist - elbow, hanging)
        share = weights[:, [KEPT_BONES.index(f'{bone}_{side}') for bone in ('lowerarm', 'hand')]].sum(axis=1)
        result += share[:, None] * ((positions - elbow) @ turn.T + elbow - positions)
        for bone in ('lowerarm', 'hand'):
            name = f'{bone}_{side}'
            skeleton[name] = tuple(turn @ (point - elbow) + elbow for point in skeleton[name])
        skeleton[f'upperarm_{side}'] = (skeleton[f'upperarm_{side}'][0], skeleton[f'lowerarm_{side}'][0])
    return result


def straight_trousers(positions, weights, skeleton, width):
    """Trouser legs that fall straight from the knee instead of following the calf."""
    result = positions.copy()
    for side in 'lr':
        knee, ankle = skeleton[f'calf_{side}'][0], skeleton[f'foot_{side}'][0]
        along = np.clip((knee[2] - positions[:, 2]) / (knee[2] - ankle[2]), 0, 1)
        axis = knee + np.outer(along, ankle - knee)
        share = weights[:, KEPT_BONES.index(f'calf_{side}')] * along * (width - 1)
        result[:, :2] += share[:, None] * (positions - axis)[:, :2]
    return result


def thicken_limbs(positions, weights, skeleton, factors):
    """Thicker arms and legs: every point moves away from the axis of its bone."""
    result = positions.copy()
    for part, factor in factors.items():
        for side in 'lr':
            start, end = skeleton[f'{part}_{side}']
            axis = (end - start) / np.linalg.norm(end - start)
            away = positions - start
            away = away - np.outer(away @ axis, axis)
            result += weights[:, [KEPT_BONES.index(f'{part}_{side}')]] * (factor - 1) * away
    return result


def close_legs(positions, weights, skeleton, from_vertical):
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


def neckline(point, skeleton):
    """Upper edge of a closed collar: higher at the back than in front."""
    neck = skeleton['neck_01'][0]
    front = np.clip((neck[1] + 0.05 - point[1]) / 0.13, 0, 1)
    return neck[2] + 0.05 - 0.045 * front


def zone_of_face(centre, bone, figure, skeleton):
    """Which piece of clothing covers a face of the body."""
    x, y, z = centre
    neck = skeleton['neck_01'][0]
    waist = skeleton['waist'][0][2]
    ankle = skeleton['foot_l'][0][2]
    if bone == 'head':
        head_low, head_top = skeleton['head'][0], skeleton['head'][1]
        height = head_top[2] - head_low[2]
        # The hairline climbs from the neck at the back to the forehead in front
        front = np.clip((head_low[1] + 0.035 - y) / 0.11, 0, 1)
        hairline = head_low[2] + height * (0.02 + 0.76 * front ** 0.8)
        if abs(x) > 0.062 and y > head_low[1] - 0.045:
            hairline = min(hairline, head_low[2] + height * 0.52)
        return HAIR if z > hairline else SKIN
    if bone.startswith(('foot', 'calf')) and z < ankle + (HEM if 'height' in figure else 0.035):
        return SHOES
    if bone.startswith(('thigh', 'calf')):
        return TROUSERS
    if bone.startswith('hand'):
        return SKIN
    if bone.startswith('lowerarm'):
        wrist = skeleton['hand_' + bone[-1]][0][2]
        return SHIRT if figure['sleeves'] == 'long' and z > wrist + 0.015 else SKIN
    if bone.startswith('upperarm'):
        elbow, shoulder = skeleton['lowerarm_' + bone[-1]][0][2], skeleton['upperarm_' + bone[-1]][0][2]
        end = {'short': 0.5, 'elbow': SHORT_SLEEVE, 'long': 2}[figure['sleeves']]
        return SHIRT if z > shoulder + end * (elbow - shoulder) else SKIN
    if 'height' in figure:  # a shirt with a collar, closed around the neck
        if z > neckline(centre, skeleton):
            return SKIN
    elif bone == 'neck_01' or z > neck[2] + 0.01:
        return SKIN
    return TROUSERS if z < waist else SHIRT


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


def dress(positions, faces, zones):
    """Clothes are the body itself: smoothed, so that no detail shows through, and pushed outwards."""
    result = positions.copy()
    zone_of_vertex = {}
    neighbours = {}
    for face, zone in zip(faces, zones):
        for i, vertex in enumerate(face):
            zone_of_vertex.setdefault(vertex, set()).add(zone)
            neighbours.setdefault(vertex, set()).update({face[i - 1], face[(i + 1) % len(face)]})
    for zone, rounds in SMOOTHING.items():
        inner = [v for v, used in zone_of_vertex.items() if used == {zone}]
        around = [list(neighbours[v]) for v in inner]
        for _ in range(rounds):
            moved = [result[near].mean(axis=0) for near in around]
            for vertex, place in zip(inner, moved):
                result[vertex] = 0.4 * result[vertex] + 0.6 * place
    normals = vertex_normals(result, faces)
    for vertex, used in zone_of_vertex.items():
        offset = max(OFFSETS[zone] for zone in used)
        result[vertex] += normals[vertex] * offset
    return result


def hair_fall(skeleton, length):
    """Hair below the cap: a curved sheet around the back and the sides of the head."""
    head_low, head_top = skeleton['head'][0], skeleton['head'][1]
    middle = np.array([0, head_low[1] + 0.005, head_low[2] + (head_top[2] - head_low[2]) * 0.62])
    bottom = head_low[2] - (0.17 if length == 'long' else 0.0)
    columns, rows = 20, 7
    points, uvs = [], []
    for row in range(rows):
        t = row / (rows - 1)
        z = middle[2] + (bottom - middle[2]) * t
        width = 0.093 + 0.018 * math.sin(math.pi * min(1, t * 1.3)) + (0.02 * t if length == 'long' else -0.012 * t * t)
        depth = 0.108 + (0.012 * t if length == 'long' else -0.01 * t)
        for column in range(columns):
            # From the left temple around the back to the right one
            angle = math.radians(-12 + 204 * column / (columns - 1))
            points.append([width * math.cos(angle), middle[1] + depth * math.sin(angle), z])
            uvs.append([column / (columns - 1), 1 - t])
    faces = []
    for row in range(rows - 1):
        for column in range(columns - 1):
            i = row * columns + column
            faces.append([i, i + columns, i + columns + 1, i + 1])
    return np.array(points), np.array(uvs), faces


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
    return np.array(points), np.array(uvs), faces


def straighten_neckline(positions, faces, zones, skeleton, has_collar):
    """The edge between shirt and neck follows one smooth line instead of the edges of the faces."""
    used = {}
    for face, zone in zip(faces, zones):
        for vertex in face:
            used.setdefault(vertex, set()).add(zone)
    neck = skeleton['neck_01'][0]
    for vertex, around in used.items():
        if around == {SKIN, SHIRT} and np.linalg.norm(positions[vertex] - neck) < 0.16:
            front = np.clip((neck[1] + 0.02 - positions[vertex][1]) / 0.1, 0, 1)
            positions[vertex][2] = (neckline(positions[vertex], skeleton) if has_collar
                                    else neck[2] + 0.012 - 0.034 * front)
    return positions


def straighten_hems(positions, faces, zones, skeleton):
    """Waist and trouser legs end in a level line instead of following the edges of the faces."""
    used = {}
    for face, zone in zip(faces, zones):
        for vertex in face:
            used.setdefault(vertex, set()).add(zone)
    for vertex, around in used.items():
        if around == {SHIRT, TROUSERS}:
            positions[vertex][2] = skeleton['waist'][0][2]
        elif around == {SHOES, TROUSERS}:
            positions[vertex][2] = skeleton['foot_l'][0][2] + HEM
    return positions


def ring_sheet(rings):
    """Rings of points, from the top down, as a closed band whose outer side is its front."""
    rows, columns = len(rings), len(rings[0])
    points = np.array(rings).reshape(-1, 3)
    uvs = np.array([[column / (columns - 1), row / (rows - 1)] for row in range(rows) for column in range(columns)])
    faces = []
    for row in range(rows - 1):
        for column in range(columns - 1):
            i = row * columns + column
            faces.append([i, i + columns, i + columns + 1, i + 1])
    return points, uvs, faces


def reach_around(angles, distances, wanted):
    """How far the body reaches in every direction, evened out."""
    apart = np.abs((angles[None] - wanted[:, None] + math.pi) % (2 * math.pi) - math.pi)
    reach = np.where(apart < 0.35, distances[None], 0).max(axis=1)
    reach = np.where(reach == 0, np.median(reach), reach)
    return (np.roll(reach, 1) + 2 * reach + np.roll(reach, -1)) / 4


def cuff(positions, weights, skeleton, side, bone, start, end):
    """A turned-up cuff around the arm, from one share of the bone to another."""
    child = {'upperarm': 'lowerarm', 'lowerarm': 'hand'}[bone]
    top, bottom = skeleton[f'{bone}_{side}'][0], skeleton[f'{child}_{side}'][0]
    axis = bottom - top
    length = np.linalg.norm(axis)
    axis = axis / length
    across = np.cross(axis, [0, 1, 0])
    across /= np.linalg.norm(across)
    third = np.cross(axis, across)
    along = (positions - top) @ axis / length
    near = (weights[:, [KEPT_BONES.index(f'{b}_{side}') for b in (bone, child)]].sum(axis=1) > 0.5)
    near &= (along > start + 0.04) & (along < end + 0.03)
    offset = positions[near] - top
    wanted = np.linspace(0, 2 * math.pi, TRIM_AROUND, endpoint=False)
    reach = reach_around(np.arctan2(offset @ third, offset @ across), np.hypot(offset @ third, offset @ across), wanted)
    wanted, reach = np.append(wanted, wanted[0]), np.append(reach, reach[0])
    ring = lambda share, more: [top + axis * length * share + (size + more) * (math.cos(a) * across + math.sin(a) * third)
                                for a, size in zip(wanted, reach)]
    return ring_sheet([ring(start, -0.02), ring(start, 0.004), ring(end, 0.006), ring(end + 0.01, 0.002), ring(end, -0.012)])


def shirt_collar(positions, faces, zones, skeleton):
    """A folded collar: up along the neck, over the edge and down onto the shirt, with two points in front."""
    zone_of = {vertex: zone for face, zone in zip(faces, zones) for vertex in face}
    body = np.array([v for v, zone in zone_of.items() if zone in (SKIN, SHIRT)])
    neck = skeleton['neck_01'][0]
    points = positions[body]
    edge = np.array([neckline(point, skeleton) for point in points])
    ring = points[(points[:, 2] > edge + 0.004) & (points[:, 2] < edge + 0.03) & (np.hypot(points[:, 0], points[:, 1] - neck[1]) < 0.12)]
    middle = np.array([0, (ring[:, 1].min() + ring[:, 1].max()) / 2])
    wanted = np.linspace(math.radians(5), math.radians(355), 2 * TRIM_AROUND)  # 0 is in front

    def sizes(chosen):
        return reach_around(np.arctan2(chosen[:, 0], middle[1] - chosen[:, 1]),
                            np.hypot(chosen[:, 0], chosen[:, 1] - middle[1]), wanted)

    def place(angle, size, z):
        return [size * math.sin(angle), middle[1] - size * math.cos(angle), z]

    upright = sizes(ring)
    rings = [[], [], [], []]
    for angle, size in zip(wanted, upright):
        line = neckline(place(angle, size, 0), skeleton)
        front = max(0, 1 - min(angle, 2 * math.pi - angle) / math.radians(50))
        low = line - 0.03 - 0.03 * front
        below = points[(points[:, 2] > low - 0.008) & (points[:, 2] < low + 0.025)]
        apart = np.abs((np.arctan2(below[:, 0], middle[1] - below[:, 1]) - angle + math.pi) % (2 * math.pi) - math.pi)
        reach = np.hypot(below[:, 0], below[:, 1] - middle[1])[apart < 0.25]
        # On the shoulders the shirt runs outwards, there the collar lies on it
        out = min(reach.max() if len(reach) else size, size + 0.03)
        rings[0].append(place(angle, size - 0.002, line))
        rings[1].append(place(angle, size + 0.005, line + 0.006))
        rings[2].append(place(angle, size + 0.01, line + 0.002))
        rings[3].append(place(angle, max(out, size) + 0.006, low))
    return ring_sheet(rings)


def outward(points, sheet, middle_of):
    """Turns the faces of a band so that they look away from its middle."""
    votes = 0
    for face in sheet:
        a, b, c = points[face[0]], points[face[1]], points[face[2]]
        votes += np.cross(b - a, c - a) @ (a - middle_of)
    return sheet if votes > 0 else [face[::-1] for face in sheet]


def trimmings(positions, faces, zones, weights, skeleton, figure):
    """Collar and cuffs of the player's figures, which also cover the edges of the shirt."""
    bone, start, end = ('lowerarm', 0.84, 0.95) if figure['sleeves'] == 'long' else ('upperarm', 0.66, 0.84)
    sheets = [shirt_collar(positions, faces, zones, skeleton)]
    sheets += [cuff(positions, weights, skeleton, side, bone, start, end) for side in 'lr']
    return [(points, uvs, outward(points, sheet, points.mean(axis=0)), TRIM, None) for points, uvs, sheet in sheets]


def nearest_weights(points, positions, weights, faces):
    """Sewn-on pieces move like the closest place of the body."""
    body = np.array(sorted({v for face in faces for v in face}))
    return np.array([weights[body[((positions[body] - point) ** 2).sum(axis=1).argmin()]] for point in points])


def free_square(uvs, faces_uv, size=0.125):
    """A part of the picture that no face uses, for the hair sheet."""
    used = np.zeros((64, 64), bool)
    for face in faces_uv:
        corners = uvs[face]
        low = np.clip((corners.min(axis=0) * 64).astype(int) - 1, 0, 63)
        high = np.clip((corners.max(axis=0) * 64).astype(int) + 1, 0, 63)
        used[low[1]:high[1] + 1, low[0]:high[0] + 1] = True
    cells = int(size * 64)
    for row in range(64 - cells):
        for column in range(64 - cells):
            if not used[row:row + cells, column:column + cells].any():
                return np.array([column, row]) / 64
    raise RuntimeError('no free place in the picture')


def scale_body(positions, body_vertices, figure):
    """Height and breadth of the player's figures. The arms move outwards without getting longer."""
    height = figure['height']
    positions = positions * height / positions[body_vertices, 2].max()
    head = np.clip((positions[:, 2] / height - 0.84) / 0.03, 0, 1)
    factor = figure['width'] + (figure['head_width'] - figure['width']) * head
    x = positions[:, 0]
    positions[:, 0] = np.sign(x) * (np.minimum(np.abs(x), SHOULDER) * factor + np.maximum(np.abs(x) - SHOULDER, 0))
    positions[:, 1] *= factor
    return positions


def fill_trunk(positions, faces, weights, skeleton, figure):
    """An even chest under the shirt, and the belly above the belt. The arms stay as they are."""
    result = positions.copy()
    height = figure['height']
    used = sorted({v for face in faces for v in face})
    arms = [i for i, bone in enumerate(KEPT_BONES) if bone.startswith(('upperarm', 'lowerarm', 'hand', 'clavicle'))]
    trunk = np.zeros(len(positions))
    trunk[used] = 1 - np.clip(weights[used][:, arms].sum(axis=1) * 1.5, 0, 1)
    middle = np.array([0, skeleton['spine_02'][0][1], 0])
    around = np.arctan2(positions[:, 0], middle[1] - positions[:, 1])
    radius = np.hypot(positions[:, 0], positions[:, 1] - middle[1])
    level = positions[:, 2] / height

    # Averaged by area, because the base body has many points on a few small places
    area = np.zeros(len(positions))
    for face in faces:
        a, b, c = positions[face[0]], positions[face[1]], positions[face[2]]
        area[face] += np.linalg.norm(np.cross(b - a, c - a))
    chest = [v for v in used if trunk[v] > 0.3 and 0.58 < level[v] < 0.82]
    place = np.stack([around[chest] * 0.15, positions[chest, 2]], axis=1)
    apart = ((place[:, None] - place[None]) ** 2).sum(axis=-1)
    share = np.exp(-apart / (2 * 0.035 ** 2)) * area[chest]
    even = (share @ radius[chest]) / share.sum(axis=1)
    fade = np.clip((0.79 - level[chest]) / 0.05, 0, 1) * np.clip((level[chest] - 0.6) / 0.03, 0, 1)
    fade *= np.clip(np.cos(around[chest]) * 3, 0, 1) * trunk[chest]
    radius[chest] += fade * (even - radius[chest])

    # Largest just above the belt: it fades slowly upwards and quickly below
    off = level - 0.625
    bulge = np.exp(-(off / np.where(off > 0, 0.11, 0.075)) ** 2) * trunk
    radius *= 1 + figure['girth'] * bulge
    radius += figure['belly'] * bulge * np.clip(np.cos(around), 0, 1)
    # The cloth falls a little over the belt
    above = positions[:, 2] - skeleton['waist'][0][2]
    radius += 0.02 * trunk * np.clip((above + 0.001) / 0.008, 0, 1) * np.exp(-(np.maximum(above, 0) / 0.06) ** 2)
    moved = trunk > 0
    result[moved, 0] = radius[moved] * np.sin(around[moved])
    result[moved, 1] = middle[1] - radius[moved] * np.cos(around[moved])
    return result


def assemble(figure):
    base, uvs, groups = read_obj()
    positions = morph(base, figure['gender'], figure['age'], figure.get('weight', 0.0))
    body = groups['body']
    eyes = groups['helper-l-eye'] + groups['helper-r-eye']
    ground = positions[sorted({v for face, _ in body for v in face}), 2].min()
    positions[:, 2] -= ground
    if 'height' in figure:
        positions = scale_body(positions, sorted({v for face, _ in body for v in face}), figure)
    skeleton = read_skeleton(positions, groups)
    weights = read_weights(len(positions))
    for side in 'lr':  # the eyes belong to the helpers and have no weights of their own
        used = sorted({v for face, _ in groups[f'helper-{side}-eye'] for v in face})
        weights[used] = 0
        weights[used, KEPT_BONES.index('head')] = 1
    arms = math.radians(figure['arms']) if 'arms' in figure else ARM_FROM_VERTICAL
    skeleton['waist'] = (skeleton['spine_01'][0] + [0, 0, 0.03 + figure.get('waist', 0.0)],) * 2
    positions = thicken_limbs(positions, weights, skeleton, figure.get('limbs', {}))
    if 'legs' in figure:
        positions = close_legs(positions, weights, skeleton, math.radians(figure['legs']))
    positions = lower_arms(positions, weights, skeleton, arms)
    if 'forearms' in figure:
        positions = hang_forearms(positions, weights, skeleton, math.radians(figure['forearms']))
        positions = straight_trousers(positions, weights, skeleton, 1.35)

    faces = [face for face, _ in body]
    faces_uv = [face_uv for _, face_uv in body]
    zones = []
    for face in faces:
        bone = KEPT_BONES[int(weights[face].sum(axis=0).argmax())]
        zones.append(zone_of_face(positions[face].mean(axis=0), bone, figure, skeleton))
    positions = dress(positions, faces, zones)
    if 'height' in figure:
        positions = fill_trunk(positions, faces, weights, skeleton, figure)
    positions = straighten_neckline(positions, faces, zones, skeleton, 'height' in figure)
    if 'height' in figure:
        positions = straighten_hems(positions, faces, zones, skeleton)
    # The bare feet inside the shoes are left out
    ankle = skeleton['foot_l'][0][2]
    feet = [i for i, (face, zone) in enumerate(zip(faces, zones))
            if zone == SHOES and positions[face][:, 2].mean() < ankle + 0.005]
    foot_vertices = {v for i in feet for v in faces[i]}
    faces = [face for i, face in enumerate(faces) if i not in set(feet)]
    faces_uv = [face_uv for i, face_uv in enumerate(faces_uv) if i not in set(feet)]
    zones = [zone for i, zone in enumerate(zones) if i not in set(feet)]
    for face, face_uv in eyes:
        faces.append(face)
        faces_uv.append(face_uv)
        zones.append(EYES)

    sheets = []
    for side, sign in [('l', 1), ('r', -1)]:
        bare = positions[[v for v in foot_vertices if positions[v][0] * sign > 0]]
        sheets.append((*shoe(bare), SHOES, f'foot_{side}'))
    if figure['hair'] != 'short':
        sheets.append((*hair_fall(skeleton, figure['hair']), HAIR, None))
    if 'height' in figure:
        sheets += trimmings(positions, faces, zones, weights, skeleton, figure)
    body_faces = list(faces)
    for points, sheet_uvs, sheet, zone, bone in sheets:
        corner = free_square(uvs, faces_uv, 0.125 if zone == HAIR else 0.0625)
        first_vertex, first_uv = len(positions), len(uvs)
        positions = np.vstack([positions, points])
        uvs = np.vstack([uvs, corner + sheet_uvs * (0.11 if zone == HAIR else 0.05) + 0.005])
        own = np.zeros((len(points), len(KEPT_BONES)))
        if bone:
            own[:, KEPT_BONES.index(bone)] = 1
        elif zone == TRIM:
            own = nearest_weights(points, positions[:first_vertex], weights, body_faces)
        else:  # long hair hangs from the head onto the shoulders
            falls = np.clip((skeleton['head'][0][2] + 0.02 - points[:, 2]) / 0.19, 0, 1) * 0.6
            own[:, KEPT_BONES.index('head')] = 1 - falls
            own[:, KEPT_BONES.index('spine_03')] = falls
        weights = np.vstack([weights, own])
        for face in sheet:
            faces.append([first_vertex + v for v in face])
            faces_uv.append([first_uv + v for v in face])
            zones.append(zone)
    return positions, uvs, weights, skeleton, faces, faces_uv, zones


# ---------------------------------------------------------------------------------------------------- picture

def colour(hex_text):
    return np.array([int(hex_text[i:i + 2], 16) for i in (1, 3, 5)], float)


def noise(points, scale):
    """Smooth value noise in space, -1 to 1."""
    p = points * scale
    base = np.floor(p).astype(np.int64)
    t = p - base
    t = t * t * (3 - 2 * t)

    def value(offset):
        q = base + offset
        h = (q[:, 0] * 73856093) ^ (q[:, 1] * 19349663) ^ (q[:, 2] * 83492791)
        return ((h * 2654435761) % 2003) / 1001.0 - 1

    result = np.zeros(len(points))
    for corner in range(8):
        offset = np.array([corner & 1, corner >> 1 & 1, corner >> 2 & 1])
        weight = np.prod(np.where(offset, t, 1 - t), axis=1)
        result += weight * value(offset)
    return result


def paint_pixels(points, normals, zones, look, skeleton, eye_centres):
    """Colour of every pixel from its place on the body: material, folds, seams, face and soft shading."""
    x, y, z = points[:, 0], points[:, 1], points[:, 2]
    rgb = np.zeros((len(points), 3))
    for zone, name in [(SKIN, 'skin'), (SHIRT, 'shirt'), (TROUSERS, 'trousers'), (SHOES, 'shoes'), (HAIR, 'hair')]:
        rgb[zones == zone] = colour(look[name])
    rgb[zones == EYES] = colour('#dcd6d0')
    rgb[zones == TRIM] = colour(look.get('collar', look['shirt']))
    shade = np.ones(len(points))
    cloth = (zones == SHIRT) | (zones == TROUSERS)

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

    waist = skeleton['waist'][0][2]
    if 'edelweiss' in look:
        paint_edelweiss(rgb, points, zones == SHIRT, skeleton)
    belt = cloth & (np.abs(z - waist) < (0.018 if 'belt' in look else 0.01))
    if 'belt' in look:  # below the shirt, and not on the arms that hang beside it
        belt = (zones == TROUSERS) & (z > waist - 0.034)
    rgb[belt] = colour(look.get('belt', '#25211f'))

    neck = skeleton['neck_01'][0]
    collar = (zones == SHIRT) & (np.linalg.norm(points - neck, axis=1) < 0.092) & (z > neck[2] - 0.045)
    if 'collar' not in look:
        shade[collar] *= 0.72
    hem = (zones == SHIRT) & (z < waist + 0.045) & (z > waist + 0.034)
    shade[hem] *= 0.8
    # Trousers: seam in the middle and between the legs
    seam = (zones == TROUSERS) & (np.abs(x) < 0.004) & (y < 0) & (z > waist - 0.2)
    shade[seam] *= 0.7
    sole = (zones == SHOES) & (z < 0.022)
    rgb[sole] = colour(look.get('sole', '#b9b3a8'))
    if 'collar' in look:
        paint_outfit(rgb, points, zones, look, skeleton, waist)

    hair = zones == HAIR
    shade[hair] += 0.22 * noise(points[hair] * [4, 4, 0.5], 60) + 0.1 * noise(points[hair], 25)
    skin = zones == SKIN
    shade[skin] += 0.03 * noise(points[skin], 90) + 0.02 * noise(points[skin], 420)

    # Face
    left, right = eye_centres
    eye_z, front = left[2], left[1]
    face = skin & (y < front + 0.03) & (z > eye_z - 0.13)
    for eye in (left, right):
        iris = (zones == EYES) & (np.hypot(x - eye[0], z - eye[2]) < 0.0062)
        rgb[iris] = colour(look.get('iris', '#4a3526'))
        rgb[(zones == EYES) & (np.hypot(x - eye[0], z - eye[2]) < 0.0027)] = colour('#15100d')
        lid = face & (np.abs(x - eye[0]) < 0.019) & (z > eye[2] + 0.004) & (z < eye[2] + 0.011)
        shade[lid] *= 0.72
        arch = eye[2] + 0.021 - 7 * (x - eye[0]) ** 2
        brow = face & (np.abs(x - eye[0]) < 0.027) & (np.abs(z - arch) < 0.0042)
        rgb[brow] = 0.55 * colour(look.get('brow', look['hair'])) + 0.45 * rgb[brow]
    mouth_z = eye_z - 0.068
    if 'moustache' in look:
        width = (x / 0.034) ** 2
        tache = face & (width + ((z - mouth_z - 0.017 + 0.006 * width) / 0.009) ** 2 < 1)
        rgb[tache] = colour(look['moustache']) * (0.9 + 0.2 * noise(points[tache], 600))[:, None]
    if 'stubble' in look:
        beard = face & (z < mouth_z + 0.016) & (y < front + 0.05)
        share = (0.3 + 0.2 * noise(points[beard], 520))[:, None]
        rgb[beard] = (1 - share) * rgb[beard] + share * colour(look['stubble'])
    lips = face & ((x / 0.026) ** 2 + ((z - mouth_z) / 0.0085) ** 2 < 1)
    rgb[lips] = 0.6 * rgb[lips] + 0.4 * colour('#9c4a45')
    line = face & (np.abs(x) < 0.023) & (np.abs(z - mouth_z) < 0.0013)
    shade[line] *= 0.65
    cheek = face & (np.abs(np.abs(x) - 0.045) < 0.018) & (np.abs(z - eye_z + 0.04) < 0.018)
    rgb[cheek, 0] *= 1.035

    # Soft light from above: surfaces that look down and places close to the ground are darker
    shade *= 0.86 + 0.14 * np.clip(normals[:, 2] + 0.7, 0, 1)
    shade *= 0.88 + 0.12 * np.clip(z / 0.9, 0, 1)
    return np.clip(rgb * shade[:, None], 0, 255)


def paint_edelweiss(rgb, points, shirt, skeleton):
    """Fine stripes and small white flowers, in rows that are shifted against each other."""
    x, y, z = points[:, 0], points[:, 1], points[:, 2]
    # Around the body, so that the pattern does not stretch at the sides
    around = np.arctan2(x, -y) * 0.15
    for side, sign in [('l', 1), ('r', -1)]:  # the sleeves have a pattern of their own
        shoulder, wrist = skeleton[f'upperarm_{side}'][0], skeleton[f'hand_{side}'][0]
        down = (shoulder[2] - z) / (shoulder[2] - wrist[2])
        axis = shoulder + np.outer(down, wrist - shoulder)
        sleeve = (x * sign > shoulder[0] * sign - 0.02) & (np.hypot(x - axis[:, 0], y - axis[:, 1]) < 0.1)
        around[sleeve] = (np.arctan2(x - axis[:, 0], axis[:, 1] - y) * 0.05)[sleeve]
    rgb[shirt & (np.mod(around, 0.011) < 0.0022)] = colour('#6d94c4')
    row = np.floor(z / 0.062)
    across = np.mod(around + 0.031 * np.mod(row, 2), 0.062) - 0.031
    up = z - (row + 0.5) * 0.062
    distance = np.hypot(across, up)
    petals = 0.0115 * (0.68 + 0.32 * np.abs(np.cos(3 * np.arctan2(up, across))))
    rgb[shirt & (distance < petals)] = colour('#f1efe6')
    rgb[shirt & (distance < 0.0034)] = colour('#d9b844')


def paint_outfit(rgb, points, zones, look, skeleton, waist):
    """Collar, cuffs, button strip, buckle, stripe on the shoes and the watch of the player's figures."""
    x, y, z = points[:, 0], points[:, 1], points[:, 2]
    shirt = zones == SHIRT
    neck = skeleton['neck_01'][0]
    strip = shirt & (np.abs(x) < 0.017) & (y < 0) & (z < neck[2] - 0.03)
    rgb[strip] = colour(look['placket'])
    rgb[strip & (np.abs(x) < 0.005) & (np.mod(z, 0.085) < 0.009)] = colour('#eee6d6')
    buckle = (zones == TROUSERS) & (z > waist - 0.033) & (np.abs(x) < 0.03) & (y < 0)
    rgb[buckle] = colour(look['buckle'])
    for side in 'lr':
        elbow, wrist = skeleton[f'lowerarm_{side}'][0], skeleton[f'hand_{side}'][0]
        along = wrist - elbow
        share = (points - elbow) @ along / (along @ along)
        arm = np.linalg.norm(points - elbow - np.outer(share, along), axis=1) < 0.09
        if side == 'r':  # the watch is on the right wrist
            band = arm & (share > 0.87) & (share < 0.97) & ((zones == SKIN) | shirt)
            rgb[band] = colour(look['watch'][0])
            rgb[band & (points[:, 0] < wrist[0] - 0.012) & (share > 0.88)] = colour(look['watch'][1])
    if 'stripe' in look:
        rgb[(zones == SHOES) & (z > 0.038) & (z < 0.055)] = colour(look['stripe'])


def cross(a, b):
    return a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]


def raster(positions, uvs, faces, faces_uv, zones):
    """Which place of the body every pixel of the picture shows."""
    size = PICTURE_PX
    normals = vertex_normals(positions, faces)
    point_of = np.zeros((size, size, 3))
    normal_of = np.zeros((size, size, 3))
    zone_of = np.full((size, size), -1)
    for face, face_uv, zone in zip(faces, faces_uv, zones):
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
            zone_of[rows, columns] = zone
    return point_of, normal_of, zone_of


def spread(image, filled, rounds=6):
    """Colours reach a few pixels beyond the edge of their part, so that no seam shows from far."""
    for _ in range(rounds):
        for shift, axis in [(1, 0), (-1, 0), (1, 1), (-1, 1)]:
            take = ~filled & np.roll(filled, shift, axis)
            image[take] = np.roll(image, shift, axis)[take]
            filled = filled | take
    return image


def paint(name, positions, uvs, faces, faces_uv, zones, skeleton, eye_centres):
    point_of, normal_of, zone_of = raster(positions, uvs, faces, faces_uv, zones)
    filled = zone_of >= 0
    for variant, look in LOOKS[name].items():
        image = np.zeros((PICTURE_PX, PICTURE_PX, 3))
        image[:] = colour(look['skin'])
        image[filled] = paint_pixels(point_of[filled], normal_of[filled], zone_of[filled], look, skeleton, eye_centres)
        image = spread(image, filled.copy())
        Image.fromarray(image.astype(np.uint8)).save(OUT / f'{name}-{variant}.webp', quality=82, method=6)


# ------------------------------------------------------------------------------------------------------ shape

def export(name, positions, uvs, weights, skeleton, faces, faces_uv):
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


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = [name for name in FIGURES if not ONLY or name in ONLY]
    for name in wanted:
        figure = FIGURES[name]
        positions, uvs, weights, skeleton, faces, faces_uv, zones = assemble(figure)
        _, _, groups = read_obj()
        eye_centres = [positions[sorted({v for face, _ in groups[f'helper-{s}-eye'] for v in face})].mean(axis=0)
                       for s in 'lr']
        paint(name, positions, uvs, faces, faces_uv, zones, skeleton, eye_centres)
        triangles, height = export(name, positions, uvs, weights, skeleton, faces, faces_uv)
        print(f'{name}: {triangles} triangles, {height:.2f} m')
        if 'height' in figure:
            # Where the game puts glasses and hair: glTF has y up and z to the front
            left, right = eye_centres
            print(f'  eyes: x {abs(left[0]):.4f}, y {left[2]:.4f}, z {-left[1]:.4f}')


main()
