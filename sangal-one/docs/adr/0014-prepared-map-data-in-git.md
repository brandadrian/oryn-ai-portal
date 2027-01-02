# 0014 - Prepared map data in Git

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
The prepared tiles have about 42 MB in around 1,280 files. The raw geodata has about 400 MB.

Alternatives:
- **Create the tiles on every computer:** Small repository, but a fresh copy does not run without the whole data preparation.
- **Git LFS or a file store:** Small repository, but another service to run.

## Decision
Prepared tiles are stored in Git. Raw geodata stays outside and is downloaded by a script.

## Consequences
- Positive: A fresh copy of the repository runs at once.
- Known cost or risk: The repository grows with every new creation of the tiles.
- Follow-up: Move the tiles to Git LFS if the repository becomes too large.
