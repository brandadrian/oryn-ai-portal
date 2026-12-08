namespace ModelManager.Core.Models;

/// <summary>A model defined by a Modelfile in the models directory.</summary>
/// <summary>Instance names: "main" (OllamaUrl) and "scout" (ScoutUrl).</summary>
public static class Instances
{
    public const string Main = "main";
    public const string Scout = "scout";
}

/// <summary>A model defined by a Modelfile in the models directory; Instance from the header line "Instanz:".</summary>
public sealed record ConfiguredModel(string Name, string Description, string File, int? NumCtx = null, string? Instance = null);

/// <summary>A model installed in Ollama (/api/tags).</summary>
public sealed record InstalledModel(string Name, long Size);

/// <summary>A model currently loaded in Ollama (/api/ps).</summary>
public sealed record LoadedModel(string Name, long Size, long SizeVram, DateTimeOffset ExpiresAt, int? ContextLength = null, string Instance = Instances.Main);

/// <summary>Combined view of a model for the UI.</summary>
public sealed record ModelStatus(
    string Name,
    string? Description,
    string? File,
    bool Configured,
    bool Installed,
    long? Size,
    bool Loaded,
    long? SizeVram,
    int? GpuPercent,
    DateTimeOffset? ExpiresAt,
    int? ContextLength,
    string Instance = Instances.Main,
    IReadOnlyList<LoadedModel>? LoadedOn = null);

/// <summary>State of the Ollama restart done by the host agent (scripts/ollama-restart-agent.ps1).</summary>
public sealed record RestartStatus(bool Available, string State, string? Message, DateTimeOffset? At);

/// <summary>GPU modes on Linux: chat (radiance on both cards) or video (ComfyUI with Wan 2.2).</summary>
public static class GpuModes
{
    public const string Chat = "chat";
    public const string Video = "video";
    public static bool IsValid(string? mode) => mode is Chat or Video;
}

/// <summary>
/// State of the GPU mode written by linux/comfyui/gpu-mode.sh.
/// State: idle, pending (request written, agent not yet started), switching, failed, unavailable.
/// </summary>
public sealed record GpuModeStatus(bool Available, string? Mode, string State, string? Message, DateTimeOffset? At, string? ComfyUrl);

/// <summary>Result of a load or unload call.</summary>
public sealed record OllamaResult(bool Success, int StatusCode, string? Error)
{
    public static OllamaResult Ok() => new(true, 200, null);
}
