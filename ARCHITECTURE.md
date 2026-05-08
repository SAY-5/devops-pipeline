# Architecture

## Pipeline DAG

```
push or pull_request
        |
        +-- lint        ----+
        +-- typecheck   ----+
        +-- unit-test   ----+--> e2e-test (matrix: chrome, firefox, edge)
                            |    a11y-test
                            |
                            +--> build-image
                                       |
                                       +--> deploy-staging   (push to main only)
```

Dependency rules:

- `lint`, `typecheck`, and `unit-test` run in parallel. None depends on
  the others; a regression in any one kills the run independently.
- `e2e-test` (browser matrix) and `a11y-test` both wait on
  `[lint, typecheck, unit-test]`. They run in parallel with each
  other.
- `build-image` waits on both acceptance jobs (`e2e-test`,
  `a11y-test`).
- `deploy-staging` waits on `build-image` and is gated on
  `github.event_name == 'push' && github.ref == 'refs/heads/main'`.
  It is never required for a PR check; it is the consequence of a
  merge.

## The coverage gate

`jest.config.ts` configures global thresholds: 80 % lines, 75 %
branches, 80 % functions, 80 % statements. Jest exits non-zero when
any threshold is missed, which fails the `unit-test` job.

The numbers are sized to the codebase (~200 production lines):

- Dropping a single route handler from the test plan (~10 lines) trips
  the 80 % lines floor.
- Dropping one error-path test (a `should reject 422` assertion) trips
  the 75 % branches floor while leaving lines unchanged. Branch
  coverage is the lever for catching missing error tests.

See `docs/coverage.md` for how to interpret an LCOV regression.

## Branch protection

`docs/merge-gates.md` documents the `gh api` command to set the
required status checks. The deliberate choices:

- `strict=true` (PR branch must be up to date before merge) — closes
  the "green on stale base" gap.
- `dismiss_stale_reviews=true` — a review applies to a specific diff,
  not a PR identity.
- `enforce_admins=false` — appropriate for a single-owner portfolio
  repo. Set `true` for org use.
- `allow_force_pushes=false` — keeps reviewed history.

`deploy-staging` is **not** required because it cannot run on a PR; it
runs after merge. Required-check sets must therefore stop at
`build-image`.

## Dual pipeline architecture

The repository carries two equivalent pipelines:

|                              | GitHub Actions                       | Azure DevOps                                                    |
| ---------------------------- | ------------------------------------ | --------------------------------------------------------------- |
| Path                         | `.github/workflows/ci.yml`           | `azure-pipelines/azure-pipelines.yml`                           |
| Status                       | Canonical, runs on every push and PR | Documented mirror, not validated against a tenant               |
| Job set                      | 7 jobs                               | 7 stages / jobs, 1:1 mapped                                     |
| Container registry           | GHCR via `docker/login-action`       | Azure ACR (left as wiring for the reader)                       |
| Server lifecycle for Cypress | `cypress-io/github-action@v6`        | bash block (`node dist/server.js &` plus curl-poll)             |
| Coverage upload              | `actions/upload-artifact@v4`         | `PublishCodeCoverageResults@2` plus `PublishPipelineArtifact@1` |

The mirror is shipped because Azure DevOps is the natural target for
many enterprise teams; the structure is what's portable. See
`azure-pipelines/README.md`.

## Test architecture

Three test layers, three different fault classes:

| Layer           | Tool                                     | Fault class caught                                    |
| --------------- | ---------------------------------------- | ----------------------------------------------------- |
| Unit            | Jest + supertest, mocked store           | Logic bugs, validation gaps, error envelope shape     |
| e2e             | Cypress (chrome / firefox / edge)        | Wire-protocol regressions, content-type, status codes |
| a11y / contract | cypress-axe (used as a contract checker) | Drift in the error envelope shape across endpoints    |

`cypress-axe` is repurposed: instead of scanning a DOM (the demo app
is API-only), the `a11y.cy.ts` spec asserts envelope-shape consistency
across `404` and `422` responses. When the demo app gains a real UI,
this file becomes a classic `cy.injectAxe()` + `cy.checkA11y()` spec
without any other change to the pipeline.

## What's deliberately not here

- **Kubernetes.** Out of scope. The artifact is a single container
  image. See `SAY-5/kube-deploy` for that variant.
- **Live Azure DevOps wiring.** The mirror is structural; binding it
  to a tenant is a deployment concern, not an architectural one.
- **Monorepo tooling.** `pnpm-workspace.yaml`, Nx, Turbo, and friends
  are absent on purpose. One service, one pipeline.
- **Production app.** The store is in-memory. Replacing it with a
  Postgres-backed implementation is a one-file change in
  `src/store/`.
- **Canary or blue-green deploys.** Single staging environment.
- **Rollback automation.** Rollback is manual via SHA tags in GHCR.
- **Observability stack.** No metrics, no traces, no aggregated logs.
  GitHub Actions logs and uploaded artifacts are the entire
  post-mortem surface.
