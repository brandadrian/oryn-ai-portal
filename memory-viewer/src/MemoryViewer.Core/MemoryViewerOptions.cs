using System.ComponentModel.DataAnnotations;

namespace MemoryViewer.Core;

/// <summary>Configuration section "Memory" (appsettings.json or env Memory__*).</summary>
public sealed class MemoryViewerOptions
{
    public const string Section = "Memory";

    /// <summary>Memory databases that can be viewed (one per memory-mcp instance).</summary>
    [MinLength(1)] public List<StoreOptions> Stores { get; set; } = [];

    [Required] public string User { get; set; } = "";

    [Required, MinLength(8)] public string Password { get; set; } = "";
}

/// <summary>One memory database (SQLite file of a memory-mcp instance).</summary>
public sealed class StoreOptions
{
    /// <summary>Short id used in URLs, e.g. "chat".</summary>
    [Required] public string Id { get; set; } = "";

    /// <summary>Display name, e.g. "chat.oryn".</summary>
    [Required] public string Name { get; set; } = "";

    /// <summary>Path to the SQLite file inside the container.</summary>
    [Required] public string Path { get; set; } = "";
}
