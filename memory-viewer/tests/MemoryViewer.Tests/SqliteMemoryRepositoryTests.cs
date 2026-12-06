using MemoryViewer.Core;
using MemoryViewer.Core.Services;
using MemoryViewer.Data;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Options;

namespace MemoryViewer.Tests;

public sealed class SqliteMemoryRepositoryTests : IDisposable
{
    private readonly string _path = Path.Combine(Path.GetTempPath(), $"memory-{Guid.NewGuid():N}.db");
    private readonly SqliteMemoryRepository _repo = new();
    private static CancellationToken Ct => CancellationToken.None;

    public SqliteMemoryRepositoryTests()
    {
        // same schema as memory-mcp/server.py
        using var c = new SqliteConnection($"Data Source={_path};Pooling=False");
        c.Open();
        var cmd = c.CreateCommand();
        cmd.CommandText = """
            CREATE TABLE memory (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'allgemein', created TEXT NOT NULL);
            CREATE VIRTUAL TABLE memory_fts USING fts5(text, category, content='memory', content_rowid='id');
            CREATE TRIGGER memory_ai AFTER INSERT ON memory BEGIN INSERT INTO memory_fts(rowid, text, category) VALUES (new.id, new.text, new.category); END;
            CREATE TRIGGER memory_ad AFTER DELETE ON memory BEGIN INSERT INTO memory_fts(memory_fts, rowid, text, category) VALUES ('delete', old.id, old.text, old.category); END;
            INSERT INTO memory(text, category, created) VALUES
              ('Velo-Schloss Code 4711', 'zugangscodes', '2026-12-05T10:00:00'),
              ('Pizzateig 500 g Mehl', 'rezepte', '2026-12-05T11:00:00'),
              ('Garagen-Code 1234', 'zugangscodes', '2026-12-05T12:00:00'),
              ('100% sicher', 'test', '2026-12-05T13:00:00');
            """;
        cmd.ExecuteNonQuery();
    }

    [Fact]
    public async Task Count_and_categories()
    {
        Assert.Equal(4, await _repo.CountAsync(_path, Ct));
        var cats = await _repo.CategoriesAsync(_path, Ct);
        Assert.Equal(("zugangscodes", 2), (cats[0].Category, cats[0].Count));
        Assert.Equal(3, cats.Count);
    }

    [Fact]
    public async Task Entries_newest_first_with_filters()
    {
        var all = await _repo.EntriesAsync(_path, null, null, 10, Ct);
        Assert.Equal([4L, 3, 2, 1], all.Select(e => e.Id));

        var code = await _repo.EntriesAsync(_path, "code", null, 10, Ct);
        Assert.Equal([3L, 1], code.Select(e => e.Id));

        var cat = await _repo.EntriesAsync(_path, null, "rezepte", 10, Ct);
        Assert.Equal(2, Assert.Single(cat).Id);

        var percent = await _repo.EntriesAsync(_path, "100%", null, 10, Ct);
        Assert.Equal(4, Assert.Single(percent).Id);

        Assert.Single(await _repo.EntriesAsync(_path, null, null, 1, Ct));
    }

    [Fact]
    public async Task Delete_removes_entry_and_fts_row()
    {
        Assert.True(await _repo.DeleteAsync(_path, 1, Ct));
        Assert.False(await _repo.DeleteAsync(_path, 1, Ct));
        Assert.Equal(3, await _repo.CountAsync(_path, Ct));

        using var c = new SqliteConnection($"Data Source={_path};Pooling=False");
        c.Open();
        var cmd = c.CreateCommand();
        cmd.CommandText = "SELECT COUNT(*) FROM memory_fts WHERE memory_fts MATCH 'velo'";
        Assert.Equal(0L, cmd.ExecuteScalar());
    }

    [Fact]
    public async Task Missing_database_is_not_created()
    {
        var missing = Path.Combine(Path.GetTempPath(), $"missing-{Guid.NewGuid():N}.db");
        Assert.Null(await _repo.CountAsync(missing, Ct));
        Assert.Empty(await _repo.EntriesAsync(missing, null, null, 10, Ct));
        Assert.False(File.Exists(missing));
    }

    [Fact]
    public async Task Service_rejects_unknown_store()
    {
        var options = Options.Create(new MemoryViewerOptions { Stores = [new() { Id = "chat", Name = "chat.oryn", Path = _path }] });
        var service = new MemoryService(_repo, options);
        Assert.True(service.Exists("chat"));
        Assert.False(service.Exists("../etc"));
        await Assert.ThrowsAsync<KeyNotFoundException>(() => service.EntriesAsync("other", null, null, 10, Ct));
        Assert.Equal(4, (await service.EntriesAsync("chat", " ", "", 9999, Ct)).Count);
    }

    public void Dispose()
    {
        SqliteConnection.ClearAllPools();
        File.Delete(_path);
    }
}
