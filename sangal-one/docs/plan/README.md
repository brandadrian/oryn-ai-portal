# SANGAL ONE Plans

A plan describes the order of work for one larger step. What the game must do is defined in the [Software Requirements Specification](../software-requirements-specification.md), and every stage of a plan names the requirements it fulfils.

| Plan | Goal | Status |
|---|---|---|
| [plan-001](plan-001-st-gallen-2027.md) | St. Gallen as it is today, in 2027 | In progress, stages 1 to 9 implemented, stages 10 to 14 planned |
| [plan-002](plan-002-st-gallen-1910.md) | St. Gallen in 1910, at the peak of the embroidery industry | Draft, starts after plan-001 |

Ideas that are not planned yet are collected in [Ideas for later](ideas.md).

## How we work

1. New ideas are first added to the requirements.
2. Adrian approves the requirements and the plan.
3. One stage is implemented at a time, only with the requirements it names.
4. Each requirement is checked in the running game before the stage is reported as done.
5. When all stages are done, the plan is set to **Done**. Requirements and architecture stay up to date.

## Which Claude model for which work

The simpler model is enough for clear routine work and uses less of the usage limit. The stronger one pays off where a mistake causes a lot of rework. Each plan names the suitable model per stage.

| Model | Suitable for |
|---|---|
| **Opus** | Terrain and building data, driving and traffic, landmarks modelled by hand, merging parallel work, performance, finding difficult errors |
| **Sonnet** | Single houses and streets with the finished facade kit, shops and signs, delivery missions, simple controls, collecting sources, documentation |
| **Haiku** | Small, clearly described edits such as texts, colours and lists |
| **Glimmer 1.5** (local model) | Sorting and assigning data, drafts of texts and lists, short code from an exact description. Runs on our own computer and uses no usage limit. Claude checks every result |

These are recommendations from the work so far, not measured comparisons. The newest version of each model is the right choice.
