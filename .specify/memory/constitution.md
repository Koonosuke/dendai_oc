<!--
SYNC IMPACT REPORT
==================
Version change: (uninitialized template) → 1.0.0
Bump rationale: MAJOR. First concrete ratification — replaces all template
placeholders with project-specific principles, constraints, and governance.

Modified principles (template slot → concrete principle):
  - [PRINCIPLE_1_NAME] → I. Offline-First (NON-NEGOTIABLE)
  - [PRINCIPLE_2_NAME] → II. Source-Grounded Responses (RAG-First)
  - [PRINCIPLE_3_NAME] → III. Edge-Resource Discipline
  - [PRINCIPLE_4_NAME] → IV. Incremental MVP Delivery
  - [PRINCIPLE_5_NAME] → V. Transparency & Operator Trust

Added sections:
  - Hardware & Runtime Constraints (was [SECTION_2_NAME])
  - Development Workflow & Quality Gates (was [SECTION_3_NAME])
  - Governance (filled)

Removed sections: none

Templates requiring updates:
  - ✅ .specify/templates/plan-template.md — `Constitution Check` slot is
    generic; gates resolve against this file at plan time. No edit needed.
  - ✅ .specify/templates/spec-template.md — structure compatible with
    principles (offline/source-grounded constraints expressed as FRs/SCs).
  - ✅ .specify/templates/tasks-template.md — phase model compatible with
    Principle IV (Incremental MVP Delivery).
  - ✅ CLAUDE.md — project overview already consistent with constitution.

Follow-up TODOs: none.
-->

# TDU Offline Campus & Disaster Guide AI Constitution

## Core Principles

### I. Offline-First (NON-NEGOTIABLE)

The runtime system MUST operate without any internet connection. All models
(SLM, embedding model), the vector index (Chroma), the source Markdown
corpus, and the web application MUST reside on the Raspberry Pi 5 and be
loaded from local storage at startup.

- No external HTTP, DNS, or cloud-API calls are permitted on the request
  path. Telemetry, analytics, and license/heartbeat checks are likewise
  forbidden in the runtime.
- Build-time and provisioning-time network access (model downloads, package
  installs) is allowed; once provisioned, the device MUST function with the
  Wi-Fi/Ethernet interface disabled.
- Any future cloud integration (e.g., AWS Bedrock) MUST be an optional,
  feature-flagged enhancement that degrades cleanly to the offline path
  when connectivity is absent.

**Rationale**: The system is deployed for open-campus exhibitions and
disaster scenarios where connectivity is unreliable or unavailable.
Demonstrating offline operation is a primary value proposition.

### II. Source-Grounded Responses (RAG-First)

Every answer returned to a user MUST be produced by retrieving relevant
passages from the local Markdown corpus and conditioning the SLM on those
passages. The system MUST return the list of source documents used.

- Unanchored generation (model answering from parametric knowledge alone)
  is forbidden in production responses. If retrieval returns nothing
  relevant, the system MUST say so rather than fabricate.
- Source citations MUST be exposed in the API response (`sources` field)
  and rendered in the UI.
- Disaster-mode answers MUST come from disaster-related documents only;
  campus-mode answers from campus documents only. Mode scoping is enforced
  at retrieval time.

**Rationale**: The SLM running on edge hardware is small and prone to
hallucination. Grounding in vetted Markdown produced by the team is what
makes answers trustworthy — especially in disaster guidance, where wrong
information could endanger visitors.

### III. Edge-Resource Discipline

The system MUST fit within Raspberry Pi 5 + LLM8850 resource limits and
respond within interactive latency bounds for an exhibition setting.

- Component selection (SLM, embedding model, vector store) MUST be
  justified against measured memory footprint and inference latency on the
  target hardware before adoption.
- New features MUST NOT regress the end-to-end response time of an
  existing mode beyond the documented budget without explicit approval and
  a Complexity Tracking entry in the plan.
- Background work (indexing, model loading) MUST complete at startup or
  on-demand without blocking foreground requests beyond the latency
  budget.

**Rationale**: A pretty answer that arrives in 45 seconds is not usable on
an exhibition floor. Constraints come from hardware reality, not taste.

### IV. Incremental MVP Delivery

Work MUST progress through demonstrable increments, in this order, with
each step independently runnable and testable before the next is started:
local docs → SLM-only smoke test → FastAPI `/ask` endpoint → keyword RAG →
vector RAG (Chroma) → Web UI → Raspberry Pi systemd deploy → offline
verification.

