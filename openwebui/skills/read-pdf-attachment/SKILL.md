---
name: read-pdf-attachment
description: Liest PDF-Anhänge aus E-Mails und fasst den Inhalt zusammen. Zuerst direkt über das Gmail-Tool, nur falls nötig und vorhanden per Shell (pdftotext/Python).
---

# PDF-Anhang lesen

## Wann aktivieren
- User fragt nach Inhalt eines PDF-Anhangs aus einer E-Mail
- Email hat einen PDF-Anhang und der User braucht die Infos daraus
- Z. B. "Was steht in der Einladung?", "Lies mir den Anhang von Lukas"

## Voraussetzungen
- Zugriff auf Gmail-Tools (suchen, lesen, Anhang herunterladen)
- Shell-Zugriff (`pdftotext`/`python3`) ist **optional**, nur für Schritt 3b

## Ablauf

### 1. E-Mail und Anhang identifizieren

- Falls noch keine Message-ID: `tool_search_gmail_messages_post` mit `include_headers: true`
- `tool_get_gmail_message_content_post` → zeigt Anhänge mit `attachment_id` und Dateiname
- Falls mehrere Anhänge: passenden PDF-Anhang auswählen

### 2. Anhang holen

`tool_get_gmail_attachment_content_post`
- `message_id`, `attachment_id`, `attachment_index`

### 3a. Zuerst selbst lesen (immer)

Das Ergebnis von Schritt 2 genau ansehen:
- Enthält es den Text/Inhalt des PDFs → **direkt damit arbeiten**, weiter mit Schritt 4. Keine Shell nötig.
- Erst wenn das Ergebnis **keinen** lesbaren Inhalt hat (nur Dateipfad, nur Metadaten) → Schritt 3b.

### 3b. Nur falls nötig: per Shell extrahieren

Nur wenn ein Shell-/Code-Tool zur Verfügung steht. Gibt es keines: nicht so tun als ob, sondern sagen, dass der Inhalt über das Gmail-Tool nicht lesbar war, und was zurückkam.

Versuch 1 – pdftotext:
```bash
pdftotext -layout "/pfad/zur/datei.pdf" /tmp/ausgabe.txt && cat /tmp/ausgabe.txt
```

Versuch 2 – Python (falls pdftotext nicht da):
```bash
python3 -c "
import sys
try:
    import PyPDF2
    r = PyPDF2.PdfReader(sys.argv[1])
    for p in r.pages: print(p.extract_text())
except ImportError:
    import subprocess
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'PyPDF2'], check=True)
    exec(open(0).read())  # no-op
    import PyPDF2
    r = PyPDF2.PdfReader(sys.argv[1])
    for p in r.pages: print(p.extract_text())
" "/pfad/zur/datei.pdf"
```

Versuch 3 – pdftotext ohne Layout:
```bash
pdftotext "/pfad/zur/datei.pdf" -
```

> Fällt alles durch: PDF ist gescannt (nur Bilder). Sagen:
> „Die PDF ist ein Scan – kein Text enthalten. Ich kann sie dir in Gmail
> als Datei zeigen."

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
