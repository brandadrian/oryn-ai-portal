# Memory-MCP (persönliches Gedächtnis)

Einfacher MCP-Server (Python FastMCP, Streamable HTTP `:8000/mcp`) mit SQLite + FTS5.
Tools: `save_memory(text, category)`, `search_memory(query, category, limit)`, `list_categories()`, `delete_memory(id)`.

**Eine Instanz = eine Datenbank.** Welche DB benutzt wird, legt die Open-WebUI-Verbindung fest (URL des Containers):

| Open WebUI | Container / Alias | Volume | Tool-ID |
|---|---|---|---|
| chat.oryn | `memory-chat` (openwebui/docker-compose.yml) | `openwebui_memory_chat` | `server:mcp:memory` |
| WAEB PROD | `waeb-ops-memory-prod` | `waeb-operations_memory-prod` | `server:mcp:memory-prod` |
| WAEB STAGING (Profil staging) | `waeb-ops-memory-staging` | `waeb-operations_memory-staging` | `server:mcp:memory-staging` |

Neue Datenbank = neuer Container mit eigenem Volume + neue MCP-Verbindung in der jeweiligen Open WebUI.
Umgebung: `MEMORY_DB` (Standard `/data/memory.db`), `MEMORY_NAME`, `MEMORY_MAX_TEXT` (8000).
