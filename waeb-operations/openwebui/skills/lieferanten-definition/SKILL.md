---
name: Lieferanten & Versand-Definition
description: Definition der Lieferanten (Erny, Marchon, Jamei) und Eigenprodukte bei geschenkkoerbe.ch – Präfixe, Versandregelung, Frankierlizenzen, Mischbestellungen. Laden bei Fragen zu Lieferanten, Versand, Präfixen, Frankierung oder wer was verschickt.
---

# Lieferanten & Versand – geschenkkoerbe.ch

## Grundprinzip

Jede **Position** einer Bestellung wird einzeln nach dem Präfix der Produkt-Nummer eingeordnet.
Eine Bestellung mit mehreren Lieferanten wird **pro Lieferant** aufgeteilt – jede Position geht an den richtigen Lieferanten.

## Lieferanten-Tabelle

| Lieferant | Produkt-Nummern-Präfix | Wer verschickt | Frankierlizenz | Bestätigungen |
|---|---|---|---|---|
| **Erny** | `GK-` + Ziffern (z. B. `GK-4800491`) | **Erny** | **Unsere** (geschenkkoerbe.ch) – wir erzeugen das SwissPost-Label, Erny druckt/verschickt damit | Nur **Bestellbestätigung**. Keine Versandbestätigung. |
| **Marchon** | `M-` + Ziffern (z. B. `M-250492`) | **Marchon** | **Eigene** (Marchon) – Tracking-Code kommt in der Versandbestätigung | **Bestell- und Versandbestätigung** (mit Tracking-Code) |
| **Jamei** | `C-` + Ziffern (z. B. `C-2002`) | **Jamei** | **Eigene** (Jamei) – Tracking-Code kommt in der Versandbestätigung | **Bestell- und Versandbestätigung** (mit Tracking-Code) |
| **Eigenprodukt (Geschenkkörbe)** | `SW` + Ziffern (z. B. `SW1000885`) **oder** 10-stellige Zahl ohne Präfix (z. B. `1055252511`) | **Wir** (geschenkkoerbe.ch) | **Unsere** – wir erzeugen das SwissPost-Label | Keine Lieferantenbestätigung. |

## Versandregelung im Detail

### Erny (GK-)
- Wir senden den **Lieferschein per E-Mail** an Erny.
- **Wir** erzeugen ein SwissPost-Label (PRIO oder ECO, konfigurierbar). Das Label wird dem Lieferschein beigefügt.
- Erny verwendet **unsere** Frankierlizenz zum Versenden.
- Erny schickt **nur** eine Bestellbestätigung (PDF) zurück. **Keine** separate Versandbestätigung.
- Bei Mischbestellungen: Erny bekommt einen **eigenen** Lieferschein (Dokumenttyp `delivery_note_erny`) mit eigenem Tracking-Code, getrennt von unserem.
- Galaxus-Direktlieferung: Das SwissPost-Label hat **keine** Absenderadresse (nur Empfänger).

### Marchon (M-)
- Wir senden den **Lieferschein per E-Mail** an Marchon.
- Marchon verschickt mit **eigener** Frankierlizenz.
- Marchon schickt eine **Bestellbestätigung** (PDF) und eine **Versandbestätigung** (mit Tracking-Code) zurück.
- Das Tracking-Code wird (falls aktiviert) an die Shopware-Bestellung gemeldet und an Galaxus/Pfister weitergeleitet.

### Jamei (C-)
- Wir senden den **Lieferschein per E-Mail** an Jamei.
- Jamei verschickt mit **eigener** Frankierlizenz.
- Jamei schickt eine **Bestellbestätigung** (PDF) und eine **Versandbestätigung** (mit Tracking-Code) zurück.
- Gleiche Tracking-Meldung wie bei Marchon.

### Eigenprodukt (SW / 10-stellig)
- **Wir** verschicken selbst.
- **Wir** erzeugen ein SwissPost-Label mit unserer Frankierlizenz.
- Kein Lieferant, keine Lieferantenbestätigung.
- Nur relevant bei Galaxus-Direktlieferung (eigene Zeile "Geschenkkörbe" im Supplier Order Processing).

## Mischbestellungen

- Eine Bestellung mit Produkten mehrerer Lieferanten → **eine Zeile pro Lieferant** im Supplier Order Processing.
- Jede Zeile wird unabhängig released, versendet, bestätigt und abgeschlossen.
- Beispiel: 2× `GK-` (Erny) + 1× `M-` (Marchon) + 1× `SW` (eigen) → 3 getrennte Lieferant-Zeilen.
- Die Anzeige zeigt "1 von 2 abgeschlossen" / "Alle abgeschlossen".
- Im Shop: Lieferscheine mit allen Lieferanten-Präfixen werden **nicht** an unseren Drucker gesendet (PrintExclusion), da der Lieferant selbst verschickt.

## Konfigurations-Referenzen (im Code)

| Was | Wo |
|---|---|
| Präfixe für Druck-Ausschluss | `Core.config.noPrintProductNumberPrefixes` (z. B. `GK-, M-, C-`) |
| Präfix pro Lieferant (Plugin) | `WaebSupplierOrderProcessingPlugin.config.<lieferant>ProductNumberPrefix` |
| Lieferschein-Typ pro Lieferant | `WaebSupplierOrderProcessingPlugin.config.<lieferant>DeliveryNoteType` |
| SwissPost-Label-Plugin | `SwissPostBarcode` (generiert Labels mit unserer Frankierlizenz) |
| Erny-Lieferschein (Core) | `delivery_note_erny`, Präfix `GK-`, Flag `ernyDeliveryNote` |
| Galaxus-Lieferschein | `delivery_note_galaxus`, Flags `ernyDeliveryNote` / `galaxusOwnProducts` |
| Tracking-Code an Position | `order_line_item.customFields.waeb_tracking_code` |
| Versand-Status im Shop | `WaebSupplierOrderProcessing` (Orders → Supplier orders) |

## Wichtig zu wissen

- **Erny ist der Sonderfall:** Nur Erny verwendet unsere Frankierlizenz. Wir erzeugen das Label, Erny verschickt.
- **Marchon und Jamei** haben ihre eigenen Frankierlizenzen – wir generieren **kein** Label für sie.
- **Eigenprodukte** verschicken wir selbst mit unserer Frankierlizenz.
- Die Präfix-Erkennung ist **case-sensitiv** und verlangt, dass nach dem Präfix eine **Ziffer** folgt (z. B. `M-123` ja, `M-Budget` nein).
- Ein Präfix innerhalb einer längeren Nummer zählt **nicht** (z. B. `XGK-2001` wird nicht als Erny erkannt).
