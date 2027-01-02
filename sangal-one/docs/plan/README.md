# SANGAL ONE Plans

A plan describes the order of work for one larger step. What the game must do is defined in the [Software Requirements Specification](../requirements/software-requirements-specification.md), and every stage of a plan names the requirements it fulfils.

| Plan | Goal | Status |
|---|---|---|
| [plan-001](plan-001-st-gallen-2027.md) | St. Gallen as it is today, in 2027 | In progress, stages 1 to 9 implemented, in review |
| [plan-002](plan-002-st-gallen-1910.md) | St. Gallen in 1910, at the peak of the embroidery industry | Draft, starts after plan-001 |
| [plan-003](plan-003-city-details.md) | More detail in the city, scooters, quality levels, folder structure | In progress |
| [plan-004](plan-004-events.md) | Events: match day, OLMA, Kinderfest, Aufgetischt | Planned |
| [plan-005](plan-005-code-structure.md) | Modules, TypeScript, clear folders and dependency rules | Approved, starts after the running packages of plan-003 |

This folder only holds plans for the implementation. Ideas that are not planned yet are in [Ideas for later](../ideas/README.md).

## How we work

```mermaid
flowchart LR
	Idea["Idea<br/>docs/ideas"] --> Spec["Requirement with ID<br/>docs/requirements"]
	Spec --> Plan["Plan with stages and packages<br/>docs/plan"]
	Plan --> Build["Implementation<br/>src"]
	Build --> Test["Test per requirement<br/>result in the plan"]
	Test -->|"not fulfilled"| Build
```

1. New ideas are first added to the requirements. Ideas without a date are collected in [docs/ideas](../ideas/README.md), not here.
2. Every larger step gets its own plan file. It links to the requirements and does not repeat them.
3. Adrian approves the plan. Decisions about technology or structure are recorded as an [ADR](../architecture/decisions/README.md).
4. A stage only implements the requirements it names. Packages with separate files run in parallel.
5. Every requirement is tested in the running game, and the result is written into the plan.
6. When all stages are done, the plan is set to **Done**. Requirements and architecture stay up to date.

## Format of a plan

Each stage has a table with its packages and a table with its tests. [plan-003](plan-003-city-details.md) is the model for new plans.

| Spec | Package | Claude | Glimmer 1.5 | Status |
|---|---|---|---|---|
| Linked IDs, for example FR-041 | What is built and in which files | Model and reason | Part for the local model | Planned, In progress, Done |

| Test | How | Result |
|---|---|---|
| FR-041 | Rent a scooter, ride it, leave it | Not tested yet, Fulfilled or Not fulfilled with the reason |

## Which Claude model for which work

The simpler model is enough for clear routine work and uses less of the usage limit. The stronger one pays off where a mistake causes a lot of rework. Each plan names the suitable model per stage.

| Model | Suitable for |
|---|---|
| **Opus** | Terrain and building data, driving and traffic, landmarks modelled by hand, merging parallel work, performance, finding difficult errors |
| **Sonnet** | Single houses and streets with the finished facade kit, shops and signs, delivery missions, simple controls, collecting sources, documentation |
| **Haiku** | Small, clearly described edits such as texts, colours and lists |
| **Glimmer 1.5** (local model) | Sorting and assigning data, drafts of texts and lists, short code from an exact description. Runs on our own computer and uses no usage limit. Claude checks every result |

These are recommendations from the work so far, not measured comparisons. The newest version of each model is the right choice.