- A later step MUST NOT be started while an earlier step is broken on the
  target hardware.
- Each step's "done" criterion is a manual demo (curl, browser, or
  device): it runs, returns plausible output, and can be shown to a third
  party.
- Tests are encouraged but not mandated; a passing manual demo is the
  minimum acceptance gate per step.

**Rationale**: This is a student exhibition project on novel hardware. A
working slice at every checkpoint is more valuable than a half-built full
stack, and de-risks the hardest unknowns (SLM behavior, latency) early.

### V. Transparency & Operator Trust

The user-facing surface MUST make the system's nature visible: that it is
offline, edge-hosted, and source-grounded.

- The web UI MUST display offline status, the active mode (campus /
  research lab / disaster), and the source files cited by each answer.
- The `/ask` API response MUST include `offline: true` and a `sources`
  array.
- When the system declines to answer (no relevant retrieval, mode
  mismatch), it MUST say so plainly rather than fall back to ungrounded
  output.

**Rationale**: The exhibition message — "this runs entirely on the Pi" —
only lands if the UI proves it. Trust in disaster guidance specifically
requires that visitors can see where an answer came from.

## Hardware & Runtime Constraints

- **Target device**: Raspberry Pi 5 with LLM8850 AI accelerator. All
  performance characterization MUST be measured on this hardware, not on
  developer laptops.
- **Application stack**: FastAPI (Python) for the HTTP layer; Chroma for
  vector storage; a local embedding model; a local SLM invoked via the
  LLM8850 path. Document corpus lives under `docs/` as Markdown.
- **Process model**: A single FastAPI process started by `systemd` on
  device boot, bound to `0.0.0.0:8000`, accessible from co-located
  browsers (kiosk or LAN).
- **Latency budget (target)**: interactive answer (first response shown to
  the user) within a few seconds for typical queries on the target
  hardware. Specific budgets are documented per feature in plan.md.
- **Open question to be resolved during planning**: the exact bridge
  between FastAPI and LLM8850 (subprocess, native binding, local HTTP)
  MUST be decided and recorded before Step 2 closes.

## Development Workflow & Quality Gates

- Spec-driven flow: features go through `/speckit-specify` →
  `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`. Skipping
  ahead is allowed only for trivial fixes (typos, doc edits).
- **Constitution Check gate (in plan.md)**: every implementation plan MUST
  enumerate which principles apply and confirm compliance, or record a
  justified exception in Complexity Tracking. A plan that violates
  Principle I (Offline-First) or Principle II (Source-Grounded) without
  written justification MUST NOT proceed to tasks.
- **Demo-on-device gate**: before a feature is considered shipped, it MUST
  be exercised end-to-end on the Raspberry Pi 5 with networking disabled.
  Passing tests on a developer machine alone is insufficient.
- **Source-of-truth corpus**: changes to `docs/*.md` are product changes,
  not housekeeping. They MUST be reviewed for accuracy by a human
  familiar with the underlying facts (campus layout, evacuation
  procedures) before merge.
- Commits are produced via the project's `speckit-git-*` hooks where
  configured; the auto-commit hook is opt-in per command.

## Governance

- This constitution supersedes ad-hoc conventions for this project. When
  another document conflicts with it, this file wins until amended.
- **Amendment procedure**: edits to this file go through `/speckit-
  constitution`, which produces a Sync Impact Report (above), bumps the
  version, and propagates changes to dependent templates.
- **Versioning policy** (semantic):
  - **MAJOR**: A principle is removed, redefined, or made materially less
    strict; or a backward-incompatible governance change.
  - **MINOR**: A new principle or governance section is added, or an
    existing one is materially expanded.
  - **PATCH**: Wording clarification, typo, or non-semantic refinement.
- **Compliance review**: every `/speckit-plan` run MUST evaluate the
  Constitution Check gate against this file. Reviewers of PRs that touch
  runtime behavior MUST flag suspected principle violations explicitly.
- **Runtime guidance**: project-level conventions, environment setup, and
  agent instructions live in `CLAUDE.md`. This constitution governs
  principles; `CLAUDE.md` governs day-to-day mechanics.

**Version**: 1.0.0 | **Ratified**: 2026-05-22 | **Last Amended**: 2026-05-22
