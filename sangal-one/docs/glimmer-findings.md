# Findings about the local model

Glimmer 1.5 runs on our own computer and is asked with `tools/ask_local.py`. This page collects what it is good for. Why it is used at all is decided in [ADR 0017](adr/0017-local-model-for-small-checkable-tasks.md).

## In short

| Task | Result | Use it? |
|---|---|---|
| Sort and assign lists | Fast and mostly right | Yes |
| Lists to JSON after a schema and an example | The form is right, the content needs reading | Yes, with a check by script |
| Many similar pieces of code after one example | Saves about 30 % per shop front of the Multergasse, pays off from about 12 pieces | Yes, from about 12 pieces |
| Rows of test cases after a pattern | 40 of 40 expected values right | Yes |
| New content after a guide and a finished specification | Three sentences and two hotspots built without help, asks when a value is missing | Yes, with `tools/build_with_local.py` |
| Short factual texts | Good drafts | Yes, compare the facts with the source |
| Describe photos | Colours and signs good, counts of windows or floors unreliable | Only for colours and signs |
| Lines in dialect | Mostly need correction | Only as a collection of ideas |
| One single piece | Describing costs as much as doing | No |
| Free shapes, architecture, merging, facts about real people | Not reliable or not checkable | No |

## Tips for the description

- Give everything in the text. The model does not know the project.
- Show one finished example. It copies the example very closely, **also its mistakes and names**. Say what must not be copied.
- Name every allowed value, for example who may speak. What is missing gets guessed.
- Say what to write when something is unknown, for example `0` or `unknown`.
- Ask for the result only, then a script can read it.
- Try one to three pieces first, then the rest. Correct once, after that do it yourself.
- Check with a script: valid form, same number of entries, known names. Then read it.

## Template

```text
<Goal in one sentence.>

Schema or format:
<complete, with all field names and allowed values>

Finished example:
<one real piece>

Rules:
- Only the values listed above. Do not take names or texts from the example.
- Exactly <number> entries, in the order of the input.
- Unknown: write "unknown", do not guess.
- <language, length, what must not appear>
- Answer only with the result.

Input:
<complete data of this piece>
```

The mission trial below used this form without the sentence about names from the example. That sentence was added because of its result.

## Uses

New uses are added at the top. «Not measured» means that nobody wrote the number down, it is not estimated afterwards.

| Date | Task | Items | Duration | Right at first try | Rework | Conclusion |
|---|---|---:|---|---|---|---|
| 2 January 2027 | Add two hotspots after the [guide](guides/hotspot.md), with check | 2 | 3 to 4 s | 2 of 2 | None. In an early trial a test was too strict, and the model passed it by leaving out the second hotspot. The command now refuses an answer with fewer changes | Yes. Never let it decide what may be missing |
| 2 January 2027 | Add three sentences after the [guide](guides/sentence.md), with check | 3 | 1.7 s | 3 of 3 | None. The first guide did not say that football lines need a recording, the guide was corrected | Yes |
| 2 January 2027 | Specifications with a missing place, an unclear group and a radius of 0 | 3 | 2 to 4 s each | 3 of 3 reported as a question | None | The sentence «ask, do not guess» works |
| 2 January 2027 | Test rows for the layout of the sausage stand | 16 | not measured | 16 of 16 | None | Yes |
| 2 January 2027 | Test rows for seven functions of the menus | 42 | 26 s | 37 of 42 | One wrong value corrected, four repeats dropped | Yes |
| 2 January 2027 | Table cases for six functions of the sound | 60 | 17.5 s in one request | 55 of 55 used ones right | 5 dropped as repeated or of little use. Two planted mistakes were not noticed by its cases, closed by hand | Yes for rows, the choice of cases still needs a check |
| 2 January 2027 | Lines for the football training in standard German | 23 | 9 s | Form 23 of 23 | About 13 used as a basis, all reworded into dialect, 10 dropped | Little gain for so few lines |
| 2 January 2027 | Unit test cases for levels and random numbers of the underpass ([plan-005](plan/plan-005-code-structure.md)), rows of input and expected value after a pattern | 40 | 25 s in two requests | Expected values 40 of 40 | Two names of cases, one of them misleading. A script turned the rows into code | Yes, for rows of cases. Pattern and planted mistakes come from Claude |
| 2 January 2027 | First JSON of the follow-up missions of [plan-006](plan/plan-006-missions.md) | 7 | 54 s, 6 to 12 s each | Form, order of steps and references 7 of 7. Texts 0 of 7 | Not done, drafts are not used: in all 7 the figure Jakob from the example speaks for the player, and the dialect has to be written again | Good to test a schema, not for the final texts |
| 2 January 2027 | Shop fronts of the Multergasse | not measured | about 30 % less per front | not measured | not measured | Pays off from about 12 similar pieces |
| 2 January 2027 | Describe photos of Marktplatz, Oberer Graben and Blumenbergplatz ([plan-003](plan/plan-003-city-details.md)) | not measured | not measured | Colours and signs good, counts unreliable | not measured | Count yourself |
| 2 January 2027 | Lines for Pipo and the students ([plan-003](plan/plan-003-city-details.md)) | not measured | not measured | not measured | Most lines corrected | Write dialect yourself |
| 2 January 2027 | First draft of the requirements FR-040 to FR-045 ([plan-003](plan/plan-003-city-details.md)) | 6 | not measured | not measured | not measured | – |
| 1 January 2027 | Assign a kind to each shop, `shop-kinds.json` ([plan-001](plan/plan-001-st-gallen-2027.md)) | 664 | 66 s | not measured | Checked by hand, number of corrections not measured. The file holds 663 entries today | Best use so far |
| 1 January 2027 | First version of the valley station of the Mühleggbahn, `muehlegg.js` ([plan-001](plan/plan-001-st-gallen-2027.md)) | 1 | not measured | No | 103 of 105 lines replaced (commit `ef6f2be`) | No free shapes |
| 1 January 2027 | Drafts of the texts at known places, `place-texts.json` | not measured | not measured | not measured | Checked, corrections not measured | – |
