# Agent-Ready Assessment: potber-api

## Codebase Snapshot: potber-api

- **Primary language/framework**: TypeScript / NestJS 11
- **Language tier**: gradually-typed (TypeScript with `strictNullChecks: false`, `noImplicitAny: false`)
- **Commit count**: 466
- **Contributors**: 6 (3 human, incl. aliases; + dependabot)
- **Source files**: 106–111 (`src/**/*.ts`, excluding specs)
- **Test files**: 24–29 `*.spec.ts` (ratio: ~24–27%)
- **CI/CD**: GitHub Actions (`pull-request.yml`, `staging.yml`, `production.yml`) via reusable `potber/.github` workflows
- **Agent instructions**: `AGENTS.md` (65 lines, canonical, no CLAUDE.md duplicate)
- **Domain context**: none (no CONTEXT.md / CONTEXT-MAP.md / docs/; no ADR directory)
- **Linting config**: ESLint (flat config, `@typescript-eslint` recommended) + Prettier (`eslint-plugin-prettier/recommended`)
- **Quality gates**: **L0 — no complexity, duplication, or dead-code tooling detected** (a Jest `coverageThreshold` regression floor exists, but that is a test gate, not a structural gate)
- **README**: present, 128 lines

---

## Overall Agent-Ready Score: 69/100
**Rating: Agent-Supervised (top of band, bordering Agent-Assisted)**

This codebase is unusually well-organized for its size — clean vertical domain slices, tiny focused files, a concise high-signal AGENTS.md, and CI-enforced coverage make most changes verifiable with light human oversight. The main brakes on autonomy are the intentionally non-strict type system, a modest test-file ratio, the absence of any structural quality gate (L0), and no pre-commit hooks.

### Score Breakdown (statically-typed weight table)

| Dimension                 | Weight | Score   | Weighted |
|---------------------------|--------|---------|----------|
| Type Safety               | 20%    | 54/100  | 10.8     |
| Test Foundation           | 15%    | 64/100  | 9.6      |
| Documentation & Context   | 15%    | 72/100  | 10.8     |
| Code Clarity              | 15%    | 79/100  | 11.9     |
| Architecture Clarity      | 15%    | 86/100  | 12.9     |
| Feedback Loops            | 10%    | 66/100  | 6.6      |
| Consistency & Conventions | 5%     | 68/100  | 3.4      |
| Change Safety             | 5%     | 66/100  | 3.3      |
| **TOTAL**                 | 100%   |         | **69/100** |

---

## The Stripe Benchmark

Stripe merged 1,000+ AI-generated PRs in a week because verifying a PR there — fast CI, strict types, comprehensive tests — takes minutes. potber-api satisfies much of this asymmetry (fast CI, enforced coverage, integration-style tests, crisp navigation) but leaves two verification holes open: the type checker is deliberately permissive, and no gate stops structural debt from accreting under agent-paced change.

---

## Quality Gate Maturity: L0

**Quality gates:** L0 — no complexity, duplication, or dead-code tooling detected

No complexity, duplication, or dead-code checks are configured, so agents can add all three without CI objecting. The Jest `coverageThreshold` (68/50/68/68, documented as a ratchet just below current coverage) is a genuine *test* regression floor — valuable, but it does not cover structural debt.

---

## Critical Findings

No dimension scored below 40. There are no agent-blocking failures — every weak area is a "raise the ceiling" improvement rather than a "fix before agents can work" gap.

---

## Verification Cost Profile

| Signal | Status | What it means |
|--------|--------|----------------|
| Tests run in < 10 min | ✓ | Small suite + SWC transform; parallel CI jobs |
| Security scanning automated | ✗ | No CodeQL/Snyk; Dependabot (weekly) covers deps only |
| Property-based tests present | ✗ | Oracle tests happy/known paths only |
| Reproducible dev state (seeds/factories) | ✓ | MSW fixtures replay recorded forum HTML/XML |
| Coverage reported on PRs | ~ | Enforced in CI via threshold; no PR delta comment |
| Structural debt gate blocks new/worsened findings (L3+) | ✗ | L0 — complexity/duplication/dead code ungated |

**Verification bottleneck:** The permissive type system combined with no structural gate. `strictNullChecks`/`noImplicitAny` off means null/undefined and shape errors survive `tsc`, and nothing mechanically prevents complexity or dead code from growing — so a slice of correctness still falls to human review.

---

## Improvement Roadmap

