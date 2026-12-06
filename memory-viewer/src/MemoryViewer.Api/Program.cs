using MemoryViewer.Api.Endpoints;
using MemoryViewer.Api.Infrastructure;
using MemoryViewer.Core;
using MemoryViewer.Core.Services;
using MemoryViewer.Data;

var builder = WebApplication.CreateBuilder(args);

// technical log: timestamp;loglevel;message
builder.Logging.ClearProviders();
builder.Logging.AddConsole(o => o.FormatterName = CsvLogFormatter.Name);
builder.Logging.AddConsoleFormatter<CsvLogFormatter, Microsoft.Extensions.Logging.Console.ConsoleFormatterOptions>();

// configuration (appsettings.json + env Memory__*), validated at startup
builder.Services.AddOptions<MemoryViewerOptions>()
    .Bind(builder.Configuration.GetSection(MemoryViewerOptions.Section))
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddSingleton<IMemoryRepository, SqliteMemoryRepository>();
builder.Services.AddSingleton<MemoryService>();

var app = builder.Build();

app.UseMiddleware<BasicAuthMiddleware>();
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx => ctx.Context.Response.Headers.CacheControl = "no-cache",
});
app.MapMemoryEndpoints();

app.Run();
