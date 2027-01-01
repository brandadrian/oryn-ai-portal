#!/bin/sh
# Downloads the raw geodata for 2027 into material/2027 (not in Git, about 400 MB).
# Sources: swisstopo (free with attribution), City of St. Gallen (CC BY), see QUELLEN.md
set -e
cd "$(dirname "$0")/.."; mkdir -p material/2027; cd material/2027
G=https://data.geo.admin.ch
get() { [ -s "$2" ] || { curl -fsSL --retry 4 "$1" -o "$2.part" && mv "$2.part" "$2"; }; }
get $G/ch.swisstopo.swissbuildings3d_3_0/swissbuildings3d_3_0_2022_1075-33/swissbuildings3d_3_0_2022_1075-33_2056_5728.citygml.zip buildings.zip
for T in 2745-1253 2746-1253 2745-1254 2746-1254; do
  get $G/ch.swisstopo.swissalti3d/swissalti3d_2026_$T/swissalti3d_2026_${T}_2_2056_5728.xyz.zip terrain_$T.zip
done
for T in 2745-1254 2746-1254; do
  get $G/ch.swisstopo.swisssurface3d/swisssurface3d_2024_$T/swisssurface3d_2024_${T}_2056_5728.copc.laz points_$T.copc.laz
done
C=https://daten.stadt.sg.ch/api/explore/v2.1/catalog/datasets
get $C/offentliche-beleuchtung-stadt-stgallen/exports/geojson lights.geojson
get $C/brunnenkataster/exports/geojson fountains.geojson
ls -la
