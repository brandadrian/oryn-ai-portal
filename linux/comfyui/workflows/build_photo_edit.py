#!/usr/bin/env python3
"""Workflow "Foto bearbeiten": Qwen-Image-Edit 2511 (GGUF Q5_K_M, Lightning 4 Schritte).
Eigenes Foto laden, Änderung beschreiben; optional ein zweites Bild (z. B. Hintergrund), Knoten mit Strg+B aktivieren.
  python3 build_photo_edit.py http://127.0.0.1:8188   ->  foto-bearbeiten.json (UI) + foto-bearbeiten.api.json
"""
import json, sys, urllib.request
from pathlib import Path
from build_workflow import api, ui

HERE = Path(__file__).parent
PROMPT = ("Keep the person from image 1 exactly the same (face, hair, body). Change the clothes to a dark tailored suit "
          "and place them in front of a city skyline at sunset. Photorealistic, natural light.")

NODES = {
    1:  ("UnetLoaderGGUF", {"unet_name": "qwen-image-edit-2511-Q5_K_M.gguf"}, "Qwen-Image-Edit 2511", (0, 0)),
    2:  ("CLIPLoader", {"clip_name": "qwen_2.5_vl_7b_fp8_scaled.safetensors", "type": "qwen_image", "device": "default"}, None, (0, 120)),
    3:  ("VAELoader", {"vae_name": "qwen_image_vae.safetensors"}, None, (0, 280)),
    4:  ("LoadImage", {"image": "example.png"}, "Bild 1: dein Foto (hochladen)", (0, 400)),
    5:  ("LoadImage", {"image": "example.png"}, "Bild 2 (optional, Strg+B zum Aktivieren)", (0, 800)),
    6:  ("FluxKontextImageScale", {"image": (4, 0)}, None, (380, 400)),
    7:  ("ModelSamplingAuraFlow", {"model": (1, 0), "shift": 3.1}, None, (380, 0)),
    8:  ("CFGNorm", {"model": (7, 0), "strength": 1.0}, None, (380, 120)),
    9:  ("LoraLoaderModelOnly", {"model": (8, 0), "lora_name": "Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors", "strength_model": 1.0}, "Lightning 4 Schritte", (380, 240)),
    10: ("TextEncodeQwenImageEditPlus", {"clip": (2, 0), "prompt": PROMPT, "vae": (3, 0), "image1": (6, 0), "image2": (5, 0)}, "Was soll sich ändern? (Englisch)", (760, 0)),
    11: ("TextEncodeQwenImageEditPlus", {"clip": (2, 0), "prompt": "", "vae": (3, 0), "image1": (6, 0), "image2": (5, 0)}, "Negativ (leer lassen)", (760, 280)),
    12: ("FluxKontextMultiReferenceLatentMethod", {"conditioning": (10, 0), "reference_latents_method": "index_timestep_zero"}, None, (1140, 0)),
    13: ("FluxKontextMultiReferenceLatentMethod", {"conditioning": (11, 0), "reference_latents_method": "index_timestep_zero"}, None, (1140, 120)),
    14: ("VAEEncode", {"pixels": (6, 0), "vae": (3, 0)}, None, (760, 560)),
    15: ("KSampler", {"model": (9, 0), "seed": 1, "steps": 4, "cfg": 1.0, "sampler_name": "euler", "scheduler": "simple",
                      "positive": (12, 0), "negative": (13, 0), "latent_image": (14, 0), "denoise": 1.0}, None, (1140, 240)),
    16: ("VAEDecode", {"samples": (15, 0), "vae": (3, 0)}, None, (1500, 0)),
    17: ("SaveImage", {"images": (16, 0), "filename_prefix": "foto-edit/edit"}, None, (1500, 100)),
}

if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8188"
    info = json.load(urllib.request.urlopen(src.rstrip("/") + "/object_info")) if src.startswith("http") else json.load(open(src))
    # API-Format ohne Bild 2 (optional)
    a = api(NODES, skip={5})
    for k in ("10", "11"): a[k]["inputs"].pop("image2")
    (HERE / "foto-bearbeiten.api.json").write_text(json.dumps(a, indent=2, ensure_ascii=False) + "\n")
    w = ui(info, NODES, ds={"scale": 0.75, "offset": [420, 60]}, modes={5: 4},
           colors={10: ("#232", "#353"), 4: ("#223", "#335")})
    (HERE / "foto-bearbeiten.json").write_text(json.dumps(w, indent=2, ensure_ascii=False) + "\n")
    print("ok")
