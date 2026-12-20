#!/usr/bin/env python3
"""Erzeugt den Wan-2.2-Workflow (14B T2V, GGUF, Lightning-LoRA 4 Schritte) in zwei Formaten:
  wan22-t2v-action.json      UI-Format: in ComfyUI öffnen/ziehen
  wan22-t2v-action.api.json  API-Format: für render.py / POST /prompt
Die Slot-Reihenfolge kommt aus /object_info einer laufenden ComfyUI-Instanz:
  python3 build_workflow.py http://127.0.0.1:8188
"""
import json, sys, urllib.request
from pathlib import Path

HERE = Path(__file__).parent
QUANT = "Q5_K_M"
PROMPT = ("Cinematic action shot: a muscular action hero in a torn black tactical shirt fights two attackers "
          "in a rain-soaked neon alley at night, fast punches and a spinning kick, dynamic handheld camera, "
          "his face clearly visible and lit by neon signs, splashing puddles, dramatic rim light, film grain, 35mm")
NEGATIVE = ("blurry, low quality, distorted face, deformed hands, extra limbs, static, watermark, text, subtitles, "
            "cartoon, oversaturated, jpeg artifacts, 色调艳丽，过曝，静态，细节模糊不清，字幕，最差质量，低质量，畸形的")

# id: (class, {input: value | (src_id, out_index)}, title, pos)
NODES = {
    1:  ("UnetLoaderGGUF", {"unet_name": f"Wan2.2-T2V-A14B-HighNoise-{QUANT}.gguf"}, "Wan 2.2 High Noise", (0, 0)),
    2:  ("UnetLoaderGGUF", {"unet_name": f"Wan2.2-T2V-A14B-LowNoise-{QUANT}.gguf"}, "Wan 2.2 Low Noise", (0, 140)),
    3:  ("LoraLoaderModelOnly", {"model": (1, 0), "lora_name": "wan2.2_t2v_lightx2v_4steps_lora_v1.1_high_noise.safetensors", "strength_model": 1.0}, "Lightning 4 Schritte (high)", (360, 0)),
    4:  ("LoraLoaderModelOnly", {"model": (2, 0), "lora_name": "wan2.2_t2v_lightx2v_4steps_lora_v1.1_low_noise.safetensors", "strength_model": 1.0}, "Lightning 4 Schritte (low)", (360, 140)),
    5:  ("ModelSamplingSD3", {"model": (3, 0), "shift": 5.0}, None, (720, 0)),
    6:  ("ModelSamplingSD3", {"model": (4, 0), "shift": 5.0}, None, (720, 140)),
    7:  ("CLIPLoader", {"clip_name": "umt5_xxl_fp8_e4m3fn_scaled.safetensors", "type": "wan", "device": "cpu"}, "Text-Encoder (CPU, spart 6,4 GB VRAM)", (0, 300)),
    8:  ("CLIPTextEncode", {"text": PROMPT, "clip": (7, 0)}, "Prompt (positiv)", (360, 300)),
    9:  ("CLIPTextEncode", {"text": NEGATIVE, "clip": (7, 0)}, "Prompt (negativ)", (360, 560)),
    10: ("VAELoader", {"vae_name": "wan_2.1_vae.safetensors"}, None, (0, 460)),
    # 832x480, 81 Frames = 5 s bei 16 fps
    11: ("EmptyHunyuanLatentVideo", {"width": 832, "height": 480, "length": 81, "batch_size": 1}, "Grösse und Länge", (0, 600)),
    12: ("KSamplerAdvanced", {"model": (5, 0), "add_noise": "enable", "noise_seed": 42, "steps": 4, "cfg": 1.0,
                              "sampler_name": "euler", "scheduler": "simple", "positive": (8, 0), "negative": (9, 0),
                              "latent_image": (11, 0), "start_at_step": 0, "end_at_step": 2,
                              "return_with_leftover_noise": "enable"}, "Sampler 1 (High Noise)", (1080, 0)),
    13: ("KSamplerAdvanced", {"model": (6, 0), "add_noise": "disable", "noise_seed": 0, "steps": 4, "cfg": 1.0,
                              "sampler_name": "euler", "scheduler": "simple", "positive": (8, 0), "negative": (9, 0),
                              "latent_image": (12, 0), "start_at_step": 2, "end_at_step": 10000,
                              "return_with_leftover_noise": "disable"}, "Sampler 2 (Low Noise)", (1420, 0)),
    14: ("VAEDecode", {"samples": (13, 0), "vae": (10, 0)}, None, (1760, 0)),
    15: ("CreateVideo", {"images": (14, 0), "fps": 16.0}, None, (1760, 120)),
    16: ("SaveVideo", {"video": (15, 0), "filename_prefix": "video/wan_action", "format": "auto", "codec": "auto"}, None, (1760, 420)),
}

