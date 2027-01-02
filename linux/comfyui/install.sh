#!/usr/bin/env bash
# Installiert ComfyUI (eigene venv, PyTorch für ROCm) + ComfyUI-GGUF, lädt die Wan-2.2-Modelle und richtet
# den GPU-Modus-Schalter ein (systemd-User-Units). Braucht kein sudo, fasst Ollama/radiance/Open WebUI nicht an.
#   ./install.sh            alles
#   SKIP_MODELS=1 ./install.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
COMFY_HOME="${COMFY_HOME:-$HOME/comfyui-wan}"
MODELS_DIR="${MODELS_DIR:-$HOME/llm-linux/models/comfyui}"
COMFY_REF="${COMFY_REF:-master}"
TORCH_INDEX="${TORCH_INDEX:-https://download.pytorch.org/whl/rocm7.1}"

mkdir -p "$COMFY_HOME" "$HOME/Videos/comfyui" "$HOME/.local/state/oryn/gpu-mode"
cd "$COMFY_HOME"

# 1) ComfyUI + venv
[[ -d ComfyUI/.git ]] || git clone https://github.com/comfyanonymous/ComfyUI.git
git -C ComfyUI fetch -q origin && git -C ComfyUI checkout -q "$COMFY_REF" && git -C ComfyUI pull -q --ff-only || true
[[ -x venv/bin/python ]] || python3 -m venv venv
venv/bin/pip install -q --upgrade pip
venv/bin/pip install -q torch torchvision torchaudio --index-url "$TORCH_INDEX"
venv/bin/pip install -q -r ComfyUI/requirements.txt

# 2) GGUF-Loader für die quantisierten Wan-Modelle
[[ -d ComfyUI/custom_nodes/ComfyUI-GGUF ]] || git clone -q https://github.com/city96/ComfyUI-GGUF.git ComfyUI/custom_nodes/ComfyUI-GGUF
venv/bin/pip install -q -r ComfyUI/custom_nodes/ComfyUI-GGUF/requirements.txt

# 3) Modellpfade (Modelle liegen bei den anderen Linux-Modellen, nicht im ComfyUI-Ordner)
cat > ComfyUI/extra_model_paths.yaml <<YAML
oryn:
  base_path: $MODELS_DIR
  diffusion_models: unet
  unet: unet
  text_encoders: text_encoders
  vae: vae
  loras: loras
YAML

# 4) Workflows in die ComfyUI-Bibliothek (Menü Workflow > Öffnen)
mkdir -p ComfyUI/user/default/workflows
cp "$HERE"/workflows/wan22-t2v-action.json ComfyUI/user/default/workflows/
cp "$HERE"/workflows/foto-bearbeiten.json "ComfyUI/user/default/workflows/Foto bearbeiten.json"

# 5) Modelle
[[ -n "${SKIP_MODELS:-}" ]] || MODELS_DIR="$MODELS_DIR" "$HERE/download-models.sh"
[[ -n "${SKIP_MODELS:-}" ]] || MODELS_DIR="$MODELS_DIR" "$HERE/download-models-edit.sh"

# 6) systemd-User-Units: comfyui.service (nur im Video-Modus aktiv), Schalter für den Model-Manager
mkdir -p "$HOME/.config/systemd/user"
cp "$HERE"/systemd/*.service "$HERE"/systemd/*.path "$HOME/.config/systemd/user/"
systemctl --user daemon-reload
systemctl --user enable --now oryn-gpu-mode.path
systemctl --user enable oryn-gpu-mode-boot.service
# User-Units auch ohne Anmeldung (nach Neustart) laufen lassen
loginctl enable-linger "$USER" 2>/dev/null || echo "Hinweis: 'sudo loginctl enable-linger $USER' ausführen, damit der Modus nach Neustart ohne Login wiederkommt."

# Startmenü: "ComfyUI (Video)" und "Qwen4 Chat"
mkdir -p "$HOME/.local/share/applications"
for app in "comfyui-start|ComfyUI (Video)|Video-Modus: Qwen4 stoppen, ComfyUI mit Wan 2.2 öffnen|applications-multimedia" \
           "comfyui-stop|Qwen4 Chat|Chat-Modus: ComfyUI beenden, Qwen4 wieder starten|user-available"; do
  IFS='|' read -r id name comment icon <<< "$app"
  cat > "$HOME/.local/share/applications/oryn-$id.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=$name
Comment=$comment
Exec=$HERE/$id.sh
Icon=$icon
Terminal=false
Categories=AudioVideo;
DESKTOP
done

[[ -f "$HOME/.local/state/oryn/gpu-mode/mode.json" ]] || "$HERE/gpu-mode.sh" status >/dev/null
echo "Fertig. Umschalten: $HERE/gpu-mode.sh video   (oder im Model-Manager)"
