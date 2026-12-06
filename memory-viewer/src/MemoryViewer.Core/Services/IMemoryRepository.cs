using MemoryViewer.Core.Models;

namespace MemoryViewer.Core.Services;

/// <summary>Access to one memory database file (schema of memory-mcp: table memory).</summary>
public interface IMemoryRepository
{
    /// <summary>Number of entries, or null if the database does not exist (yet).</summary>
    Task<int?> CountAsync(string path, CancellationToken ct);

    Task<IReadOnlyList<CategoryCount>> CategoriesAsync(string path, CancellationToken ct);

    /// <summary>Newest first. query matches text or category (contains, case-insensitive for ASCII).</summary>
    Task<IReadOnlyList<MemoryEntry>> EntriesAsync(string path, string? query, string? category, int limit, CancellationToken ct);

    /// <summary>True if an entry was deleted.</summary>
    Task<bool> DeleteAsync(string path, long id, CancellationToken ct);
}
