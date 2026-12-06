# Memory Viewer

Small web UI (ASP.NET, .NET 10) to look into the memory databases of the `memory-mcp` instances.
Read, filter, search and delete entries. Login with HTTP Basic Auth, like the Model-Manager.

- https://memory.oryn.brandadrian.com
- https://memory.localhost (local, self-signed)

## Setup

```powershell
copy .env.example .env   # set Memory__User / Memory__Password (min. 8 characters)
docker compose up -d --build
```

The volumes belong to the `openwebui` and `waeb-operations` stacks and must exist first
(`openwebui_memory_chat`, `waeb-operations_memory-prod`, `waeb-operations_memory-staging`).
The container runs as `65534` (nobody), the same user as `memory-mcp`, so SQLite can write the WAL files and delete.

## Configuration

Section `Memory` (`appsettings.json`, env `Memory__*`):

| Key | Meaning |
|---|---|
| `Stores[i].Id` / `Name` / `Path` | One memory database: URL id, display name, SQLite file in the container |
| `User`, `Password` | Basic Auth login (from `.env`) |

Only configured files can be opened. A missing database file is shown as unavailable and never created.

## Architecture

```text
src/
  MemoryViewer.Api/    Host: Basic Auth, REST endpoints, static UI (wwwroot)
  MemoryViewer.Core/   Options, models, MemoryService (store id -> file), IMemoryRepository
  MemoryViewer.Data/   SqliteMemoryRepository (Microsoft.Data.Sqlite, schema of memory-mcp)
tests/
  MemoryViewer.Tests/  Repository and service tests against a temporary SQLite file
```

REST API: `GET /api/stores`, `GET /api/stores/{id}/categories`, `GET /api/stores/{id}/entries?q=&category=&limit=`,
`DELETE /api/stores/{id}/entries/{entryId}`. Deleting keeps the FTS index in sync via the `memory_ad` trigger of `memory-mcp`.

Technical log on the console: `timestamp;loglevel;message` (deletes as `event=delete store=… id=…`).

## Development

```powershell
cd src
dotnet test MemoryViewer.slnx
```
