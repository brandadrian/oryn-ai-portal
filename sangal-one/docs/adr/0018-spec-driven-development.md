# 0018 - Spec-driven development

## Status
Accepted

## Date
2027-01-01

## Author
Adrian

## Context
Many wishes arrive in short messages, and several packages are built in parallel. Without a written requirement nobody can tell later what was asked for, what is finished and how it was checked.

Alternatives:
- **Build directly from messages:** Fast for single changes, but wishes get lost and results cannot be checked against anything.
- **Tickets on GitHub:** Good for teams, but requirements, plan and code would be in different places.

## Decision
Every larger step goes through the same order: requirement with an ID in the [Software Requirements Specification](../software-requirements-specification.md), [plan](../plan/README.md) with stages and packages, implementation, and a test for each requirement with the result in the plan. Significant decisions become an ADR. The documents are in English and next to the code.

## Consequences
- Positive: It is visible at any time what is planned, built and tested. Parallel packages have a clear boundary.
- Known cost or risk: The documents need upkeep with every change, otherwise they become wrong.
- Follow-up: Check with the rebuild in [plan-005](../plan/plan-005-code-structure.md) whether the tests of the plan can run automatically.
