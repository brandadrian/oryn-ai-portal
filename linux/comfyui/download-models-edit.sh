#!/usr/bin/env bash
# Lädt Qwen-Image-Edit 2511 (GGUF Q5_K_M + Lightning-LoRA 4 Schritte) für den Workflow "Foto bearbeiten".
set -euo pipefail
MODELS_DIR="${MODELS_DIR:-$HOME/llm-linux/models/comfyui}"
HF=https://huggingface.co
QUANT="${QUANT:-Q5_K_M}"
get() {
  local dir="$MODELS_DIR/$1" name; name="$(basename "$2")"
  mkdir -p "$dir"
  if [[ -s "$dir/$name" ]]; then echo "ok   $1/$name"; return; fi
  echo "lade $1/$name"
  curl -fL --retry 5 -C - -o "$dir/$name.part" "$2"
  mv "$dir/$name.part" "$dir/$name"
}
get unet          "$HF/unsloth/Qwen-Image-Edit-2511-GGUF/resolve/main/qwen-image-edit-2511-$QUANT.gguf"
get text_encoders "$HF/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/text_encoders/qwen_2.5_vl_7b_fp8_scaled.safetensors"
get vae           "$HF/Comfy-Org/Qwen-Image_ComfyUI/resolve/main/split_files/vae/qwen_image_vae.safetensors"
get loras         "$HF/lightx2v/Qwen-Image-Edit-2511-Lightning/resolve/main/Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors"
echo "fertig: $MODELS_DIR"
