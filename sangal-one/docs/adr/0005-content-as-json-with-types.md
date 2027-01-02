# 0005 - Content as JSON with types

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
Names, colours and positions of shops stand as unnamed lists in the program. Nobody can tell what the fifth value means.

Alternatives:
- **TypeScript files with constants:** Checked without a schema, but content stays program code and tools cannot write it easily.
- **YAML:** Easier to write by hand, needs an extra parser.
- **Database or CMS:** Needs a server, content only changes with a new version.

## Decision
Content is stored in JSON files with named fields. Every kind of content has a TypeScript type and a schema. The build stops when a file does not fit. Large measured data stays binary.

## Consequences
- Positive: Content can be changed without touching code.
- Known cost or risk: JSON has no comments, so reasons and sources belong in the documentation.
- Follow-up: Implementation in [plan-005](../plan/plan-005-code-structure.md).
