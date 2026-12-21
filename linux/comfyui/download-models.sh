#!/usr/bin/env bash
# Lädt die Wan-2.2-Modelle (14B Text-to-Video, GGUF Q5_K_M + Lightning-LoRA 4 Schritte) für ComfyUI.
# Ziel: $MODELS_DIR (Standard ~/llm-linux/models/comfyui), ComfyUI findet sie über extra_model_paths.yaml.
set -euo pipefail
MODELS_DIR="${MODELS_DIR:-$HOME/llm-linux/models/comfyui}"
HF=https://huggingface.co
QUANT="${QUANT:-Q5_K_M}"

get() { # get <unterordner> <url>
  local dir="$MODELS_DIR/$1" name; name="$(basename "$2")"
  mkdir -p "$dir"
  if [[ -s "$dir/$name" ]] && [[ ! -e "$dir/$name.part" ]]; then echo "ok   $1/$name"; return; fi
  echo "lade $1/$name"
  curl -fL --retry 5 -C - -o "$dir/$name.part" "$2" && : > /dev/null
  mv "$dir/$name.part" "$dir/$name"
}

get unet         "$HF/QuantStack/Wan2.2-T2V-A14B-GGUF/resolve/main/HighNoise/Wan2.2-T2V-A14B-HighNoise-$QUANT.gguf"
get unet         "$HF/QuantStack/Wan2.2-T2V-A14B-GGUF/resolve/main/LowNoise/Wan2.2-T2V-A14B-LowNoise-$QUANT.gguf"
get text_encoders "$HF/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors"
get vae          "$HF/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/vae/wan_2.1_vae.safetensors"
get loras        "$HF/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/loras/wan2.2_t2v_lightx2v_4steps_lora_v1.1_high_noise.safetensors"
get loras        "$HF/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/loras/wan2.2_t2v_lightx2v_4steps_lora_v1.1_low_noise.safetensors"
echo "fertig: $MODELS_DIR"
