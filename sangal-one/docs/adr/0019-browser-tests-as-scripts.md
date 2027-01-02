# 0019 - Browser tests as scripts with short output

## Status
Accepted

## Date
2027-01-02

## Author
Adrian

## Context
The game was checked with scripts that were written anew for every package and not kept. That cost time and usage, and it missed mistakes: two hotspots landed up to 76 m next to their place.

Alternatives:
- **Check by hand or with new scripts every time:** Flexible, but expensive and never complete.
- **Cloud service for browser tests:** Runs without our computer, but has no graphics card and costs money.
- **Playwright in a container on our own computer:** Uses the real graphics card, needs nothing installed.

## Decision
Playwright tests are part of the repository, in `tests/browser/`. One command runs all of them or a single place, on an emulated PC and an emulated iPhone 15 Pro. It prints one line if everything passes, otherwise only the failures. Every new or converted part brings its tests with it. No language model is needed to run them.

## Consequences
- Positive: The same checks run after every change. Details and pictures are only looked at when a test fails.
- Known cost or risk: An emulated phone uses Chromium, not Safari. Reference pictures depend on the graphics card, so they stay on the computer and are not in Git.
- Follow-up: Plant mistakes from time to time and check that the tests notice them.
