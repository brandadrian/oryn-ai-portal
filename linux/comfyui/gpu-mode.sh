#!/usr/bin/env bash
# GPU-Modus umschalten: chat = radiance (Qwen4) auf beiden R9700, video = ComfyUI (Wan 2.2) auf Karte 0.
# Beides zusammen passt nicht in den VRAM, darum läuft immer nur eins.
#
#   gpu-mode.sh chat|video     umschalten
#   gpu-mode.sh status         aktuellen Modus anzeigen
#   gpu-mode.sh apply-request  von systemd (oryn-gpu-mode.path) aufgerufen, liest mode.request vom Model-Manager
#   gpu-mode.sh apply-saved    beim Login/Boot: zuletzt gewählten Modus wiederherstellen
set -euo pipefail

DIR="${GPU_MODE_DIR:-$HOME/.local/state/oryn/gpu-mode}"
RADIANCE="${RADIANCE_CONTAINER:-radiance-linux}"
RADIANCE_URL="${RADIANCE_URL:-http://172.17.0.1:11434/v1/models}"
COMFY_UNIT="${COMFY_UNIT:-comfyui.service}"
COMFY_URL="${COMFY_URL:-http://127.0.0.1:8188/system_stats}"
mkdir -p "$DIR"
STATUS="$DIR/mode.json" REQUEST="$DIR/mode.request" SAVED="$DIR/mode.saved"

write() { # write <mode> <state> <message>
  local tmp; tmp="$(mktemp "$DIR/.mode.XXXX")"
  printf '{"mode":"%s","state":"%s","message":"%s","at":"%s"}\n' "$1" "$2" "$3" "$(date -u +%FT%TZ)" > "$tmp"
  chmod 644 "$tmp"; mv "$tmp" "$STATUS"
}

current() {
  if systemctl --user is-active -q "$COMFY_UNIT"; then echo video
  elif [[ "$(docker inspect -f '{{.State.Running}}' "$RADIANCE" 2>/dev/null)" == true ]]; then echo chat
  else echo none; fi
}

wait_for() { # wait_for <url> <sekunden>
  local end=$((SECONDS + $2))
  while (( SECONDS < end )); do curl -fs -m 3 -o /dev/null "$1" && return 0; sleep 3; done
  return 1
}

to_video() {
  write video switching "Stoppe Qwen4 …"
  docker stop -t 60 "$RADIANCE" >/dev/null 2>&1 || true
  write video switching "Starte ComfyUI …"
  systemctl --user start "$COMFY_UNIT"
  if wait_for "$COMFY_URL" 180; then write video idle "ComfyUI bereit"
  else write video failed "ComfyUI startet nicht: journalctl --user -u $COMFY_UNIT"; return 1; fi
}

to_chat() {
  write chat switching "Stoppe ComfyUI …"
  systemctl --user stop "$COMFY_UNIT" || true
  write chat switching "Starte Qwen4 (lädt ~2 min) …"
  docker start "$RADIANCE" >/dev/null
  if wait_for "$RADIANCE_URL" 600; then write chat idle "Qwen4 bereit"
  else write chat failed "radiance antwortet nicht: docker logs $RADIANCE"; return 1; fi
}

switch() {
  local mode="$1"
  exec 9>"$DIR/.lock"; flock 9
  echo "$mode" > "$SAVED"
  if [[ "$(current)" == "$mode" ]] && [[ "$mode" == video ]] && wait_for "$COMFY_URL" 5; then write video idle "ComfyUI bereit"; return; fi
  if [[ "$(current)" == "$mode" ]] && [[ "$mode" == chat ]] && wait_for "$RADIANCE_URL" 5; then write chat idle "Qwen4 bereit"; return; fi
  case "$mode" in video) to_video ;; chat) to_chat ;; esac
}

case "${1:-status}" in
  chat|video) switch "$1" ;;
  apply-request)
    [[ -f "$REQUEST" ]] || exit 0
    mode="$(tr -dc a-z < "$REQUEST")"; rm -f "$REQUEST"
    [[ "$mode" == chat || "$mode" == video ]] || { write "$(current)" failed "Unbekannter Modus: $mode"; exit 1; }
    switch "$mode" ;;
  apply-saved) switch "$(cat "$SAVED" 2>/dev/null || echo chat)" ;;
  status) echo "Modus: $(current)"; cat "$STATUS" 2>/dev/null || true ;;
  *) echo "Aufruf: $0 chat|video|status" >&2; exit 2 ;;
esac
