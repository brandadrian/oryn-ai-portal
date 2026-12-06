namespace MemoryViewer.Core.Models;

public sealed record MemoryEntry(long Id, string Text, string Category, string Created);

public sealed record CategoryCount(string Category, int Count);

public sealed record StoreInfo(string Id, string Name, bool Available, int Count);
