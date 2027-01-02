# Architecture Decision Records

Architecture Decision Records (ADRs) document significant decisions of the system: the context, the decision, and its consequences.

## Index

| # | Title | Status |
|---|---|---|
| [0001](0001-three-js-as-the-3d-library.md) | Three.js as the 3D library | Accepted |
| [0002](0002-strict-typescript-es-modules-and-vite.md) | Strict TypeScript, ES modules and Vite | Accepted |
| [0003](0003-layers-with-checked-dependencies.md) | Layers with checked dependencies | Accepted |
| [0004](0004-no-framework-for-the-user-interface.md) | No framework for the user interface | Accepted |
| [0005](0005-content-as-json-with-types.md) | Content as JSON with types | Accepted |
| [0006](0006-city-from-open-survey-data-and-openstreetmap.md) | City from open survey data and OpenStreetMap | Accepted |
| [0007](0007-static-files-without-an-own-server-program.md) | Static files without an own server program | Accepted |
| [0008](0008-generated-first-landmarks-by-hand.md) | Generated first, landmarks by hand | Accepted |
| [0009](0009-three-quality-levels-in-one-place.md) | Three quality levels in one place | Accepted |
| [0010](0010-facade-kit-instead-of-photo-textures.md) | Facade kit instead of photo textures | Accepted |
| [0011](0011-city-loaded-in-tiles-around-the-player.md) | City loaded in tiles around the player | Accepted |
| [0012](0012-same-code-for-2027-and-1910.md) | Same code for 2027 and 1910 | Accepted |
| [0013](0013-one-measured-city-simplified-city-removed.md) | One measured city, simplified city removed | Accepted |
| [0014](0014-prepared-map-data-in-git.md) | Prepared map data in Git | Accepted |
| [0015](0015-real-names-of-shops-and-brands.md) | Real names of shops and brands | Accepted |
| [0016](0016-own-sounds-and-prepared-voices.md) | Own sounds and prepared voices | Accepted |
| [0017](0017-local-model-for-small-checkable-tasks.md) | Local model for small, checkable tasks | Accepted |
| [0018](0018-spec-driven-development.md) | Spec-driven development | Accepted |
| [0019](0019-browser-tests-as-scripts.md) | Browser tests as scripts with short output | Accepted |
| [0020](0020-one-module-per-year.md) | One module per year | Accepted |
| [0021](0021-models-with-picture-textures.md) | Models with picture textures | Accepted |
| [0022](0022-recorded-ambient-sounds.md) | Recorded ambient sounds | Proposed |

## Creating a new ADR

1. Copy an existing file to `NNNN-short-title.md` with the next zero-padded number.
2. Fill in all sections with verified facts only. Alternatives belong briefly in the context.
3. Add a row to the index above.
4. When a decision is replaced, set the old ADR to `Deprecated` and link the new one.
