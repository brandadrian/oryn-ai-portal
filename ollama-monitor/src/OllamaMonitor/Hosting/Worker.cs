using System.Text.Json;
using OllamaMonitor.Logs;
using OllamaMonitor.Metrics;
using OllamaMonitor.Monitoring;

namespace OllamaMonitor.Hosting;

/// <summary>
/// Sammelt alle paar Sekunden: Rechner-Werte, geladene Modelle (/api/ps) und neue Log-Zeilen,
/// je Ollama-Instanz ("Monitor:Instances", Kennzeichen karte="1"/"2"). Ohne Instances: Monitor:OllamaUrl/LogPath als Karte 1.
/// </summary>
public sealed class Worker(Telemetry tel, IConfiguration cfg, ILogger<Worker> log) : BackgroundService
{
    private sealed record Instance(string Karte, string Url, LogTailer Tailer, LogParser Parser);

    private readonly HttpClient _http = new() { Timeout = TimeSpan.FromSeconds(3) };

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        var interval = TimeSpan.FromSeconds(cfg.GetValue("Monitor:IntervalSeconds", 5));
        var instances = ReadInstances();

        SystemStats? sys = OperatingSystem.IsWindows() ? new SystemStats() : null;

        // Optional: rohe Log-Zeilen zusätzlich an Loki schicken
        var lokiUrl = cfg["Loki:Url"];
        var loki = string.IsNullOrWhiteSpace(lokiUrl) ? null : new LokiPusher(lokiUrl, cfg["Loki:User"], cfg["Loki:Token"], log);
        log.LogInformation("Loki: {Loki}", loki is null ? "aus" : lokiUrl);

        foreach (var i in instances)
            log.LogInformation("Karte {Karte}: Ollama {Url} | Log {Log}", i.Karte, i.Url, i.Tailer.LogPath);
        log.LogInformation("Intervall: {Interval}s", interval.TotalSeconds);
        var hw = tel.Hardware;
        log.LogInformation("Hardware: {Cpu} ({Cores} Threads) | RAM {Ram:F0} GB | {Os}",
            hw.Cpu, hw.LogicalCores, hw.RamBytes / 1073741824.0, hw.Os);
        foreach (var g in hw.Gpus)
            log.LogInformation("GPU: {Gpu} | Treiber {Driver} | VRAM {Vram:F0} GB", g.Name, g.Driver, (g.VramBytes ?? 0) / 1073741824.0);

        using var timer = new PeriodicTimer(interval);
        do
        {
            var snap = tel.Current;

            if (sys is not null)
            {
                try { snap = sys.Read(snap); }
                catch (Exception ex) { log.LogWarning(ex, "Systemwerte konnten nicht gelesen werden"); }
            }

            var up = new Dictionary<string, bool>();
            var models = new List<LoadedModel>();
            foreach (var i in instances)
            {
                var (ok, loaded) = await ReadOllamaPs(i.Url, i.Karte, ct);
                up[i.Karte] = ok;
                models.AddRange(loaded);
            }
            tel.Current = snap with { OllamaUp = up, Models = models };

            foreach (var i in instances)
            {
                try
                {
                    foreach (var line in i.Tailer.ReadNewLines())
                    {
                        i.Parser.Parse(line);
                        loki?.Enqueue(line, i.Karte);
                    }
                }
                catch (Exception ex) { log.LogWarning(ex, "Log von Karte {Karte} konnte nicht gelesen werden", i.Karte); }
            }

            if (loki is not null) await loki.FlushAsync(ct);
        }
        while (await timer.WaitForNextTickAsync(ct));

        sys?.Dispose();
    }

    private List<Instance> ReadInstances()
    {
        var defaultLog = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Ollama", "server.log");
        var list = cfg.GetSection("Monitor:Instances").GetChildren()
            .Select(c => (Karte: c["Karte"] ?? "1", Url: c["OllamaUrl"], Log: c["LogPath"]))
            .Where(c => !string.IsNullOrWhiteSpace(c.Url))
            .ToList();
        if (list.Count == 0)
            list.Add(("1", cfg.GetValue("Monitor:OllamaUrl", "http://127.0.0.1:11434"), cfg.GetValue<string>("Monitor:LogPath")));

        return list.Select(c => new Instance(c.Karte, c.Url!.TrimEnd('/'),
            new LogTailer(string.IsNullOrWhiteSpace(c.Log) ? defaultLog : Environment.ExpandEnvironmentVariables(c.Log)),
            new LogParser(tel, c.Karte))).ToList();
    }

    private async Task<(bool Up, List<LoadedModel> Models)> ReadOllamaPs(string baseUrl, string karte, CancellationToken ct)
    {
        try
        {
            using var doc = JsonDocument.Parse(await _http.GetStringAsync($"{baseUrl}/api/ps", ct));
            var models = new List<LoadedModel>();
            if (doc.RootElement.TryGetProperty("models", out var arr))
            {
                foreach (var m in arr.EnumerateArray())
                {
                    models.Add(new LoadedModel(
                        m.GetProperty("name").GetString() ?? "?",
                        m.TryGetProperty("size", out var size) ? size.GetInt64() : 0,
                        m.TryGetProperty("size_vram", out var vram) ? vram.GetInt64() : 0,
                        m.TryGetProperty("context_length", out var ctx) && ctx.ValueKind == JsonValueKind.Number ? ctx.GetInt64() : null,
                        karte));
                }
            }
            return (true, models);
        }
        catch (Exception) when (!ct.IsCancellationRequested)
        {
            return (false, []);
        }
    }
}