def is_link(v): return isinstance(v, tuple)

def api(NODES=NODES, skip=()):
    out = {}
    for nid, (cls, inputs, title, _) in NODES.items():
        if nid in skip: continue
        out[str(nid)] = {"class_type": cls, "inputs": {k: ([str(v[0]), v[1]] if is_link(v) else v) for k, v in inputs.items()},
                         **({"_meta": {"title": title}} if title else {})}
    return out

def ui(info, NODES=NODES, ds=None, modes=None, colors=None):
    nodes, links, link_id = [], [], 0
    in_links = {}  # (nid, input) -> link id
    for nid, (cls, inputs, _, _) in NODES.items():
        for k, v in inputs.items():
            if is_link(v):
                link_id += 1
                in_links[(nid, k)] = link_id
                src = v[0]
                links.append([link_id, src, v[1], nid, None, info[NODES[src][0]]["output"][v[1]]])
    for nid, (cls, inputs, title, pos) in NODES.items():
        spec = info[cls]
        order = spec.get("input_order", {})
        all_in = {**spec["input"].get("required", {}), **spec["input"].get("optional", {})}
        names = order.get("required", []) + order.get("optional", [])
        node_inputs, widgets = [], []
        for slot_name in names:
            typ = all_in[slot_name][0]
            is_widget = isinstance(typ, list) or typ in ("INT", "FLOAT", "STRING", "BOOLEAN", "COMBO", "COMFY_DYNAMICCOMBO_V3")
            lid = in_links.get((nid, slot_name))
            if is_widget:
                if slot_name in inputs and not is_link(inputs[slot_name]):
                    widgets.append(inputs[slot_name])
                    if slot_name in ("noise_seed", "seed"): widgets.append("randomize" if nid == 12 or cls == "KSampler" else "fixed")
                    if cls == "LoadImage" and slot_name == "image": widgets.append("image")
                elif slot_name not in inputs:
                    d = all_in[slot_name][1].get("default") if len(all_in[slot_name]) > 1 else None
                    widgets.append(d if d is not None else (typ[0] if isinstance(typ, list) and typ else None))
                node_inputs.append({"name": slot_name, "type": "COMBO" if isinstance(typ, list) else typ,
                                    "widget": {"name": slot_name}, "link": None})
            else:
                node_inputs.append({"name": slot_name, "type": typ, "link": lid})
        outputs = [{"name": spec["output_name"][i], "type": t,
                    "links": [l[0] for l in links if l[1] == nid and l[2] == i]} for i, t in enumerate(spec["output"])]
        n = {"id": nid, "type": cls, "pos": list(pos), "size": [340, 100], "flags": {}, "order": 0, "mode": (modes or {}).get(nid, 0),
             "inputs": node_inputs, "outputs": outputs, "properties": {"Node name for S&R": cls}, "widgets_values": widgets}
        if title: n["title"] = title
        if cls in ("CLIPTextEncode", "TextEncodeQwenImageEditPlus"): n["size"] = [340, 220]
        if cls in ("LoadImage", "SaveImage"): n["size"] = [340, 360]
        if colors and nid in colors: n["color"], n["bgcolor"] = colors[nid]
        nodes.append(n)
    # target slot = index in the node's inputs list
    by_id = {n["id"]: n for n in nodes}
    for l in links:
        tgt = by_id[l[3]]
        l[4] = next(i for i, s in enumerate(tgt["inputs"]) if s.get("link") == l[0])
    for i, n in enumerate(sorted(nodes, key=lambda n: n["id"])): n["order"] = i
    return {"last_node_id": max(NODES), "last_link_id": link_id, "nodes": nodes, "links": links, "groups": [],
            "config": {},
            # beim Öffnen 75 % Zoom: darunter zeichnet ComfyUI Knoten ohne Text (sieht leer aus)
            "extra": {"ds": ds or {"scale": 0.75, "offset": [520, 120]}}, "version": 0.4}

if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8188"
    info = json.load(urllib.request.urlopen(src.rstrip("/") + "/object_info")) if src.startswith("http") else json.load(open(src))
    (HERE / "wan22-t2v-action.api.json").write_text(json.dumps(api(), indent=2, ensure_ascii=False) + "\n")
    (HERE / "wan22-t2v-action.json").write_text(json.dumps(ui(info), indent=2, ensure_ascii=False) + "\n")
    print("ok")
