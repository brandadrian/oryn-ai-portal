using System.ComponentModel.DataAnnotations;

namespace ModelManager.Core;

/// <summary>Configuration section "Manager" (appsettings.json or env Manager__*).</summary>
public sealed class ModelManagerOptions
{
    public const string Section = "Manager";

    /// <summary>
    /// Main Ollama instance (instance "main": first GPU in split mode, or both GPUs).
    /// Empty: no Ollama (Linux with radiance), the UI then shows only the GPU mode.
    /// </summary>
    public string? OllamaUrl { get; set; }

    /// <summary>
    /// Optional second Ollama instance (instance "scout": second GPU, scripts/ollama-gpu.ps1 -Mode split-dual).
    /// Modelfiles with "Instanz: scout" in the header are loaded there.
    /// </summary>
    public string? ScoutUrl { get; set; }

    /// <summary>Directory with the *.Modelfile files.</summary>
    [Required] public string ModelsDir { get; set; } = "";

    /// <summary>Ollama keep_alive used when loading, e.g. "24h" or "-1" (forever).</summary>
    [Required] public string KeepAlive { get; set; } = "24h";

    /// <summary>
    /// Directory shared with the host agent (restart.request / status.json).
    /// Empty: restart is not available.
    /// </summary>
    public string RestartDir { get; set; } = "";

    /// <summary>
    /// Directory shared with linux/comfyui/gpu-mode.sh (mode.request / mode.json): switches the GPUs
    /// between chat (radiance) and video (ComfyUI). Empty: GPU mode is not available.
    /// </summary>
    public string GpuModeDir { get; set; } = "";

    /// <summary>Address of ComfyUI shown as a link in video mode, e.g. http://brand-ubuntu:8188.</summary>
    public string? ComfyUrl { get; set; }

    [Required] public string User { get; set; } = "";

    [Required, MinLength(8)] public string Password { get; set; } = "";
}
