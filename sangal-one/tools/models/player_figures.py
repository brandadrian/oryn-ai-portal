"""Saba and Ueli, the figures of the player (FR-125): build, clothes and colours, used by build_people.py.

Glasses, moustache, toothpick and curls are added by the game (src/world/people/player).
"""

import math

import numpy as np

from people_kit import KEPT_BONES, SHIRT, SHOES, SKIN, TRIM, TROUSERS, colour, rotation_between

# Half the breadth from shoulder to shoulder before the figure is made broader
SHOULDER = 0.17
TRIM_AROUND = 40
BELT_M = 0.034
FACE = {'mouth/mouth-angles-up': 0.6, 'eyebrows/eyebrows-trans-up': 0.5}

# weight: -1 (thinnest) to 1 (heaviest). Angles in degrees from the vertical. cuff: end of the sleeve as a
# share of the upper arm. waist: metres that the trousers sit lower than on the base body
PLAYERS = {
    'saba': {'gender': 'male', 'age': 'young', 'hair': 'short', 'sleeves': 'short', 'hairline': 'usual',
             'volume': 0.013, 'face': FACE, 'collar_drop': -0.016, 'neck': 0.08, 'hem': 0.014,
             'height': 1.75, 'weight': 1.0, 'width': 1.16, 'head_width': 1.1, 'girth': 0.2, 'belly': 0.085,
             'arms': 15, 'forearms': 3, 'legs': 0, 'cuff': 0.84, 'waist': -0.075,
             'limbs': {'thigh': 1.12, 'calf': 1.15, 'upperarm': 1.15, 'lowerarm': 1.12}},
    'ueli': {'gender': 'male', 'age': 'young', 'hair': 'short', 'sleeves': 'long', 'hairline': 'high',
             'volume': 0.01, 'face': FACE, 'collar_drop': -0.016, 'neck': 0.072, 'hem': 0.014,
             'height': 1.88, 'weight': -0.35, 'width': 1.03, 'head_width': 1.0, 'girth': 0.13, 'belly': 0.012,
             'arms': 8, 'forearms': 2, 'legs': 0, 'waist': -0.05,
             'limbs': {'thigh': 1.08, 'calf': 1.15}},
}

PLAYER_LOOKS = {
    'saba': {
        'player': dict(skin='#d29a78', hair='#3c3b3d', shirt='#7d2430', trousers='#2f3b52', shoes='#e9e6df',
                       brow_hair='#332e2c', brow_half=0.0055, eyes='#4a3321', collar='#e9dfd2', placket='#6c1c27',
                       belt='#1c1a19', buckle='#b08d45', sole='#ffffff', stripe='#7d2430',
                       stubble='#80746c', watch=('#c9ced2', '#1f2a33')),
    },
    'ueli': {
        'player': dict(skin='#e2aa86', hair='#2b2320', shirt='#3f6fa8', trousers='#6a5a44', shoes='#5b3d28',
                       brow_half=0.0048, eyes='#3d5a63', collar='#7ba3d0', placket='#35609a',
                       belt='#4b2f1d', buckle='#b08d45', sole='#2b211b', edelweiss=True,
                       watch=('#3a2a1e', '#f1ead8')),
    },
}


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


def fill_trunk(positions, faces, weights, skeleton, figure, waist):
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
    above = positions[:, 2] - waist
    fall = np.clip((above + 0.001) / 0.008, 0, 1) * np.exp(-(np.maximum(above, 0) / 0.06) ** 2)
    radius += 0.02 * trunk * fall
    moved = trunk > 0
    result[moved, 0] = radius[moved] * np.sin(around[moved])
    result[moved, 1] = middle[1] - radius[moved] * np.cos(around[moved])
    return result


def ring_sheet(rings):
    """Rings of points, from the top down, as a closed band whose outer side is its front."""
    rows, columns = len(rings), len(rings[0])
    points = np.array(rings).reshape(-1, 3)
    uvs = np.array([[column / (columns - 1), row / (rows - 1)]
                    for row in range(rows) for column in range(columns)])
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


def shirt_collar(positions, skeleton, known_arm, edge_at):
    """A folded collar: up along the neck, over the edge and down onto the shirt, with two points in front."""
    neck = skeleton['neck_01'][0]
    points = positions[(known_arm < 0.5) & (np.abs(positions[:, 2] - neck[2]) < 0.15)]
    edge = edge_at(points[:, 1])
    close = np.hypot(points[:, 0], points[:, 1] - neck[1]) < 0.12
    ring = points[(points[:, 2] > edge + 0.004) & (points[:, 2] < edge + 0.03) & close]
    middle = np.array([0, (ring[:, 1].min() + ring[:, 1].max()) / 2])
    wanted = np.linspace(math.radians(5), math.radians(355), TRIM_AROUND)  # 0 is in front

    def sizes(chosen):
        return reach_around(np.arctan2(chosen[:, 0], middle[1] - chosen[:, 1]),
                            np.hypot(chosen[:, 0], chosen[:, 1] - middle[1]), wanted)

    def place(angle, size, z):
        return [size * math.sin(angle), middle[1] - size * math.cos(angle), z]

    upright = sizes(ring)
    rings = [[], [], [], []]
    for angle, size in zip(wanted, upright):
        line = edge_at(place(angle, size, 0)[1])
        front = max(0, 1 - min(angle, 2 * math.pi - angle) / math.radians(50))
        low = line - 0.03 - 0.03 * front
        below = points[(points[:, 2] > low - 0.008) & (points[:, 2] < low + 0.025)]
        towards = np.arctan2(below[:, 0], middle[1] - below[:, 1])
        apart = np.abs((towards - angle + math.pi) % (2 * math.pi) - math.pi)
        reach = np.hypot(below[:, 0], below[:, 1] - middle[1])[apart < 0.25]
        # On the shoulders the shirt runs outwards, there the collar lies on it
        out = min(reach.max() if len(reach) else size, size + 0.03)
        rings[0].append(place(angle, size - 0.002, line))
        rings[1].append(place(angle, size + 0.005, line + 0.006))
        rings[2].append(place(angle, size + 0.01, line + 0.002))
        rings[3].append(place(angle, max(out, size) + 0.006, low))
    return ring_sheet(rings)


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


def paint_outfit(rgb, points, zones, look, skeleton, waist, torso):
    """Collar, cuffs, button strip, buckle, stripe on the shoes and the watch of the player's figures."""
    x, y, z = points[:, 0], points[:, 1], points[:, 2]
    shirt = zones == SHIRT
    rgb[(zones == TROUSERS) & torso & (z > waist - BELT_M)] = colour(look['belt'])
    neck = skeleton['neck_01'][0]
    strip = shirt & (np.abs(x) < 0.017) & (y < 0) & (z < neck[2] - 0.03)
    rgb[strip] = colour(look['placket'])
    rgb[strip & (np.abs(x) < 0.005) & (np.mod(z, 0.085) < 0.009)] = colour('#eee6d6')
    buckle = (zones == TROUSERS) & (z > waist - BELT_M) & (np.abs(x) < 0.03) & (y < 0)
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
