#!/usr/bin/env bash
# Startmenü-Eintrag "Qwen4 Chat": ComfyUI beenden und Qwen4 (radiance) wieder starten.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
notify-send "Qwen4" "ComfyUI wird beendet, Qwen4 startet (ca. 1 min) …" 2>/dev/null || true
"$HERE/gpu-mode.sh" chat && notify-send "Qwen4" "Chat ist wieder bereit" 2>/dev/null || true
