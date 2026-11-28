namespace ModelManager.Core.Services;

/// <summary>The configured Ollama instances ("main" always, "scout" when ScoutUrl is set).</summary>
public interface IOllamaInstances
{
    IReadOnlyList<string> Names { get; }

    IOllamaClient Get(string name);
}
