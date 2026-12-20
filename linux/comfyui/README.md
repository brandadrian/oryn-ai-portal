# ComfyUI + Wan 2.2 (Video) unter Linux

Kurze Videoclips (ca. 5 s) aus Text erzeugen, z. B. als Ausgangsmaterial für FaceFusion.
ComfyUI läuft nativ in einer eigenen venv (ROCm-PyTorch) auf **Karte 0** (R9700), Modell **Wan 2.2 14B Text-to-Video**
als GGUF (Q5_K_M) mit der Lightning-LoRA (4 Schritte statt 20–40).

## GPU-Modus: Chat oder Video

radiance (Qwen4) belegt auf beiden R9700 rund 27 von 32 GB, Wan 2.2 braucht eine ganze Karte. Darum läuft immer nur eins:

| Modus | Läuft | Aus |
|---|---|---|
| `chat` (Standard) | radiance-linux (Qwen4, chat.oryn, API) | ComfyUI |
| `video` | ComfyUI http://brand-ubuntu:8188 | radiance, **Chat und API sind offline** |

Umschalten:

- **Model-Manager** (https://management.oryn.brandadrian.com bzw. https://management.localhost): Abschnitt „GPU-Modus“,
  Knopf Chat / Video, im Video-Modus erscheint „ComfyUI öffnen“.
- **Startmenü** (Super-Taste, „ComfyUI“ tippen): „ComfyUI (Video)“ schaltet um und öffnet den Browser,
  „Qwen4 Chat“ schaltet zurück. ComfyUI ist keine eigene App, sondern eine Webseite.
- **Terminal:** `linux/comfyui/gpu-mode.sh video` bzw. `… chat`, Status mit `… status`.

Ablauf: Der Model-Manager schreibt `mode.request` nach `~/.local/state/oryn/gpu-mode/` (Bind-Mount `/gpumode`).
Die systemd-User-Unit `oryn-gpu-mode.path` startet `gpu-mode.sh apply-request`, das radiance stoppt bzw. startet,
`comfyui.service` steuert und `mode.json` schreibt (der Model-Manager zeigt daraus den Status).
Video → Chat dauert ca. 2 min (radiance lädt das Modell neu). Der zuletzt gewählte Modus steht in `mode.saved`
und wird nach einem Neustart von `oryn-gpu-mode-boot.service` wiederhergestellt (Linger ist an).

```mermaid
flowchart LR
    ui[Model-Manager<br/>Knopf Chat/Video] -- mode.request --> path[oryn-gpu-mode.path]
    path --> sh[gpu-mode.sh]
    sh -- docker stop/start --> rad[radiance-linux<br/>beide Karten]
    sh -- systemctl --user --> comfy[comfyui.service<br/>Karte 0, :8188]
    sh -- mode.json --> ui
```

## Einrichten

```bash
linux/comfyui/install.sh          # ComfyUI + venv + ComfyUI-GGUF, Modelle (~30 GB), systemd-Units
```

| Was | Wo |
|---|---|
| ComfyUI + venv (Python 3.14, torch 2.13+rocm7.1) | `~/comfyui-wan/` |
| Modelle | `~/llm-linux/models/comfyui/{unet,loras,text_encoders,vae}` (über `extra_model_paths.yaml`) |
| Fertige Videos | `~/Videos/comfyui/video/` |
| Units | `~/.config/systemd/user/` (Quelle: `systemd/`) |
| Logs | `journalctl --user -u comfyui -f`, `journalctl --user -u oryn-gpu-mode` |

Model-Manager unter Linux (ohne Ollama, nur GPU-Modus):

```bash
cd model-manager && docker compose -f docker-compose.linux.yml up -d --build
```

Modelle (`download-models.sh`, `QUANT=Q6_K` für etwas mehr Qualität, +2,4 GB):

| Datei | Größe |
|---|---|
| `Wan2.2-T2V-A14B-HighNoise-Q5_K_M.gguf`, `…-LowNoise-Q5_K_M.gguf` (QuantStack) | je 10,8 GB |
| `wan2.2_t2v_lightx2v_4steps_lora_v1.1_{high,low}_noise.safetensors` | je 1,2 GB |
| `umt5_xxl_fp8_e4m3fn_scaled.safetensors` (Text-Encoder) | 6,7 GB |
| `wan_2.1_vae.safetensors` | 0,25 GB |

## Workflow

`workflows/wan22-t2v-action.json` liegt nach der Installation in ComfyUI in der linken Leiste unter **Workflows**
(oder Datei ins Fenster ziehen). Nur den grünen Prompt ändern und **Ausführen** drücken.

- 832×480, 81 Frames = 5 s bei 16 fps, Seed zufällig. 720p (1280×720) geht, dauert etwa 2,5× so lange.
- Zwei Sampler: High Noise (Schritt 0–2, Bewegung/Komposition), Low Noise (2–4, Details). cfg 1, weil die LoRA destilliert ist.
- Neu erzeugen: `python3 workflows/build_workflow.py http://127.0.0.1:8188` (UI- und API-Format).

Ohne Browser:

```bash
linux/comfyui/render.py "Cinematic action shot: …" --seed 7
```

### Prompt-Tipps für FaceFusion

Ein Held, Gesicht gut sichtbar und eher frontal, wenig Motion Blur. Beispiel:

> Cinematic action shot: a muscular action hero in a torn black tactical shirt fights two attackers in a rain-soaked
> neon alley at night, fast punches and a spinning kick, dynamic handheld camera, his face clearly visible and lit by
> neon signs, splashing puddles, dramatic rim light, film grain, 35mm

## Workflow „Foto bearbeiten“ (Qwen-Image-Edit 2511)

Ein bestehendes Foto einer Person verändern: Kleidung, Hintergrund, Pose, Licht. Gesicht und Person bleiben erhalten.
Modelle: `download-models-edit.sh` (GGUF Q5_K_M 15,4 GB, Text-Encoder Qwen2.5-VL 7B fp8 9,4 GB, VAE, Lightning-LoRA 4 Schritte).

1. In ComfyUI links **Workflows → Foto bearbeiten**.
2. Im blauen Knoten „Bild 1“ auf *choose file to upload* klicken und dein Foto wählen.
3. Im grünen Knoten beschreiben, was sich ändern soll (Englisch), z. B. *Keep the person from image 1 exactly the same.
   Change the clothes to a dark suit and place them in front of a city skyline at sunset.*
4. **Run**. Ergebnis in `~/Videos/comfyui/foto-edit/`, ca. 30–60 s.

Zweites Bild (z. B. eigener Hintergrund): Knoten „Bild 2“ anklicken, **Strg+B** (aktiviert ihn), Bild hochladen und im
Prompt darauf verweisen: *Place the person from image 1 into the scene of image 2.*
Neu erzeugen: `python3 workflows/build_photo_edit.py http://127.0.0.1:8188`.

## Stolpersteine

- **32 GB RAM:** ComfyUI hält ausgelagerte Modelle sonst im RAM, mit zwei 14B-Modellen lief der Swap voll und der
  Lauf hing. `--fast-disk --disable-pinned-memory` (in `comfyui.service`) lädt ausgelagerte Gewichte direkt von der NVMe.
- `HIP_VISIBLE_DEVICES=0`: ComfyUI nutzt nur Karte 0, Karte 1 bleibt im Video-Modus frei (z. B. für FaceFusion).
- ComfyUI hat keinen Login: Port 8188 ist nur im LAN erreichbar, nicht über Traefik.