### Quick Wins (1-2 days each)
- Add a **pre-commit hook** (Husky + lint-staged) running `lint` + `format` + `tsc --noEmit` — lifts Consistency and Feedback Loops into the 61–80 band.
- Enable **ESLint `complexity`** + **`sonarjs/cognitive-complexity`** and add **`jscpd`** — moves quality gates from L0 toward L2/L3 and unlocks the Code Clarity top band.
- Turn the `no-explicit-any` rule back on at `warn` (any usage is already near-zero: 16 occurrences) to prevent regressions the AGENTS.md already asks for.
- Add **CodeQL** (free for this repo) to cover the security dimension agents can silently violate.
- Post coverage **delta on PRs** (the data is already produced).

### High-Value Investments (1-4 weeks each)
- Add **`knip`** for reliable dead-code/unused-export detection and wire all three structural checks into PR CI with **merge-base-aware blocking** (L3). Baseline existing debt rather than forcing cleanup.
- Raise the **test-file ratio** from ~27% toward 40%+, prioritizing the larger services (`private-messages.service.ts` 520 lines, `posts.services.ts` 397) that currently concentrate churn.
- Introduce **targeted strictness**: flip `strictNullChecks: true` module-by-module (NestJS supports incremental tightening), closing the biggest Type Safety gap without a big-bang migration.

### Long-Term Architecture (Ongoing)
- Add an `ARCHITECTURE.md` and lightweight ADRs (e.g., "why strict is off", "why no DB migrations") so durable decisions aren't re-litigated by agents.
- Consider a feature-flag mechanism for riskier agent-authored behavior changes.

---

## Dimension Details

### Test Foundation & Feedback Loops

**Test Foundation — Score: 64/100**

Evidence
- Test-to-source ratio: ~24–29 `*.spec.ts` / ~106–111 source = **~27%**
- Coverage configuration: present — Jest `coverageThreshold` global 68/50/68/68, documented as a ratchet (actual ~70/53/71/70)
- CI coverage enforcement: **yes** (`npm_test-coverage` reusable workflow on every PR)
- Test pyramid: **integration-leaning** — tests boot real NestJS modules via `Test.createTestingModule`, upstream forum mocked with MSW fixtures (10 integration-style files)
- Flaky signals: 0 commits; skipped tests: 0
- Mock/stub density: **low** (7 `jest.fn`/`jest.mock` — MSW used instead of hand-stubbing)
- Property-based / mutation testing: absent

Strengths: CI-enforced coverage with an honest ratchet; realistic integration tests over heavy mocking; zero flakiness/skips.
Gaps: Modest file ratio holds the ceiling; no property-based/mutation testing; larger services under-covered relative to their size.

**Feedback Loops — Score: 66/100**

Evidence
- CI platform: GitHub Actions; 3 **parallel** jobs (types, lint, test-coverage)
- Estimated pipeline: **<5 min** (small codebase, SWC transform)
- Pre-commit hooks: **absent** (no `.husky/`, no lint-staged)
- Coverage reporting: in CI (threshold gate); no PR delta comment
- Security scanning: absent; **Dependabot** weekly (+3)
- Quality-gate actionability/reproducibility: same `npm run` commands documented in AGENTS.md for local use (good), but no structural gate exists

Strengths: Fast, parallel, multi-signal CI; local commands match CI and are documented.
Gaps: No pre-commit hooks (caps the band); no security/SAST scanning; no coverage delta surfaced on PRs.

### Documentation & Context

**Score: 72/100**

Evidence
- Agent instructions: canonical `AGENTS.md`, **65 lines**, no CLAUDE.md conflict; sections: Commands, Architecture, Conventions, Gotchas, Testing, Environment
- Content profile: directive-dense, ~0% code-example bloat, delegates env detail to README — **directive-index role, not tutorial**
- ARCHITECTURE.md: absent as a file, but AGENTS.md contains a real **codemap** (domain list, per-domain layout, request flow controller→service→HttpService→XmlJsService→resource DTO)
- Domain context / ADRs: **none**
- Topic docs: none (testing/conventions folded concisely into AGENTS.md)
- README: 128 lines — setup, env, CORS, auth, running, tests
- Coherence: no duplication, no conflicts, no broken references

Strengths: One of the best small-repo AGENTS.md files — concise, actionable, accurate gotchas (encoding, strict-off, optional user-config, no migrations).
Gaps: No standalone ARCHITECTURE.md, no ADRs for consequential/surprising decisions, no domain glossary.

### Code Clarity & Consistency

**Code Clarity — Score: 79/100** (capped at 80 by L0 gates)

