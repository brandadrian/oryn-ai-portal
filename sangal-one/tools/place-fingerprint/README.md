# Fingerprint of the places, old against new

For stage 5 of plan-005: proves that a converted place draws exactly what the former script drew.

1. Keep a copy of the old state, for example `git worktree add /tmp/old <commit>` and link `node_modules` into its `sangal-one`.
2. Take the old fingerprint three times, the differences between them are noise (people, water, textures painted later):
   `node tools/place-fingerprint/fingerprint.mjs /tmp/old/sangal-one old1.txt 5199` (likewise old2.txt, old3.txt)
3. Take the new one: `node tools/place-fingerprint/fingerprint.mjs $PWD new.txt 5198`
4. Compare in the folder of the files: `python3 tools/place-fingerprint/cmp.py new.txt`. `differences 0` is the goal, details in real.txt.

The fingerprint covers the scene that setup() builds, QUARTER_HOUSES, the number of obstacles and hooks, the ground height on a grid, and the tiles listed in fingerprint.mjs built fresh in one go (groups, quarter kits, painted ground). It needs Chrome at /usr/bin/google-chrome and starts Vite with `--mode test`.
