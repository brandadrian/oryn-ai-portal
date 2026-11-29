---
name: Galaxus Bestellungen
description: Bestellungen über Galaxus Marktplatzbestellungen (affiliateCode "galaxus") oder Galaxus Direktlieferung (affiliateCode "galaxus-direct") suchen – Anzahl, Liste, wer was bestellt hat, Umsatz, Aufschlüsselung nach Tag oder Status.
---

# Affiliate-Bestellungen (Galaxus / Galaxus-Direktlieferung)

Für alle Fragen zu Bestellungen mit `affiliateCode = "galaxus"` oder `affiliateCode = "galaxus-direct"`.
Beispiele: "Wie viele Galaxus-Bestellungen diese Woche?", "Wer hat was über Galaxus direkt bestellt?", "Umsatz galaxus-direct im November".

## Tool

Immer `shopware_search` mit `entity: "order"`. Keine Einzelaufrufe per `order_detail`.

## Die zwei Kanäle

| Kanal | affiliateCode | Galaxus-Bestellnummer (Custom Field) |
|---|---|---|
| Galaxus-Import | `galaxus` | `customFields.cbaxExternalOrderOrdernumber` |
| Galaxus-Direktlieferung | `galaxus-direct` | `customFields.waeb_galaxus_order_id` |

Kunde ist immer **Digitec Galaxus AG** (`orderCustomer.company`).
E-Mail: `noreply@galaxus.ch`.

## Grundfilter

```json
{"type":"equals","field":"affiliateCode","value":"galaxus"}
```
```json
{"type":"equals","field":"affiliateCode","value":"galaxus-direct"}
```

Beide Kanäle gleichzeitig: `{"type":"equalsAny","field":"affiliateCode","value":["galaxus","galaxus-direct"]}`

Zeitraum immer als `range` auf `orderDateTime` mit `gte`/`lt` (lt = exklusiv).

## Typische Fragen → Abfragen

### 1. Anzahl Bestellungen

```json
{
  "entity": "order",
  "criteria": {
    "filter": [
      {"type":"equals","field":"affiliateCode","value":"galaxus-direct"},
      {"type":"range","field":"orderDateTime","parameters":{"gte":"2026-11-23T00:00:00","lt":"2026-11-30T00:00:00"}}
    ],
    "limit": 1,
    "total-count-mode": 1
  }
}
```

→ `total` aus der Antwort ist die Anzahl.

### 2. Liste mit Details (wer, wann, was, wie viel)

```json
{
  "entity": "order",
  "criteria": {
    "filter": [
      {"type":"equalsAny","field":"affiliateCode","value":["galaxus","galaxus-direct"]},
      {"type":"range","field":"orderDateTime","parameters":{"gte":"2026-11-23T00:00:00","lt":"2026-11-30T00:00:00"}}
    ],
    "includes": {
      "order": ["orderNumber","orderDateTime","amountTotal","affiliateCode","orderCustomer","lineItems"],
      "order_customer": ["company","email"],
      "order_line_item": ["label","quantity","totalPrice"]
    },
    "sort": [{"field":"orderDateTime","order":"DESC"}],
    "limit": 100
  }
}
```

**Wichtig:** `includes` nur so klein wie möglich halten. `lineItems` macht das Ergebnis gross.
Falls `ergebnis_zu_gross`: `lineItems` entfernen oder `limit` reduzieren oder nur `limit:1` + `total-count-mode` für die Zahl.

### 3. Wer hat was bestellt (Positionen)

Für die Positionen einer einzelnen Bestellung:

```json
{
  "entity": "order_line_item",
  "criteria": {
    "filter": [
      {"type":"equals","field":"order.orderNumber","value":"40053313"}
    ],
    "includes": {"order_line_item": ["label","quantity","totalPrice","type","customFields.waeb_tracking_code"]},
    "limit": 50
  }
}
```

### 4. Aufschlüsselung nach Tag (Aggregation)

```json
{
  "entity": "order",
  "criteria": {
    "filter": [
      {"type":"equals","field":"affiliateCode","value":"galaxus-direct"}
    ],
    "limit": 0,
    "aggregations": [
      {"name":"anzahl","type":"count"},
      {"name":"umsatz","type":"sum","field":"amountTotal"}
    ]
  }
}
```

Für pro Tag: Aggregation `histogram` auf `orderDateTime` oder einfach die Liste mit `limit` 100 laden und manuell nach Tag gruppieren.

### 5. Galaxus-Bestellnummer suchen

```json
{
  "entity": "order",
  "criteria": {
    "filter": [
      {"type":"equals","field":"customFields.waeb_galaxus_order_id","value":"212951691"}
    ],
    "includes": {"order":["orderNumber","orderDateTime","amountTotal","affiliateCode"]},
    "limit": 5
  }
}
```

Für Galaxus-Import: `customFields.cbaxExternalOrderOrdernumber`.

### 6. Umsatz-Aggregation nach Kanal

```json
{
  "entity": "order",
  "criteria": {
    "filter": [
      {"type":"range","field":"orderDateTime","parameters":{"gte":"2026-11-01T00:00:00","lt":"2026-12-01T00:00:00"}}
    ],
    "limit": 0,
    "aggregations": [
      {"name":"kanal","type":"terms","field":"affiliateCode","limit":10},
      {"name":"umsatz","type":"sum","field":"amountTotal"}
    ]
  }
}
```

## Ausgabe-Format

| Bestellnr. | Datum (CH) | Kanal | Total CHF | Galaxus-Ordernr. | Positionen (Kurz) |
|---|---|---|---|---|---|

- Datum in CH-Zeit (UTC+1, im Winter UTC+0 – aber Logs/DB sind UTC, also +1 bei Wintertime, +1 bei Sommertime → immer `orderDateTime` + 1 h = CH-Zeit).
- Bei > 20 Bestellungen: erst Anzahl + Umsatz-Summe, dann fragen ob die volle Liste gewünscht ist.
- Positionen: `label` + `quantity`, z. B. "2× Nusstorte".
- Kundenname immer "Digitec Galaxus AG" – muss nicht jede Zeile wiederholt werden.

## Regeln

- **Nur lesen.** Keine Schreiboperationen.
- `includes` minimal halten, sonst `ergebnis_zu_gross`.
- Zeiträume konkret setzen, nicht ohne Filter.
- Zahlen nie schätzen – immer aus `total` oder Aggregation.
- `affiliateCode` ist immer ein String (nie null für diese Kanäle).
- Webshop-Bestellungen haben `affiliateCode = ""` (leerer String).
