"""Einfacher persönlicher Memory-MCP: Wissen ablegen, suchen, kategorisieren, löschen.

Eine Instanz = eine SQLite-Datei (MEMORY_DB). Jede Open-WebUI-Verbindung zeigt auf ihren eigenen
Container, damit sich die Daten von chat.oryn, WAEB PROD und WAEB STAGING nie vermischen.
Suche: SQLite FTS5 (Wörter mit Präfix, Umlaute/Akzente egal), erst alle Wörter, sonst irgendeines.
"""
import os
import re
import sqlite3
from datetime import datetime

from mcp.server.fastmcp import FastMCP

DB = os.environ.get("MEMORY_DB", "/data/memory.db")
NAME = os.environ.get("MEMORY_NAME", "Memory")
MAX_TEXT = int(os.environ.get("MEMORY_MAX_TEXT", "8000"))
MAX_RESULTS = 50

mcp = FastMCP(NAME, host="0.0.0.0", port=8000, stateless_http=True)


def _conn() -> sqlite3.Connection:
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c


def _init() -> None:
    os.makedirs(os.path.dirname(DB) or ".", exist_ok=True)
    with _conn() as c:
        c.executescript("""
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS memory (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                text TEXT NOT NULL,
                category TEXT NOT NULL DEFAULT 'allgemein',
                created TEXT NOT NULL
            );
            CREATE VIRTUAL TABLE IF NOT EXISTS memory_fts USING fts5(
                text, category, content='memory', content_rowid='id',
                tokenize='unicode61 remove_diacritics 2'
            );
            CREATE TRIGGER IF NOT EXISTS memory_ai AFTER INSERT ON memory BEGIN
                INSERT INTO memory_fts(rowid, text, category) VALUES (new.id, new.text, new.category);
            END;
            CREATE TRIGGER IF NOT EXISTS memory_ad AFTER DELETE ON memory BEGIN
                INSERT INTO memory_fts(memory_fts, rowid, text, category) VALUES ('delete', old.id, old.text, old.category);
            END;
        """)


def _category(cat: str | None) -> str:
    cat = re.sub(r"\s+", " ", (cat or "").strip().lower())
    return cat[:60] or "allgemein"


def _fmt(rows) -> str:
    return "\n".join(f"[{r['id']}] ({r['category']}, {r['created'][:10]}) {r['text']}" for r in rows)


@mcp.tool()
def save_memory(text: str, category: str = "allgemein") -> str:
    """Speichert eine Notiz/Wissen dauerhaft im Gedächtnis.

    text: das Wissen als ganzer, für sich verständlicher Satz (z. B. "Der Tunnel nutzt Port 3110").
    category: das THEMA in einem Wort, kleingeschrieben, z. B. "rezepte", "haushalt", "zugangscodes",
    "termine", "server", "kunden". Nicht "persönlich" oder "allgemein" (das sagt nichts).
    Vorher list_categories aufrufen: eine bestehende Kategorie nur nehmen, wenn sie zum Thema passt, sonst eine neue.
    """
    text = (text or "").strip()
    if not text:
        return "Fehler: text ist leer."
    if len(text) > MAX_TEXT:
        return f"Fehler: text ist zu lang ({len(text)} Zeichen, max {MAX_TEXT}). Kürzer zusammenfassen."
    cat = _category(category)
    with _conn() as c:
        cur = c.execute("INSERT INTO memory(text, category, created) VALUES (?, ?, ?)",
                        (text, cat, datetime.now().astimezone().isoformat(timespec="seconds")))
    return f"Gespeichert als [{cur.lastrowid}] in Kategorie '{cat}'."


@mcp.tool()
def search_memory(query: str = "", category: str = "", limit: int = 10) -> str:
    """Sucht im Gedächtnis nach Stichwörtern (Volltext). Neueste/passendste zuerst.

    query: ein bis drei Stichwörter, z. B. "tunnel port". Leer lassen = neueste Einträge.
    category: optional, nur in dieser Kategorie suchen (Namen aus list_categories).
    limit: Anzahl Treffer, Standard 10, max 50.
    Ausgabe je Treffer: [id] (kategorie, datum) text. Die id braucht delete_memory.
    """
    limit = max(1, min(int(limit or 10), MAX_RESULTS))
    cat = _category(category) if (category or "").strip() else None
    words = re.findall(r"\w+", query or "", flags=re.UNICODE)
    with _conn() as c:
        if not words:
            sql = "SELECT * FROM memory" + (" WHERE category = ?" if cat else "") + " ORDER BY id DESC LIMIT ?"
            rows = c.execute(sql, ((cat,) if cat else ()) + (limit,)).fetchall()
        else:
            rows = []
            for joiner in (" AND ", " OR "):
                match = joiner.join(f'"{w}"*' for w in words)
                sql = ("SELECT m.* FROM memory_fts f JOIN memory m ON m.id = f.rowid WHERE memory_fts MATCH ?"
                       + (" AND m.category = ?" if cat else "") + " ORDER BY bm25(memory_fts), m.id DESC LIMIT ?")
                rows = c.execute(sql, (match,) + ((cat,) if cat else ()) + (limit,)).fetchall()
                if rows or len(words) == 1:
                    break
    if not rows:
        return "Keine Treffer." + (f" (Kategorie '{cat}')" if cat else "") + " Andere Stichwörter oder list_categories versuchen."
    return f"{len(rows)} Treffer:\n" + _fmt(rows)


@mcp.tool()
def list_categories() -> str:
    """Listet alle Kategorien im Gedächtnis mit Anzahl Einträgen."""
    with _conn() as c:
        rows = c.execute("SELECT category, COUNT(*) n FROM memory GROUP BY category ORDER BY n DESC, category").fetchall()
    if not rows:
        return "Das Gedächtnis ist noch leer."
    return "\n".join(f"{r['category']}: {r['n']}" for r in rows)


@mcp.tool()
def delete_memory(id: int) -> str:
    """Löscht einen Eintrag endgültig. id aus search_memory ([id]). Nur auf ausdrücklichen Wunsch des Benutzers."""
    with _conn() as c:
        row = c.execute("SELECT * FROM memory WHERE id = ?", (int(id),)).fetchone()
        if not row:
            return f"Eintrag [{id}] gibt es nicht."
        c.execute("DELETE FROM memory WHERE id = ?", (int(id),))
    return f"Gelöscht: [{row['id']}] ({row['category']}) {row['text']}"


if __name__ == "__main__":
    _init()
    mcp.run(transport="streamable-http")
