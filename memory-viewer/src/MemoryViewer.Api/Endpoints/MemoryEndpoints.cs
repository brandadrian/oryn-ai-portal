using MemoryViewer.Core.Services;

namespace MemoryViewer.Api.Endpoints;

public static class MemoryEndpoints
{
    public static void MapMemoryEndpoints(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api/stores");

        api.MapGet("", (MemoryService s, CancellationToken ct) => s.StoresAsync(ct));

        api.MapGet("/{store}/categories", async (string store, MemoryService s, CancellationToken ct) =>
            s.Exists(store) ? Results.Ok(await s.CategoriesAsync(store, ct)) : Results.NotFound());

        api.MapGet("/{store}/entries", async (string store, string? q, string? category, int? limit, MemoryService s, CancellationToken ct) =>
            s.Exists(store) ? Results.Ok(await s.EntriesAsync(store, q, category, limit ?? 200, ct)) : Results.NotFound());

        api.MapDelete("/{store}/entries/{id:long}", async (string store, long id, MemoryService s, ILogger<MemoryService> log, CancellationToken ct) =>
        {
            if (!s.Exists(store) || !await s.DeleteAsync(store, id, ct)) return Results.NotFound();
            log.LogInformation("event=delete store={Store} id={Id}", store, id);
            return Results.NoContent();
        });
    }
}
