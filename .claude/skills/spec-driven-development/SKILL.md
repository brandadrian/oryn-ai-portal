---
name: spec-driven-development
description: "Use when building a new feature, app or larger change: write a spec, record decisions, make an execution plan with parallel packages, build in stages, test each requirement. Not for small fixes."
---

# Spec-driven development

The flow is: spec and decisions, execution plan, implementation, test. Write all documents in English. Talk to the user briefly and in their language. If something is unclear, ask instead of guessing.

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

New ideas go into the requirements first and into the code second. Ideas without a date go into `docs/ideas/` and are not built. Check the license of third-party data, images and names, and record the source.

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

Show the plan and wait for the user's yes. Do not implement anything before it. If the user has already said to build everything without stopping, that counts as the yes.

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
