# Skima — Kenya Multi-Tier CBC/CBE & CBET Curriculum Studio

Skima is a multi-tier curriculum planning, scheduling, QA auditing, and document export studio built for Kenya's education architecture — spanning **Basic Education (KICD CBC/CBE)**, **TVET (CDACC CBET)**, **Teacher Training Colleges (DPTE/DSTE)**, and **Universities (CUE / KNQF)**.

## Key Features

- **Strict Multi-Track Schema Isolation**:
  - `KICD_CBC` — Scheme of Work & Lesson Plan (KICD, MoE, KNEC)
  - `CDACC_CBET` — Session & Training Plan with Units of Competency, Elements, Performance Criteria, Range Variables, PoE Evidence Requirements & `C / NYC` assessment (TVETA, CDACC, KNQA)
  - `TTC_DIPLOMA` — Practicum Scheme & Course Plan with dual pedagogical mastery + classroom practicum evidence
  - `UNIVERSITY_CUE` — Course Syllabus / Outline with `PLO → CLO` mapping, credit hours & delivery modes (CUE, KNQA)
- **Versioned Curriculum Graph Explorer**: Inspect canonical outcomes, Bloom domains, practical verb flags, `N:1` cross-cutting integration projects, Core Competencies, Core Values, PCIs, and SNE/accessibility modifiers.
- **Deterministic Term & Semester Scheduler**:
  - Configurable term length, slots/week, durations, Kenyan public holidays, half-term breaks, CAT/exam windows, practicum blocks, and workshop maintenance weeks.
  - Supports `1:N` splitting and `N:1` project integration.
  - Explicit **`DEFERRED_NEXT_TERM`** overflow ledger guaranteeing zero silent truncation (`scheduled + deferred === totalRequiredSlots`).
  - Lab/workshop seat capacity, equipment, and consumable constraint checks.
- **Bounded AI Orchestration & Provenance**:
  - Locks verbatim canonical outcome statements (`source_design_version`, `source_outcome_id`, `retrieval_confidence`, `human_review_status`).
  - Pluggable sovereign backends: **Local Deterministic** (100% offline, zero API fees), **Ollama Self-Hosted**, and **Cloud API (BYO key)**.
- **QA & Failure-Mode Lab**: Continuously audits and lets teams simulate & auto-remediate all 4 high-risk failure modes:
  1. Outcome Drift
  2. Assessment Mismatch
  3. Template Leakage (KICD ↔ CDACC)
  4. Silent Truncation
- **Workflow, RBAC & Offline-First Persistence**: `DRAFT → IN_REVIEW → APPROVED → ARCHIVED` lifecycle with SHA-256 immutable snapshots, multi-tenant letterhead branding, role-based approvals, and local **IndexedDB** storage with a sync queue.
- **Deterministic Exporters**: Tier-isolated `.xlsx`, landscape `.docx` (with institutional letterhead & signature block), JSON snapshots, and print-ready PDF (`@media print`) — gated by the Template Leakage Guard.

## Getting Started

```bash
npm install
npm run dev      # Start local dev server (http://localhost:5173)
npm run build    # Type-check and build production bundle into dist/
```

## Verification Suite

Run the deterministic engine checks across all four tracks, calendar overflow, and failure-mode guardrails:

```bash
npx esbuild tests/verify-engine.ts --bundle --platform=node --format=esm --outfile=tests/verify-engine.mjs && node tests/verify-engine.mjs
```
