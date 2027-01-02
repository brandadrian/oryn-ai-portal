using System.Text.Json;
using Microsoft.Extensions.Options;
using ModelManager.Core;
using ModelManager.Core.Models;
using ModelManager.Core.Services;

namespace ModelManager.Adapters.Ollama;

/// <summary>
/// Talks to linux/comfyui/gpu-mode.sh through a shared directory: writes mode.request ("chat" or "video"),
/// a systemd path unit on the host starts the script, which writes mode.json.
/// </summary>
public sealed class HostAgentGpuMode(IOptions<ModelManagerOptions> options) : IGpuModeSwitcher
{
    private static readonly TimeSpan AgentTimeout = TimeSpan.FromSeconds(15);
    private sealed record AgentStatus(string? Mode, string? State, string? Message, DateTimeOffset? At);

    private string Dir => options.Value.GpuModeDir;
    private bool Available => Dir.Length > 0 && Directory.Exists(Dir);
    private string RequestFile => Path.Combine(Dir, "mode.request");
    private string StatusFile => Path.Combine(Dir, "mode.json");
    private string? ComfyUrl => string.IsNullOrWhiteSpace(options.Value.ComfyUrl) ? null : options.Value.ComfyUrl;

    public GpuModeStatus GetStatus()
    {
        if (!Available) return new GpuModeStatus(false, null, "unavailable", null, null, null);

        AgentStatus? s = null;
        if (File.Exists(StatusFile))
        {
            try
            {
                s = JsonSerializer.Deserialize<AgentStatus>(File.ReadAllText(StatusFile),
                    new JsonSerializerOptions(JsonSerializerDefaults.Web));
            }
            catch (Exception e) when (e is IOException or JsonException)
            {
                // the agent may be writing the file right now
                return new GpuModeStatus(true, null, "switching", null, null, ComfyUrl);
            }
        }

        if (File.Exists(RequestFile))
        {
            var since = File.GetLastWriteTimeUtc(RequestFile);
            var stale = DateTime.UtcNow - since > AgentTimeout;
            return new GpuModeStatus(true, s?.Mode, "pending",
                stale ? "GPU-Agent reagiert nicht (linux/comfyui/install.sh)" : "Umschalten angefordert",
                new DateTimeOffset(since, TimeSpan.Zero), ComfyUrl);
        }

        return new GpuModeStatus(true, s?.Mode, s?.State ?? "idle", s?.Message, s?.At, ComfyUrl);
    }

    public async Task<bool> RequestAsync(string mode, CancellationToken ct)
    {
        if (!Available || !GpuModes.IsValid(mode)) return false;
        if (GetStatus().State is "pending" or "switching") return false;
        await File.WriteAllTextAsync(RequestFile, mode, ct);
        return true;
    }
}
