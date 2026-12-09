#!/usr/bin/env bash
# Startmenü-Eintrag "ComfyUI (Video)": schaltet in den Video-Modus (Qwen4 aus) und öffnet ComfyUI im Browser.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
notify-send "ComfyUI" "Schalte in den Video-Modus, Qwen4 wird gestoppt …" 2>/dev/null || true
if "$HERE/gpu-mode.sh" video; then xdg-open http://localhost:8188
else notify-send "ComfyUI" "Start fehlgeschlagen: journalctl --user -u comfyui" 2>/dev/null || true; fi
