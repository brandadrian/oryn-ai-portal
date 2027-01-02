using Microsoft.Extensions.Options;
using ModelManager.Core.Models;

namespace ModelManager.Core.Services;

public sealed class ModelService(IOllamaInstances instances, IOptions<ModelManagerOptions> options)
{
    /// <summary>Configured models first (in file order), then other installed models.</summary>
    public async Task<IReadOnlyList<ModelStatus>> GetModelsAsync(CancellationToken ct)
    {
        if (instances.Names.Count == 0) return [];
        var configured = ModelfileReader.ReadDirectory(options.Value.ModelsDir);
        // all instances share the model directory: installed list from main
        var installed = await instances.Get(Instances.Main).GetInstalledAsync(ct);
        var loaded = new List<LoadedModel>();
        foreach (var name in instances.Names)
        {
            try
            {
                loaded.AddRange((await instances.Get(name).GetLoadedAsync(ct)).Select(l => l with { Instance = name }));
            }
            catch (HttpRequestException) when (name != Instances.Main)
            {
                // second instance not running (e.g. mode "both"): show only main
            }
        }
        return Merge(configured, installed, loaded);
    }

    public IReadOnlyList<string> InstanceNames => instances.Names;

    /// <summary>
    /// Loads on the requested instance; without one on the instance named in the Modelfile ("Instanz:"), otherwise on main.
    /// Each instance keeps one model (OLLAMA_MAX_LOADED_MODELS=1), so this replaces the model loaded there.
    /// </summary>
    public Task<OllamaResult> LoadAsync(string model, string? instance, CancellationToken ct)
    {
        if (instance is not null && !instances.Names.Contains(instance))
            return Task.FromResult(new OllamaResult(false, 400, $"unbekannte Karte '{instance}'"));
        var target = instance ?? TargetInstance(
            ModelfileReader.ReadDirectory(options.Value.ModelsDir).FirstOrDefault(c => c.Name == model)?.Instance,
            instances.Names);
        return instances.Get(target).SetKeepAliveAsync(model, options.Value.KeepAlive, ct);
    }

    /// <summary>Unloads on the requested instance, or on every instance with the model when none is specified.</summary>
    public async Task<OllamaResult> UnloadAsync(string model, string? instance, CancellationToken ct)
    {
        if (instance is not null)
        {
            if (!instances.Names.Contains(instance))
                return new OllamaResult(false, 400, $"unbekannte Karte '{instance}'");
            return await instances.Get(instance).SetKeepAliveAsync(model, "0", ct);
        }

        var where = new List<string>();
        foreach (var name in instances.Names)
        {
            try
            {
                if ((await instances.Get(name).GetLoadedAsync(ct)).Any(l => l.Name == model)) where.Add(name);
            }
            catch (HttpRequestException) when (name != Instances.Main) { }
        }
        if (where.Count == 0) where.Add(Instances.Main);

        var result = OllamaResult.Ok();
        foreach (var name in where)
        {
            var r = await instances.Get(name).SetKeepAliveAsync(model, "0", ct);
            if (!r.Success) result = r;
        }
        return result;
    }

    /// <summary>Configured instance if it is available, otherwise main (e.g. "scout" while running in mode "both").</summary>
    public static string TargetInstance(string? configured, IReadOnlyList<string> available) =>
        configured is not null && available.Contains(configured) ? configured : Instances.Main;

    public static IReadOnlyList<ModelStatus> Merge(
        IReadOnlyList<ConfiguredModel> configured,
        IReadOnlyList<InstalledModel> installed,
        IReadOnlyList<LoadedModel> loaded)
    {
        var names = configured.Select(c => c.Name)
            .Concat(installed.Select(i => i.Name))
            .Concat(loaded.Select(l => l.Name))
            .Distinct();

        return names.Select(name =>
        {
            var cfg = configured.FirstOrDefault(c => c.Name == name);
            var inst = installed.FirstOrDefault(i => i.Name == name);
            var run = loaded.FirstOrDefault(l => l.Name == name);
            return new ModelStatus(name, cfg?.Description, cfg?.File, cfg is not null,
                inst is not null || run is not null, inst?.Size,
                run is not null, run?.SizeVram, GpuPercent(run), run?.ExpiresAt,
                run?.ContextLength ?? cfg?.NumCtx,
                run?.Instance ?? cfg?.Instance ?? Instances.Main,
                loaded.Where(l => l.Name == name).ToList());
        }).ToList();
    }

    /// <summary>Share of the loaded model in VRAM (100 = fully on the GPU, less = partly on the CPU).</summary>
    private static int? GpuPercent(LoadedModel? run) =>
        run is null || run.Size <= 0 ? null : (int)Math.Round(100.0 * run.SizeVram / run.Size);
}
