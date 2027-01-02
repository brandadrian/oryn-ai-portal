---
name: local-model-delegation
description: "Use when a local model such as Glimmer 1.5 is available and work has many similar, checkable pieces: decide what to hand over, describe it, check the result and measure the benefit."
---

# Work with a local model

Claude describes, decides and checks. The local model does the repeated work. It uses no usage limit, but describing and checking do, so it only pays off for the right tasks.

## 1. Decide

| Hand over | Keep |
|---|---|
| Sorting and assigning lists, converting data to JSON | Architecture, merging, performance |
| Many similar pieces that follow one example, such as test cases | Single pieces that take as long to describe as to write |
| Short code from an exact description | Fine visual details, work that needs many files |
| Drafts of short texts | Dialect, facts about real people, final wording |

Hand over only what can be checked by a compiler, a test, a schema or a quick look. Running finished scripts needs no model at all.

These limits come from a first project with Glimmer 1.5. Try another model on a small piece first.

## 2. Describe

Each task must make sense on its own, because the model does not know the project:

- the goal in one sentence
- the input, complete and in the text
- the exact output format, with the names of the fields
- one finished example
- the limits: what must not be changed, and the maximum length
- what to do when something is unknown: write "unknown" and do not guess
- "Answer only with the result", if a script reads the answer

Write the description once as a template, and fill it in for each piece. Leave out passwords and keys.

## 3. Ask

- Use the project's helper script if there is one, for example `tools/ask_local.py`. Otherwise call the OpenAI-compatible address of the local server.
- Use a low temperature for data and code.
- Check why the answer ended. If it was cut off, split the task.
- Start with one to three pieces. Hand over the rest only when they are right.
- Look at the memory of the graphics card before you start several requests at once.

## 4. Check

- Check the format with a script: valid JSON, all fields present, and the same number of entries as in the input. Wrong counts were a typical fault.
- Run the compiler, linter and tests on code. Put a fault in on purpose once, to see that a generated test really fails.
- Compare facts and names with the source. Read texts before they are used.
- Give a clear correction once. If the second answer is wrong too, do it yourself.

## 5. Measure

For a larger batch, note the number of pieces, the time, the share that was right at once, and the rework. Compare this with one piece done directly. Write the result into the plan, and stop handing over what does not pay off. Mark estimates as estimates.
