---
name: event-logistics
description: Beantwortet Fragen wie "Wann muss ich wo sein?" für anstehende Events (Konzerte, Sport, Arbeit). Kombiniert Kalender + E-Mail zu einer kurzen, praxisnahen Antwort.
---

# Event-Logistik

## Wann aktivieren
Der User fragt nach einem konkreten Event in den nächsten Tagen und braucht
praktische Infos: **Wann? Wo? Wie komme ich? Was muss ich mitbringen / anziehen?**

Typische Formulierungen:
- "Wann muss ich wo sein?"
- "Was muss ich für [Event] beachten?"
- "Gib mir die Infos für morgen / heute"
- "Wo parkiere ich?"

## Ablauf (max. 3–4 Tool-Calls, dann Antwort)

### 1. Kalender prüfen (1 Call)
`get_events` für das relevante Datum (heute / morgen), `detailed: true`.
Ziel: Event-Name, Uhrzeit, evtl. Location finden.

### 2. E-Mail durchsuchen (1 Call)
`tool_search_gmail_messages_post`
- Query: Event-Name oder Stichwort + `after:<Datum 14 Tage zuvor>`
- `include_headers: true`, `page_size: 5`
- Ziel: Organisator-Mails mit Logistik (Parkplatz, Tenu, Ablauf).

> Fallback: Falls kein Treffer, breiter suchen (nur Stichwort, kürzerer Zeitraum).

### 3. Relevante Mail lesen (1 Call)
`tool_get_gmail_messages_content_batch_post` mit den 1–2 neuesten IDs.
Nur die Mail(s) lesen, die zum Event passen – nicht alle.

### 4. Antwort zusammensetzen

**Format – kompakt, tabellarisch, direkt:**

```
**[Event-Name] – [Tag]**

| | |
|---|---|
| **Zeit** | [Uhrzeit, z. B. "15:20 spielbereit"] |
| **Ort** | [genaue Adresse / Kirche / Halle / Flughafen / Bahnhof / Hotel] |
| **Parken** | [Parkplatz-Name] |
| **Tenu** | [Uniform / Alltagskleidung / …] |
| **Mitbringen** | [Noten, Notenständer, …] |
| **Danach** | [Nachtessen, Aufräumen, …] |

→ [Kurzer Hinweis: Wann losfahren, falls sinnvoll.]
```

## Regeln
- **Kurz bleiben.** Max. 8 Zeilen + 1 Hinweis. Kein Fülltext.
- **Nur Fakten aus Quelle.** Nicht erfinden. Fehlt eine Info → weglassen, nicht raten.
- **Keine Vorrede.** Direkt mit der Tabelle starten.
- **Sprache:** Deutsch, du-Form.
- Falls **nichts** in Kalender oder Mail gefunden wird: sagen, dass keine Infos dazu vorliegen, und fragen, wo das Event stattfindet.
