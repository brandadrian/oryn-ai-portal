---
name: read-pdf-attachment
description: Liest PDF-Anhänge aus E-Mails und fasst den Inhalt zusammen. Anhang mit dem Gmail-Tool herunterladen, Text mit tool_get_attachment_text_post lesen.
---

# PDF-Anhang lesen

## Wann aktivieren
- User fragt nach Inhalt eines PDF-Anhangs aus einer E-Mail
- Email hat einen PDF-Anhang und der User braucht die Infos daraus
- Z. B. "Was steht in der Einladung?", "Lies mir den Anhang von Lukas"

## Voraussetzungen
- Gmail-Tools (suchen, lesen, Anhang herunterladen)
- Tool "Gmail-Anhang als Text" (`tool_get_attachment_text_post`)
- Keine Shell nötig

## Ablauf

### 1. E-Mail und Anhang identifizieren

- Falls noch keine Message-ID: `tool_search_gmail_messages_post` mit `include_headers: true`
- `tool_get_gmail_message_content_post` → zeigt Anhänge mit `attachment_id` und Dateiname
- Falls mehrere Anhänge: passenden PDF-Anhang auswählen

### 2. Anhang holen

`tool_get_gmail_attachment_content_post`
- `message_id`, `attachment_id`, `attachment_index`

### 3. Text lesen

`tool_get_attachment_text_post` mit dem Pfad aus Schritt 2 (Zeile "Saved to: /root/.workspace-mcp/attachments/…"; der Dateiname allein reicht auch).
- Liefert den Text seitenweise (`--- Seite N ---`).
- Meldet es "kein Text enthalten": PDF ist ein Scan. Sagen:
  „Die PDF ist ein Scan – kein Text enthalten. Ich kann sie dir in Gmail als Datei zeigen."
- Kein `return_base64` verwenden: Base64-Daten sind nicht lesbar und füllen nur den Kontext.

### 4. Antwort

- **Kurze Zusammenfassung** der relevanten Infos (Datum, Ort, Uhrzeit, Ablauf, Kosten)
- **Wichtige Details** wörtlich anführen (Adressen, URLs, Fristen)
- Falls der User nach einem konkreten Punkt fragt (z. B. "Wann ist es?"):
  nur diesen Punkt + Kontext, keine vollständige Zusammenfassung
- Max. 10 Zeilen, Tabelle falls mehrere Datenpunkte
- Keine Vorrede

## Regeln
1. **Nicht raten.** Steht es nicht im extrahierten Text → nicht schreiben.
2. **PDF-Signale erkennen:** Wenn die Extraktion 0 Zeichen oder nur Bindestriche liefert → Scan, nicht Text.
3. **Mehrere Seiten:** Alle Seiten durchsuchen, nicht nur die erste.
4. **Sprache:** Deutsch, du-Form, kurz.
