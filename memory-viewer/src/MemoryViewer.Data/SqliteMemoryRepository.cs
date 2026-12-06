using MemoryViewer.Core.Models;
using MemoryViewer.Core.Services;
using Microsoft.Data.Sqlite;

namespace MemoryViewer.Data;

/// <summary>Reads and deletes entries in a memory-mcp SQLite file. Never creates a database.</summary>
public sealed class SqliteMemoryRepository : IMemoryRepository
{
    public async Task<int?> CountAsync(string path, CancellationToken ct)
    {
        if (!File.Exists(path)) return null;
        await using var c = await OpenAsync(path, ct);
        if (!await HasTableAsync(c, ct)) return null;
        return Convert.ToInt32(await Command(c, "SELECT COUNT(*) FROM memory").ExecuteScalarAsync(ct));
    }

    public async Task<IReadOnlyList<CategoryCount>> CategoriesAsync(string path, CancellationToken ct)
    {
        var result = new List<CategoryCount>();
        if (!File.Exists(path)) return result;
        await using var c = await OpenAsync(path, ct);
        if (!await HasTableAsync(c, ct)) return result;
        await using var r = await Command(c, "SELECT category, COUNT(*) FROM memory GROUP BY category ORDER BY COUNT(*) DESC, category")
            .ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct)) result.Add(new CategoryCount(r.GetString(0), r.GetInt32(1)));
        return result;
    }

    public async Task<IReadOnlyList<MemoryEntry>> EntriesAsync(string path, string? query, string? category, int limit, CancellationToken ct)
    {
        var result = new List<MemoryEntry>();
        if (!File.Exists(path)) return result;
        await using var c = await OpenAsync(path, ct);
        if (!await HasTableAsync(c, ct)) return result;

        var sql = "SELECT id, text, category, created FROM memory WHERE 1=1";
        var cmd = Command(c, "");
        if (query is not null)
        {
            sql += " AND (text LIKE $q ESCAPE '\\' OR category LIKE $q ESCAPE '\\')";
            cmd.Parameters.AddWithValue("$q", "%" + EscapeLike(query) + "%");
        }
        if (category is not null)
        {
            sql += " AND category = $c";
            cmd.Parameters.AddWithValue("$c", category);
        }
        cmd.CommandText = sql + " ORDER BY id DESC LIMIT $limit";
        cmd.Parameters.AddWithValue("$limit", limit);

        await using var r = await cmd.ExecuteReaderAsync(ct);
        while (await r.ReadAsync(ct))
            result.Add(new MemoryEntry(r.GetInt64(0), r.GetString(1), r.GetString(2), r.GetString(3)));
        return result;
    }

    public async Task<bool> DeleteAsync(string path, long id, CancellationToken ct)
    {
        if (!File.Exists(path)) return false;
        await using var c = await OpenAsync(path, ct);
        var cmd = Command(c, "DELETE FROM memory WHERE id = $id");   // trigger memory_ad keeps the FTS index in sync
        cmd.Parameters.AddWithValue("$id", id);
        return await cmd.ExecuteNonQueryAsync(ct) > 0;
    }

    private static async Task<SqliteConnection> OpenAsync(string path, CancellationToken ct)
    {
        var cs = new SqliteConnectionStringBuilder { DataSource = path, Mode = SqliteOpenMode.ReadWrite, Pooling = false }.ToString();
        var c = new SqliteConnection(cs);
        await c.OpenAsync(ct);
        return c;
    }

    private static async Task<bool> HasTableAsync(SqliteConnection c, CancellationToken ct) =>
        await Command(c, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='memory'").ExecuteScalarAsync(ct) is not null;

    private static SqliteCommand Command(SqliteConnection c, string sql)
    {
        var cmd = c.CreateCommand();
        cmd.CommandText = sql;
        return cmd;
    }

    private static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
}
