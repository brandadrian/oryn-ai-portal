---
name: spec-driven-development
description: "Use whenever the user wishes for something new or different in a project, even in one casual sentence: record requirements, get them confirmed, plan, build, test. Not for questions or plain bug fixes."
---

# Spec-driven development

The flow is: record requirements, have them confirmed, plan, implement, test. Write all documents in English. Talk to the user briefly and in their language. If something is unclear, ask instead of guessing.

## Start by yourself

The user does not have to ask for this process. Sentences such as "the phone should always be visible", "can you also add ..." or "I have an idea" start it. Questions, status requests and plain bug fixes do not.

1. **Record:** Write the wish into the requirements at once, as a new ID or as a change to an existing one. Check first whether one exists already. Mark it as Proposed.
2. **Confirm:** Push the requirement to a branch first and send the user a link that opens exactly this requirement, for example `.../software-requirements-specification.md#fr-070`. Check that the link works. Below it, repeat the wish in two to five short lines: what the user will see, how it is operated, where it comes in the order of work, and what you assumed. Ask open questions in the same message. Wait for the yes, then mark it as Confirmed. Several wishes that arrive together get one confirmation.
3. **Plan:** Add it to the running plan, or write a new plan if it is a larger step.
4. **Implement:** In the agreed order. A new wish does not interrupt running work unless the user says so.
5. **Test:** Check each requirement by ID, write the result into the plan, and mark the requirement as Fulfilled.

### Help the user to be clear

A wish is clear when these points are known: who or what it is about, where it appears, what starts it, what happens then, how it ends, and how to see that it works. Check them before you confirm.

- Say plainly what is missing or can be read in two ways. Do not hide a guess in the text.
- Ask at most three short questions at a time, the most important first. Give each one a proposal, so that the user can simply say yes.
- Turn vague words such as "nicer", "faster" or "simple" into something that can be checked, for example "one button, no second key".
- Name it when a wish contradicts an existing requirement, with its ID.
- Write the requirement as one clear sentence plus a condition for "done", not as a copy of the chat message.

### No code before the yes

Do not write or change any code for a wish until its requirement is written down, clear and confirmed by the user. This also applies to small wishes, and to agents you start. Research, questions and documents are allowed before.

- Keep it short for small wishes: one line to confirm is enough for a changed text or colour.
- Only the user can skip this, by saying in their own words that you should build it directly.
- "Only note it" means steps 1 and 2 only.
- Work that is already confirmed goes on while a new wish is being clarified.

When the user asks whether something is documented, look into the files and name the IDs. Do not answer from memory.

## 1. Write the spec

Follow the documentation guideline at https://github.com/brandadrian/software-documentation/tree/main/system-documentation. Read it before you create the files, because it holds the current templates.

Put the documents in the project folder:

- `docs/README.md`: short overview with a context diagram and links to the other documents.
- `docs/software-requirements-specification.md`: what the system must do. Each requirement has a fixed ID (`FR-001`, `NFR-001`), can be checked on its own, and is rated Shall, Should or Could. Also state what is out of scope.
- `docs/software-architecture-specification.md`: how it is built, with containers and runtime flow (C4 level 2). Components are documented next to their code.
- `docs/adr/`: one file per significant decision, see below.
- `docs/assets/`: sources and images of the documents.
- `docs/plan/` and `docs/ideas/`: additions to the guideline, see below.
- Write test case documents only if the user asks for them. Test results go into the plan.

New wishes go into the requirements first and into the code second. Ideas without a date go into `docs/ideas/` and are not built. Check the license of third-party data, images and names, and record the source.

### Record decisions as ADRs

- Name: `docs/adr/NNNN-short-title.md` with the next zero-padded number.
- Sections: Status (Proposed, Accepted or Deprecated), Date, Author, Context, Decision, Consequences (Positive, Known cost or risk, Follow-up).
- Use verified facts only, and name the alternatives briefly in Context.
- Add a row to the index in `docs/adr/README.md`.
- When a decision is replaced, set the old ADR to Deprecated and link the new one.
- Write one for choices of technology, structure, data sources and licences. Small choices without alternatives need none.

## 2. Write the execution plan

Put it in `docs/plan/plan-001-<name>.md`. Every larger step gets its own file, the next one is `plan-002-<name>.md`. The folder only holds implementation plans. A plan links to the requirements and does not repeat them.

Each stage states:

- its goal and the requirements it fulfils (FR IDs)
- how to tell that it is done
- packages that can run in parallel, with the files each package may change
- dependencies: what has to be finished first
- a suitable model, with a short reason
- a rough time estimate, marked as an estimate

Show this in two tables per stage, so that the way from the spec to the test is visible:

| Spec | Package | Claude | Local model | Status |
|---|---|---|---|---|
| Linked IDs, for example FR-041 | What is built and in which files | Model and reason | Its part | Planned, In progress, Done |

| Test | How | Result |
|---|---|---|
| FR-041 | The steps to check it | Not tested yet, Fulfilled or Not fulfilled with the reason |

Start with a small, visible part as a test, and build the whole only after that.

Do not implement anything before the requirements are confirmed. Once they are, a small plan needs no second yes. Show the plan and wait for a yes when it is a new plan file, changes the order of agreed work, costs money or cannot be undone. If the user has already said to build everything without stopping, that counts as the yes.

### Choose a model

- Strong model (Opus): architecture, difficult logic, merging, performance
- Medium model (Sonnet): clearly described parts, research, documentation
- Small model (Haiku): small, unambiguous changes
- Local model, if there is one: sorting lists, generating data and texts, single pieces of code. Try it on a small package first and check every result.

A package for a simple model must make sense on its own: goal, files, interface, an example and a check.

## 3. Implement

- Write clean code from the start: clear names, small functions with one task, no duplicates, no magic numbers, no dead code. Keep data, logic and UI apart, and divide `src` by domain. Content such as texts, colours and lists belongs in data files with named fields.
- Work on independent packages in parallel. Build shared building blocks first, and let one agent do the merging.
- Match the number of agents to the available memory and usage limit. Cap large data jobs so that the machine does not run out of memory.
- Work on a branch, commit regularly, and open one pull request per stage. Merge only when the user agrees.
- Show new versions at a preview address first. Switch the normal address only after the user's yes.
- Make easily reversible decisions yourself and list them at the end. Ask about decisions that change the goal or cannot be undone.

## 4. Test

- Check every requirement of the stage and report it by ID, for example "FR-002 fulfilled".
- Test the real flow. For web projects, use a browser at desktop and phone size.
- Check that existing features still work.
- Say openly what was not tested or only simulated, and what the user has to check.
- Then write the result of every requirement and the status into the plan.

## Report

After each stage, briefly state what is new, the preview link, what was checked, what is open and what the user has to decide.
