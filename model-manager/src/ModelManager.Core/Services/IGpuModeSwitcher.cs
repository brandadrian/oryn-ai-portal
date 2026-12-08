using ModelManager.Core.Models;

namespace ModelManager.Core.Services;

/// <summary>Switches the GPUs between chat (radiance) and video (ComfyUI) through the host agent.</summary>
public interface IGpuModeSwitcher
{
    GpuModeStatus GetStatus();

    /// <summary>Requests a mode; false if not available, already switching, or the mode is unknown.</summary>
    Task<bool> RequestAsync(string mode, CancellationToken ct);
}
