using Microsoft.Extensions.Options;
using ModelManager.Adapters.Ollama;
using ModelManager.Web.Endpoints;
using ModelManager.Web.Infrastructure;
using ModelManager.Core;
using ModelManager.Core.Models;
using ModelManager.Core.Services;

var builder = WebApplication.CreateBuilder(args);

// technical log: timestamp;loglevel;message
builder.Logging.ClearProviders();
builder.Logging.AddConsole(o => o.FormatterName = CsvLogFormatter.Name);
builder.Logging.AddConsoleFormatter<CsvLogFormatter, Microsoft.Extensions.Logging.Console.ConsoleFormatterOptions>();

// configuration (appsettings.json + env Manager__*), validated at startup
builder.Services.AddOptions<ModelManagerOptions>()
    .Bind(builder.Configuration.GetSection(ModelManagerOptions.Section))
    .ValidateDataAnnotations()
    .ValidateOnStart();

// one HttpClient per Ollama instance; loading a large model can take minutes
builder.Services.AddHttpClient(OllamaInstances.ClientPrefix + Instances.Main, (sp, c) =>
{
    var url = sp.GetRequiredService<IOptions<ModelManagerOptions>>().Value.OllamaUrl;
    if (!string.IsNullOrWhiteSpace(url)) c.BaseAddress = new Uri(url);
    c.Timeout = TimeSpan.FromMinutes(10);
});
builder.Services.AddHttpClient(OllamaInstances.ClientPrefix + Instances.Scout, (sp, c) =>
{
    var url = sp.GetRequiredService<IOptions<ModelManagerOptions>>().Value.ScoutUrl;
    if (!string.IsNullOrWhiteSpace(url)) c.BaseAddress = new Uri(url);
    c.Timeout = TimeSpan.FromMinutes(10);
});
builder.Services.AddSingleton<IOllamaInstances, OllamaInstances>();
builder.Services.AddScoped<ModelService>();
builder.Services.AddSingleton<IOllamaRestarter, HostAgentRestarter>();
builder.Services.AddSingleton<IGpuModeSwitcher, HostAgentGpuMode>();

var app = builder.Build();

app.UseMiddleware<BasicAuthMiddleware>();
app.UseDefaultFiles();
// always revalidate (ETag) so a new UI version is picked up without a hard reload
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx => ctx.Context.Response.Headers.CacheControl = "no-cache",
});
app.MapModelEndpoints();
app.MapGpuModeEndpoints();

app.Run();
