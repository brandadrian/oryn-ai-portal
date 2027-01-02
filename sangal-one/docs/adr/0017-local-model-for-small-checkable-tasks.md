# 0017 - Local model for small, checkable tasks

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
Claude has a usage limit. A local model (Glimmer 1.5) runs on our own computer.

Alternatives:
- **Everything with Claude:** Best quality, highest usage.
- **Whole packages with the local model:** Lowest usage, but tests showed wrong counts and sentences that needed corrections.

## Decision
Claude describes, decides and checks. The local model sorts data, drafts texts and lists and writes short code from an exact description. Nothing is used without a check.

## Consequences
- Positive: Lists and drafts are ready within seconds and use no limit.
- Known cost or risk: The description costs Claude's time too, so it only pays off for many similar pieces.
- Follow-up: Every use is measured and recorded in the [findings](../glimmer-findings.md).
