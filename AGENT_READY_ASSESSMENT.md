# Agent-Ready Assessment: potber-api

Assessed on 2026-12-26 at `e23f70f` (v3.6.1). Previous assessment: 2026-12-05, 69/100.

## Codebase Snapshot: potber-api

- **Primary language/framework**: TypeScript / NestJS 11
- **Language tier**: gradually-typed (`noImplicitAny: true`, `strictNullChecks: false`)
- **Commit count**: 489
- **Contributors**: 6
- **Source files**: 107
- **Test files**: 33 (ratio: 31%), 246 tests
- **CI/CD**: GitHub Actions (pull-request, codeql, staging, production)
- **Agent instructions**: `AGENTS.md`, 70 lines, canonical
- **Domain context**: absent, no ADRs
- **Linting config**: ESLint flat config, Prettier
- **Quality gates**: L2 -- complexity (10), duplication (2%) and dead code (0) fail CI on absolute thresholds; 4 inline complexity suppressions, no baseline or merge-base comparison
- **README**: present, 129 lines

`recon.sh` suggested L3 because of `fetch-depth: 0` in CI, but no check compares against the merge-base.

## Overall Agent-Ready Score: 74/100

**Rating: Agent-Assisted** (agents work well with human oversight)

| Dimension                 | Weight | 2026-12-05 | 2026-12-26 | Weighted |
| ------------------------- | ------ | ---------- | ---------- | -------- |
| Type Safety               | 20%    | 54         | 60         | 12.0     |
| Test Foundation           | 15%    | 64         | 71         | 10.7     |
| Documentation & Context   | 15%    | 72         | 72         | 10.8     |
| Code Clarity              | 15%    | 79         | 80         | 12.0     |
| Architecture Clarity      | 15%    | 86         | 86         | 12.9     |
| Feedback Loops            | 10%    | 66         | 88         | 8.8      |
| Consistency & Conventions | 5%     | 68         | 82         | 4.1      |
| Change Safety             | 5%     | 66         | 62         | 3.1      |
| **Total**                 | 100%   | **69**     | **74**     |          |

## Quality Gate Maturity

**Quality gates**: L2 -- complexity (10), duplication (2%) and dead code (0) fail CI on absolute thresholds; 4 inline complexity suppressions, no baseline or merge-base comparison

## Main Findings

1. **Failing checks did not block merging.** The `main` ruleset required a pull request but no status checks. Fixed on 2026-12-26, after scoring.
2. **`posts.services.ts` is the least tested service**: 58% of lines, 37% of branches. `bookmarks.service.ts` covers 55% of branches.
3. **`strictNullChecks` is off.** Enabling it reports 249 errors, 97 of them outside tests. Posts, bookmarks and threads account for 70.
4. **`posts` and `threads` depend on each other**, resolved lazily through `ModuleRef`. The previous assessment missed this.

## Dimension Details

- **Type Safety (60)**: `tsc` in CI, `class-validator` at the API boundary, no `@ts-ignore`, 16 uses of `any`, most of them `@Request() request: any`. Held back by `strictNullChecks`.
- **Test Foundation (71)**: 86% lines and 77% branches, enforced in CI. 20 test files boot real modules, few mocks, no skipped tests. No property-based or mutation tests. One placeholder test.
- **Documentation (72)**: concise and accurate `AGENTS.md`, slightly behind recent changes. No glossary, `ARCHITECTURE.md` or ADRs.
- **Code Clarity (80)**: 59 lines per file on average, one file over 500 (`private-messages.service.ts`, 523). Capped at 80 below L3.
- **Architecture Clarity (86)**: nine domain slices with the same layout and thin controllers.
- **Feedback Loops (88)**: PR checks take about a minute. Pre-commit hooks, CodeQL, dependency audit, Dependabot, image build, coverage comments.
- **Consistency (82)**: lint and format enforced in CI and applied on commit. No architectural lint rules.
- **Change Safety (62)**: NestJS module boundaries, no migrations, quick rollback by redeploying a tag. Held back by the circular dependency, missing required checks and no feature flags.

## Roadmap

**Done together with this report**

- Require passing checks on `main`
- Raise the coverage floor to 84/75/90/84
- Replace the placeholder test, update `AGENTS.md`, fix the login example

**Next**

- Test creating and editing posts
- Fix bookmarking a post twice, which returns "post does not exist"
- Replace `@Request() request: any` with `ExpressRequest`

**Later**

- Enable `strictNullChecks`, starting with the smaller domains
- Remove the circular dependency between `posts` and `threads`
- Compare complexity and duplication against the merge-base (L3)
- Record durable decisions as short ADRs

---

_Generated with the codebase-readiness skill. Scores involve judgement; treat differences of a few points as noise._