Evidence
- Average file size: **~58 lines**
- Files over 500 lines: **1–2** (`private-messages.service.ts` 520; a 371-line spec-include helper)
- God files (>1000): **0**
- Catch-all directories: none of significance (`utility/` holds 2 transformers + 1 helper)
- Naming: **excellent** — load-bearing, uniform suffix conventions (`*.controller.ts`, `*.service.ts`, `*.resource.ts`, `*.guard.ts`…)
- Structural gate coverage: complexity none / duplication none / dead code none — **L0**

Strengths: Tiny, single-responsibility files; path reveals purpose; near-perfect SRP.
Gaps: No structural quality gate, so file/function growth is unchecked — the only thing between this and 81+.

**Consistency & Conventions — Score: 68/100**

Evidence
- Linter: ESLint flat config, `@typescript-eslint` recommended — **CI-enforced** (`lint` job)
- Formatter: Prettier via `eslint-plugin-prettier/recommended` — enforced through lint
- Pre-commit hooks: **absent**
- Custom/architectural linters: none (naming conventions enforced by convention + review, not lint)
- Lint-debt treatment: no baseline; 3 rules disabled (`no-explicit-any`, `explicit-function-return-type`, `explicit-module-boundary-types`) — a deliberate, documented choice, well under the 20% threshold

Strengths: Both lint and format enforced in CI; clean config.
Gaps: No pre-commit hooks; `no-explicit-any` disabled removes a guardrail the AGENTS.md otherwise relies on socially; no architectural lint rules to encode the (strong) conventions mechanically.

### Type Safety, Architecture & Change Safety

**Type Safety — Score: 54/100**

Evidence
- Language tier: gradually-typed — `strictNullChecks: false`, `strictBindCallApply: false`, `noImplicitAny` effectively off
- `any` usage: **16** occurrences (low), but `no-explicit-any` lint rule disabled
- `@ts-ignore`/`@ts-expect-error`: **0**
- Runtime validation: **strong** — `class-validator` DTOs through shared `validationPipe` at inbound boundaries (14 files); Swagger `@ApiProperty` resources as OpenAPI source of truth
- CI enforcement: **yes** — `tsc --noEmit` runs on every PR
- DB-level invariants: n/a (no migrations; idempotent libSQL table)

Strengths: Boundary validation via class-validator is real runtime safety; CI type-checks; escape hatches near zero despite the rule being off.
Gaps: Non-strict compiler means null/undefined bugs survive `tsc`; no OpenAPI-generated typed clients. (The strict-off choice is intentional and documented — this score reflects the resulting agent risk, not a mistake.)

**Architecture Clarity — Score: 86/100**

Evidence
- Directory structure: **domain-organized vertical slices** — 9 domains (`auth`, `boards`, `board-categories`, `bookmarks`, `posts`, `threads`, `private-messages`, `users`, `user-configuration`) each in its own subtree with `controllers/ services/ resources/ config/`
- Domain boundaries in filesystem: **yes**; root-level leakage within domains ~0%
- Service/domain layer: thin controllers, logic in services — clearly present
- God objects: 0
- Shared infra cleanly separated (`http`, `xml-api`, `encoding`, `validation`, `monitoring`)
- Scoped agent instructions / CONTEXT-MAP: none (single root AGENTS.md)

Strengths: Each domain is independently navigable and reason-about-able in isolation — ideal for scoped agent work.
Gaps: No per-domain scoped instructions or context map; cross-domain dependencies are implicit via imports rather than declared.

**Change Safety — Score: 66/100**

Evidence
- Co-change coupling: **low** — top churn is `package.json`/`package-lock.json`/`CHANGELOG.md` (expected); source churn spread across domain services
- Highest-churn source: `threads.service.ts` (31), `posts.services.ts` (31), `threads.controller.ts` (26)
- Feature flags: **absent** (0 usages); `user-configuration` degrades gracefully to 503 when unconfigured
- Migrations: **none** — libSQL table created idempotently on startup (no destructive-migration risk)
- Module boundaries: **enforced via NestJS modules + DI**
- Debt guard: **none (L0)** — CI does not block new/worsened complexity/duplication/dead code

Strengths: DI-enforced module boundaries, low coupling, no risky schema migrations, graceful optional-feature degradation.
Gaps: No feature-flag infrastructure for safe incremental rollout; no structural debt guard caps this at 80.

---

## What "Agent-Ready" Means

AI agent work doesn't eliminate verification — it relocates it. An agent-ready codebase maximizes automated verification and minimizes the cost per change: tests are the oracle, type systems reduce verifier noise, documentation makes intent verifiable, small files bound the verification surface, fast feedback enables iteration, and security scanning extends coverage. Each item in the Improvement Roadmap raises the verification ceiling — reducing manual review burden while increasing confidence in every agent-produced change.

---
*Generated by codebase-readiness skill — agent-skills*
