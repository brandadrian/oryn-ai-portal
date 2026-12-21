using ModelManager.Core.Models;
using ModelManager.Core.Services;

namespace ModelManager.Web.Endpoints;

public sealed record GpuModeRequest(string Mode);

public static class GpuModeEndpoints
{
    public static void MapGpuModeEndpoints(this WebApplication app)
    {
        var api = app.MapGroup("/api");

        api.MapGet("/gpu-mode", (IGpuModeSwitcher switcher) => Results.Ok(switcher.GetStatus()));

        // switching stops one backend and starts the other (linux/comfyui/gpu-mode.sh), takes up to ~2 min
        api.MapPost("/gpu-mode", async (GpuModeRequest req, IGpuModeSwitcher switcher, ILogger<GpuModeRequest> log, CancellationToken ct) =>
        {
            if (!GpuModes.IsValid(req.Mode)) return Results.BadRequest(new { error = "mode muss chat oder video sein" });
            if (!await switcher.RequestAsync(req.Mode, ct))
            {
                log.LogWarning("command=gpu-mode;mode={Mode};event=rejected;state={State}", req.Mode, switcher.GetStatus().State);
                return Results.Conflict(new { error = "Umschalten nicht verfügbar oder läuft schon" });
            }
            log.LogInformation("command=gpu-mode;mode={Mode};event=requested", req.Mode);
            return Results.Accepted();
        });
    }
}
