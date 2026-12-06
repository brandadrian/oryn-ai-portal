using MemoryViewer.Core.Models;
using Microsoft.Extensions.Options;

namespace MemoryViewer.Core.Services;

/// <summary>Maps store ids to configured database files. Only configured files can be opened.</summary>
public sealed class MemoryService(IMemoryRepository repository, IOptions<MemoryViewerOptions> options)
{
    public const int MaxLimit = 500;

    private readonly List<StoreOptions> _stores = options.Value.Stores;

    public async Task<IReadOnlyList<StoreInfo>> StoresAsync(CancellationToken ct)
    {
        var result = new List<StoreInfo>();
        foreach (var s in _stores)
        {
            var count = await repository.CountAsync(s.Path, ct);
            result.Add(new StoreInfo(s.Id, s.Name, count is not null, count ?? 0));
        }
        return result;
    }

    public Task<IReadOnlyList<CategoryCount>> CategoriesAsync(string storeId, CancellationToken ct) =>
        repository.CategoriesAsync(PathOf(storeId), ct);

    public Task<IReadOnlyList<MemoryEntry>> EntriesAsync(string storeId, string? query, string? category, int limit, CancellationToken ct) =>
        repository.EntriesAsync(PathOf(storeId), Blank(query), Blank(category), Math.Clamp(limit, 1, MaxLimit), ct);

    public Task<bool> DeleteAsync(string storeId, long id, CancellationToken ct) =>
        repository.DeleteAsync(PathOf(storeId), id, ct);

    public bool Exists(string storeId) => _stores.Any(s => s.Id == storeId);

    private string PathOf(string storeId) =>
        _stores.FirstOrDefault(s => s.Id == storeId)?.Path ?? throw new KeyNotFoundException($"unknown store {storeId}");

    private static string? Blank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
