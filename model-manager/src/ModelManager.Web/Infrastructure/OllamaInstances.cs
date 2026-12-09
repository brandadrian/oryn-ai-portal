using Microsoft.Extensions.Options;
using ModelManager.Adapters.Ollama;
using ModelManager.Core;
using ModelManager.Core.Models;
using ModelManager.Core.Services;

namespace ModelManager.Web.Infrastructure;

/// <summary>One <see cref="OllamaClient"/> per configured instance (named HttpClients "ollama-main" / "ollama-scout").</summary>
public sealed class OllamaInstances(IHttpClientFactory http, IOptions<ModelManagerOptions> options) : IOllamaInstances
{
    public const string ClientPrefix = "ollama-";

    public IReadOnlyList<string> Names { get; } =
        string.IsNullOrWhiteSpace(options.Value.OllamaUrl) ? []
        : string.IsNullOrWhiteSpace(options.Value.ScoutUrl) ? [Instances.Main]
        : [Instances.Main, Instances.Scout];

    public IOllamaClient Get(string name) => Names.Contains(name)
        ? new OllamaClient(http.CreateClient(ClientPrefix + name))
        : throw new ArgumentException($"unknown Ollama instance '{name}'", nameof(name));
}
