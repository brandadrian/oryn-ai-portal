# 0021 - Models with picture textures

## Status
Accepted

## Date
2027-01-02

## Author
Adrian, written by Claude

## Context
Vehicles and figures are built from coloured shapes in the program. They look plain, and every new one needs program code. Adrian wants nicer details that are easy to add, mainly with pictures ([FR-089](../software-requirements-specification.md#proposed-fr-089)).

Alternatives:
- **More shapes in code:** No new technique, but every detail is more code and more triangles.
- **Pictures on the shapes in code:** Smaller step, but the place of every picture is tied to program code.
- **Ready-made 3D models:** Quick, but the vehicle types of St. Gallen were not looked for in free libraries in detail, and each file needs its licence.

## Decision
Shape and picture are two files. The shape is a glTF model (`.glb`) made by a Blender script in `tools/models/`, loaded with the `GLTFLoader` of Three.js. The picture is one image per look, laid out after a template. A content entry per year names both. People use a CC0 base body with a skeleton, from [Quaternius](https://quaternius.com/packs/universalbasecharacters.html) or [MakeHuman](https://static.makehumancommunity.org/about/license.html); the sample shows which one gives real proportions. Only assets marked CC0 are taken. Adobe Mixamo is not used, because its raw files may not be passed on and the repository is public.

This extends [ADR 0010](0010-facade-kit-instead-of-photo-textures.md): own, self-made and CC0 pictures are allowed on models. Facades stay as they are.

## Consequences
- Positive: A new look is a picture and an entry. Rounded shapes and fine details cost few triangles.
- Known cost or risk: Pictures need memory on the graphics card and make the download larger. Figures with joints cannot be drawn in one go like the crowd of today, so only a few near figures can have them. Blender is a new tool in the build of the models.
- Follow-up: Measure the sample square on PC and phone before more models are made.
