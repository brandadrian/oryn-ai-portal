# Guides for new things

One page per kind of thing. Adrian and Claude write the finished specification with all texts and values, the local model builds it:

```sh
tools/build_with_local.py docs/guides/sentence.md SPECIFICATION.md
```

The command changes content files only, runs the check and sends its complaints back to the model, at most twice. With `--try` it restores the files at the end. If a value is missing in the specification, the model asks instead of guessing.

| Guide | Example of a specification | Tried with Glimmer 1.5 |
|---|---|---|
| [Sentence](sentence.md) | [three sentences](examples/sentence.md) | Right at the first attempt |
| [Hotspot](hotspot.md) | [two hotspots](examples/hotspot.md) | Right at the first attempt |
| [Hand-built place](place.md) | – | Not for the local model, only its content |
| [Recording](sound.md) | – | Not tried yet |
| [Poster](poster.md) | – | Not for the local model |
| [Converting a former script of a place](converting-places.md) | – | Not for the local model |

More guides follow in stage 6 of [plan-005](../plan/plan-005-code-structure.md).
