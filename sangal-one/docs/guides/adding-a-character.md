# Adding a character

For everybody who adds a figure to the game ([NFR-014](../software-requirements-specification.md#nfr-014)). Adrian and Claude fill in the profile, a local model may only build what the profile says.

## Steps

1. Check the [rules for real persons](../characters.md#rules-for-real-persons). If the figure has a real model, it is a friendly parody or it is invented without any hint of the model.
2. Copy the template below into [characters.md](../characters.md), under the year the figure belongs to, and add a row to the cast table of that year.
3. Add the figure to the table «Characters» in the [requirements](../software-requirements-specification.md#characters).
4. What the figure does in the game goes into a requirement (FR), as a proposal, not into the profile.
5. Mark everything the game does not do yet as **Planned** once Adrian has confirmed it, and everything still missing as **Open**.
6. Lines are written in the original dialect, the rest in English. A sentence of a real person needs its source in [QUELLEN.md](../assets/sources/QUELLEN.md).
7. Adrian confirms the profile before anything is built.

## Template

```markdown
## Name

**Role:** What the figure is in one sentence. Invented, or friendly parody of whom.

**Looks**
- Height in metres and build.
- Hair, face, glasses.
- Clothes with colours, as hex values where the game uses them.
- Things they carry.
- **Recognised by:** one to three features.

**Nature and behaviour:** how the figure acts, in two or three points.

**Triggers and reactions**

| Trigger | Reaction |
|---|---|
| What the player does, or when | What the figure does and says |

**Voice and way of speaking:** pitch, speed, mood, language.

**Typical lines:** «…», «…»

**Places:** where the figure stands or appears.

**Phone and missions:** contact name and role, missions with their FR.

**Relations and running gags:** what repeats, who they belong with.

**Never:** what the figure never does or says.

**Requirements:** [FR-xxx](../software-requirements-specification.md#fr-xxx). Built in `path/to/code`.
```

## Example

[Pipo](../characters.md#pipo) is a complete profile of an invented figure, [Beat Breu](../characters.md#beat-breu) one of a parody.
