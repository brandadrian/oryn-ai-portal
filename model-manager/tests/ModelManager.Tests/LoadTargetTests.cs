using Microsoft.Extensions.Options;
using ModelManager.Core;
using ModelManager.Core.Models;
using ModelManager.Core.Services;

namespace ModelManager.Tests;

public class LoadTargetTests
{
    private sealed class FakeClient : IOllamaClient
    {
        public List<string> Loaded { get; } = [];
        public List<LoadedModel> Running { get; } = [];
        public Task<IReadOnlyList<InstalledModel>> GetInstalledAsync(CancellationToken ct) => Task.FromResult<IReadOnlyList<InstalledModel>>([]);
        public Task<IReadOnlyList<LoadedModel>> GetLoadedAsync(CancellationToken ct) => Task.FromResult<IReadOnlyList<LoadedModel>>(Running);
        public Task<OllamaResult> SetKeepAliveAsync(string model, string keepAlive, CancellationToken ct)
        {
            Loaded.Add(model);
            return Task.FromResult(OllamaResult.Ok());
        }
    }

    private sealed class FakeInstances(params string[] names) : IOllamaInstances
    {
        public Dictionary<string, FakeClient> Clients { get; } = names.ToDictionary(n => n, _ => new FakeClient());
        public IReadOnlyList<string> Names => names;
        public IOllamaClient Get(string name) => Clients[name];
    }

    private static ModelService Service(FakeInstances inst) =>
        new(inst, Options.Create(new ModelManagerOptions { ModelsDir = Path.Combine(Path.GetTempPath(), "mm-none"), KeepAlive = "24h" }));

    [Fact]
    public async Task LoadAsync_RequestedInstanceWins()
    {
        var inst = new FakeInstances(Instances.Main, Instances.Scout);
        var r = await Service(inst).LoadAsync("a:1", Instances.Scout, CancellationToken.None);
        Assert.True(r.Success);
        Assert.Equal(["a:1"], inst.Clients[Instances.Scout].Loaded);
        Assert.Empty(inst.Clients[Instances.Main].Loaded);
    }

    [Fact]
    public async Task LoadAsync_WithoutInstance_UsesMain()
    {
        var inst = new FakeInstances(Instances.Main, Instances.Scout);
        await Service(inst).LoadAsync("a:1", null, CancellationToken.None);
        Assert.Equal(["a:1"], inst.Clients[Instances.Main].Loaded);
    }

    [Fact]
    public async Task LoadAsync_UnknownInstance_Is400()
    {
        var inst = new FakeInstances(Instances.Main);
        var r = await Service(inst).LoadAsync("a:1", Instances.Scout, CancellationToken.None);
        Assert.False(r.Success);
        Assert.Equal(400, r.StatusCode);
    }

    [Fact]
    public async Task UnloadAsync_RequestedInstanceOnly()
    {
        var inst = new FakeInstances(Instances.Main, Instances.Scout);
        var r = await Service(inst).UnloadAsync("a:1", Instances.Scout, CancellationToken.None);
        Assert.True(r.Success);
        Assert.Equal(["a:1"], inst.Clients[Instances.Scout].Loaded);
        Assert.Empty(inst.Clients[Instances.Main].Loaded);
    }

    [Fact]
    public async Task UnloadAsync_UnknownInstance_Is400()
    {
        var inst = new FakeInstances(Instances.Main);
        var r = await Service(inst).UnloadAsync("a:1", Instances.Scout, CancellationToken.None);
        Assert.False(r.Success);
        Assert.Equal(400, r.StatusCode);
        Assert.Empty(inst.Clients[Instances.Main].Loaded);
    }

    [Fact]
    public async Task UnloadAsync_WithoutInstance_UnloadsFromAllInstances()
    {
        var inst = new FakeInstances(Instances.Main, Instances.Scout);
        foreach (var client in inst.Clients.Values)
            client.Running.Add(new LoadedModel("a:1", 10, 10, DateTimeOffset.UtcNow));
        var r = await Service(inst).UnloadAsync("a:1", null, CancellationToken.None);
        Assert.True(r.Success);
        Assert.Equal(["a:1"], inst.Clients[Instances.Main].Loaded);
        Assert.Equal(["a:1"], inst.Clients[Instances.Scout].Loaded);
    }
}
