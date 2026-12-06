#!/bin/bash
# Linux-Gegenstück zu backup-to-nas.ps1: sichert den Oryn-Stack aufs Synology-NAS.
# Ziel: //brandian/adrian/backup/oryn-linux/<yyyy-MM-dd_HHmm>/ (NAS per fstab-Automount unter /mnt/nas-backup)
# Inhalt: repo-*.tgz (inkl. .env, keys, monitoring/data, ohne node_modules), vol-<name>.tgz (Docker-Volumes).
# Container mit dem Volume werden kurz gestoppt (konsistente SQLite-DBs). Modelle werden nicht gesichert.
# Läuft per systemd-Timer oryn-backup.timer (täglich 03:00), einrichten mit linux/scripts/linux-host-setup.sh.
set -uo pipefail
NAS=${NAS:-/mnt/nas-backup}; FOLDER=${FOLDER:-backup/oryn-linux}; KEEP_DAYS=${KEEP_DAYS:-14}
STAGING=${STAGING:-/home/brand/llm-linux/backup-staging}
stamp=$(date +%Y-%m-%d_%H%M); work=$STAGING/$stamp; target=$NAS/$FOLDER
mkdir -p "$work" "$STAGING/logs"; log=$STAGING/logs/$stamp.log
L(){ echo "$(date +%H:%M:%S) $*" | tee -a "$log"; }
volumes=(openwebui_data openwebui_memory_chat waeb-operations_open-webui waeb-operations_memory-prod waeb-operations_memory-staging)
declare -A folders=([repo-oryn-ai-portal]=/home/brand/source/oryn-ai-portal [repo-oryn-gateway]=/home/brand/source/oryn-gateway)
failed=()
# Gestoppte Container auch bei Abbruch (Neustart, Kill) wieder starten
stopped=""; trap '[ -n "$stopped" ] && docker start $stopped >/dev/null 2>&1' EXIT
L "Start -> $target"
ls "$NAS" >/dev/null 2>&1 || { L "ABBRUCH: NAS nicht erreichbar ($NAS)"; exit 1; }
mkdir -p "$target" || { L "ABBRUCH: $target nicht anlegbar"; exit 1; }
for n in "${!folders[@]}"; do src=${folders[$n]}
  [ -d "$src" ] || { L "SKIP $n"; continue; }
  L "Ordner $n"; tar czf "$work/$n.tgz" --exclude=node_modules --exclude=oryn-ai-portal/monitoring/data -C "$(dirname "$src")" "$(basename "$src")" 2>>"$log" || { failed+=("$n"); L "FEHLER tar $n"; }
done
# monitoring/data gehört Container-Benutzern (Grafana/Loki) -> per root-Container packen
md=/home/brand/source/oryn-ai-portal/monitoring/data
if [ -d "$md" ]; then
  L "Monitoring-Daten"; docker run --rm -v "$md:/v:ro" -v "$work:/out" alpine:3.20 tar czf /out/monitoring-data.tgz -C /v . 2>>"$log" || { failed+=(monitoring-data); L "FEHLER monitoring-data"; }
fi
for v in "${volumes[@]}"; do
  docker volume inspect "$v" >/dev/null 2>&1 || { L "SKIP Volume $v (fehlt)"; continue; }
  running=$(docker ps -q --filter "volume=$v")
  [ -n "$running" ] && { L "Stoppe Container für $v"; stopped="$running"; docker stop $running >/dev/null; }
  L "Volume $v"; docker run --rm -v "$v:/v:ro" -v "$work:/out" alpine:3.20 tar czf "/out/vol-$v.tgz" -C /v . 2>>"$log" || { failed+=("$v"); L "FEHLER Volume $v"; }
  [ -n "$running" ] && { docker start $running >/dev/null; stopped=""; L "Container wieder gestartet"; }
done
L "Kopiere aufs NAS"
cp -r "$work" "$target/$stamp" 2>>"$log" || { L "ABBRUCH: Kopieren fehlgeschlagen"; exit 1; }
L "Rotation: älter als $KEEP_DAYS Tage löschen"
find "$target" -mindepth 1 -maxdepth 1 -type d -regextype posix-extended -regex '.*/[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{4}' -mtime +$KEEP_DAYS -print -exec rm -rf {} + | sed 's/^/  entferne /' | tee -a "$log"
rm -rf "$work"; find "$STAGING/logs" -type f -mtime +60 -delete
mkdir -p "$target/logs" && cp "$log" "$target/logs/" 2>/dev/null
if [ ${#failed[@]} -gt 0 ]; then L "FERTIG mit Fehlern: ${failed[*]}"; exit 2; fi
L "FERTIG ok"
