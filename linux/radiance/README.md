# linux/radiance

LLM-Backend für Oryn unter **Ubuntu** (brand-ubuntu). Getrennt vom Windows-Setup (`../../windows/ollama`, Ollama/Vulkan).

| | Linux (dieser Ordner) | Windows |
|---|---|---|
| Engine | radiance 2.5.0 (Docker, ROCm) | Ollama (Vulkan) |
| Modell | Qwen4-35B-A3B **Q8** (IQ8R), beide R9700 (TP2), Drafter 3 | Qwen4-35B-A3B Q4_K_M, 1 Karte |
| Modell-ID | `qwen4-q8-linux` (Aliase `Qwen4`, `qwen4-radiance`) | `qwen4:35b-a3b-q4-256k` |
| Endpunkt | `http://host.docker.internal:11434/v1` | `http://host.docker.internal:11434/v1` |

Der Server lauscht nur auf `172.17.0.1:11434` (Docker-Bridge), nicht im LAN. Extern wie unter Windows über Traefik/Oryn mit API-Key.
`docker ps` zeigt bei PORTS nichts: Der Container nutzt `network_mode: host`, der Port wird in `radiance.yaml` gesetzt (`host: 172.17.0.1`, `port: 11434`).
Container in Oryn brauchen `extra_hosts: ["host.docker.internal:host-gateway"]`.

## Betrieb
```
docker compose up -d        # starten (startet danach automatisch mit)
docker compose down         # stoppen
curl 172.17.0.1:11434/health
```

## Modell (nicht im Repo, 54 GB)
Liegt unter `/home/brand/llm-linux/models` (anpassbar über `RADIANCE_MODELS`).
```
hf download StillDeadcode/qwen4-35b-a3b-iq8r-rtn --local-dir /home/brand/llm-linux/models/rad/qwen4
```

## Hinweise
- `ngram-placement: disk`: Die N-Gram-Tabelle (19 GiB) würde im RAM gepinnt, bei 32 GB RAM zu knapp.
- `iommu=pt` (über `linux/scripts/linux-host-setup.sh`): spart die IOMMU-Übersetzung beim Datenaustausch der Karten über den Host-RAM, laut radiance 10–21 % Prefill.
- Karte 2 hängt an PCIe 4.0 x4 (Chipsatz-Slot) und bremst den Prefill auf etwa die Hälfte von doug.sh (~11.800 t/s).

## Benchmark 2026-12-06 (Prefill 31k / Decode)
| Setup | Prefill | Decode |
|---|---|---|
| Windows Ollama Vulkan Q4, 1 Karte | ~3.100 t/s | ~100 t/s |
| Linux Ollama Vulkan Q4, identische Settings | 3.310 t/s | 85–93 t/s |
| Linux llama.cpp ROCm Q4, 1 Karte | 3.317 t/s | 69 t/s |
| **Linux radiance Q8, TP2, Drafter 3** | **5.840 t/s** | **~235 t/s** |
| Linux radiance Q8, TP2, Drafter 3, mit `iommu=pt` | 6.150 t/s (auch bei 128k) | ~206 t/s (live) |
| Linux radiance Q8, TP2, Drafter aus | 5.870 t/s | 161 t/s |

Skripte: `bench/radbench.py pp|tg <ctx,...>`, `bench/chat.py`, `bench/ollbench.py`.

## MTP-Update 07.12.2026 und radiance 2.6.0

Qwen hat am 07.12.2026 nur die MTP-Gewichte von Qwen4-35B-A3B aktualisiert (Commit `e45bb95`, Shards 31-33).
Unser Container nutzt aber den **DFlash2**-Drafter, nicht MTP. Zum Vergleich wurde das MTP-Modul ohne Voll-Download
eingehängt: nur die MTP-Tensoren und `lm_head` (für `mtp.draft_head`) per HTTP-Range in einen Sparse-Checkpoint
geladen, dann `rad-convert --reuse <kopie.rad> --in-place` mit `qwen4-35b-a3b-iq8r.recipe`.
Achtung: ohne echtes `lm_head` wird der Draft-Head aus Nullen gebaut (Akzeptanz 0,2 %).

`bench/specbench.py` (12 Chat-Prompts, Decode, Akzeptanz aus `/metrics`), radiance 2.6.0, TP2, 3 Draft-Tokens:

| Drafter | temp 0 | temp 1 | Akzeptanz je Draft-Token |
|---|---|---|---|
| MTP alt | 254 t/s | 250 t/s | 40 % |
| MTP neu (07.12.) | 267 t/s | 242 t/s | 54 % |
| **DFlash2 (im Einsatz)** | **295 t/s** | **282 t/s** | 50 % |
| DFlash2 auf radiance 2.5.0 | 249 t/s | 248 t/s | 52 % |

Ergebnis: das neue MTP ist besser als das alte, aber DFlash2 bleibt schneller. Der grosse Gewinn kam vom
Engine-Update 2.5.0 → 2.6.0 (+18 %). `bench/sanity.py` (Tool Calling, Reasoning, 60k/240k Kontext) läuft mit 2.6.0 grün.
Backup der alten Konfiguration: `~/llm-linux/backup-mtp-2026-12-07/`. Zurück: Image in `docker-compose.yml` auf 2.5.0.
