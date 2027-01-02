using Microsoft.Extensions.Options;
using ModelManager.Adapters.Ollama;
using ModelManager.Core;

namespace ModelManager.Tests;

public sealed class HostAgentGpuModeTests : IDisposable
{
    private readonly string _dir = Directory.CreateTempSubdirectory("gpumode").FullName;

    private HostAgentGpuMode Create(string? dir = null) => new(Options.Create(new ModelManagerOptions
    {
        GpuModeDir = dir ?? _dir, ComfyUrl = "http://host:8188", User = "u", Password = "12345678", ModelsDir = "/x",
    }));

    public void Dispose() => Directory.Delete(_dir, true);

    [Fact]
    public void NoDirectory_Unavailable()
    {
        var s = Create("").GetStatus();
        Assert.False(s.Available);
        Assert.Equal("unavailable", s.State);
    }

    [Fact]
    public void ReadsModeFromStatusFile()
    {
        File.WriteAllText(Path.Combine(_dir, "mode.json"), """{"mode":"video","state":"idle","message":"ok","at":"2026-12-08T21:00:00Z"}""");
        var s = Create().GetStatus();
        Assert.True(s.Available);
        Assert.Equal("video", s.Mode);
        Assert.Equal("idle", s.State);
        Assert.Equal("http://host:8188", s.ComfyUrl);
    }

    [Fact]
    public async Task Request_WritesFile_AndBlocksSecondRequest()
    {
        var mode = Create();
        Assert.True(await mode.RequestAsync("video", CancellationToken.None));
        Assert.Equal("video", File.ReadAllText(Path.Combine(_dir, "mode.request")));
        Assert.Equal("pending", mode.GetStatus().State);
        Assert.False(await mode.RequestAsync("chat", CancellationToken.None));
    }

    [Fact]
    public async Task Request_UnknownMode_Rejected()
    {
        Assert.False(await Create().RequestAsync("rm -rf", CancellationToken.None));
        Assert.False(File.Exists(Path.Combine(_dir, "mode.request")));
    }
}
