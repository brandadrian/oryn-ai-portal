#!/bin/sh
# Downloads the raw geodata for the city from St. Fiden to Winkeln into material/2027 (not in Git, about 250 MB).
# Run tools/fetch_2027.sh first. Sources: swisstopo (free with attribution), OpenStreetMap (ODbL), see QUELLEN.md
set -e
cd "$(dirname "$0")/.."; mkdir -p material/2027; cd material/2027
G=https://data.geo.admin.ch
get() { [ -s "$2" ] || { curl -fsSL --retry 4 "$1" -o "$2.part" && mv "$2.part" "$2"; }; }
for T in 1074-44 1075-32 1075-34 1094-22 1095-11 1095-12; do
  get $G/ch.swisstopo.swissbuildings3d_3_0/swissbuildings3d_3_0_2022_$T/swissbuildings3d_3_0_2022_${T}_2056_5728.citygml.zip buildings_$T.zip
done
for E in 2739 2740 2741 2742 2743 2744 2745 2746 2747 2748; do for N in 1251 1252 1253 1254 1255 1256 1257; do
  get $G/ch.swisstopo.swissalti3d/swissalti3d_2026_$E-$N/swissalti3d_2026_$E-${N}_2_2056_5728.xyz.zip terrain_$E-$N.zip || echo "no terrain $E-$N"
done; done
# Streets, areas, building names and uses. One request for the whole area, with geometry.
BOX=47.392,9.285,47.450,9.412
[ -s osm_city.json ] || { curl -fsS --retry 4 -A sangal-one-data-preparation https://overpass-api.de/api/interpreter --data-urlencode "data=[out:json][timeout:280][maxsize:900000000];(way[building]($BOX);relation[building]($BOX);way[highway]($BOX);way[railway]($BOX);way[waterway]($BOX);way[landuse]($BOX);relation[landuse]($BOX);way[natural]($BOX);relation[natural]($BOX);way[leisure]($BOX);relation[leisure]($BOX);way[amenity=parking]($BOX);node[place]($BOX);node[natural=tree]($BOX);node[shop]($BOX);node[amenity]($BOX);node[tourism]($BOX););out geom;" -o osm_city.json.part && mv osm_city.json.part osm_city.json; }
ls -la | tail -n +2 | awk '{s+=$5} END {print s/1e6 " MB"}'
