# docs/free-media

## Purpose

Protocol reference for FreeMedia v1: the specification, the decision record, and the threat model.

## Ownership

Owns `docs/free-media/FreeMedia-Protocol-Spec-v1.md`, `docs/free-media/adr-0001.md`, and `docs/free-media/threat-model.md`.

## Local Contracts

- The spec states MUST / MUST NOT release gates. Deviations must be recorded in an ADR.
- `adr-0001.md` records the chosen crypto path, limits, and known limits for this repo.
- `threat-model.md` lists the protections achieved and the leaks that remain. Do not claim protections that are not in the code and the tests.

## Work Guidance

- Docs are in Vietnamese, matching the existing files. Keep the same language when you edit them.
- Update the ADR when the protocol, the contract hash, or the limits change.

## Verification

No check exists for docs. Read the changed file and compare it with the code.

## Child DOX Index

No child AGENTS.md files.
