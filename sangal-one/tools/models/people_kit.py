"""What the scripts for people share: bones, pieces of clothing, colours and noise."""

import numpy as np

KEPT_BONES = [
    'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head',
    'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l',
    'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r',
    'thigh_l', 'calf_l', 'foot_l',
    'thigh_r', 'calf_r', 'foot_r',
]

# What a face or a pixel of a figure shows. TRIM are collars and cuffs in a colour of their own, SECOND is the shirt
# below a jacket or the other stripe
SKIN, SHIRT, TROUSERS, SHOES, HAIR, EYES, HIDDEN, BODY, TRIM, SECOND, TIGHTS = range(11)

# The colours in which the pictures of passers-by are painted. The same values are in src/world/people/near-batch.ts
PAINTED = dict(skin='#c99478', hair='#7a5a42', top='#b4b4b4', second='#b4b4b4', bottom='#b4b4b4', shoes='#6b6b6b')
# Place of each part in the colour map. Parts that touch differ in one value only, so that no other part shows where
# the picture is blurred between them
PARTS = dict(skin=(0, 0, 0), hair=(0, 0, 1), top=(1, 0, 0), second=(1, 1, 0), bottom=(0, 1, 0), shoes=(0, 1, 1))


def rotation_between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    axis, cos = np.cross(a, b), float(a @ b)
    skew = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
    return np.eye(3) + skew + skew @ skew / (1 + cos)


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
