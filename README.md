# devops-pipeline

A small Node.js demo app and the canonical CI/CD pipeline that validates
it. The pipeline is the project; the demo app is its load-bearing
fixture.

## What this studies

The shape of a real CI/CD pipeline that gates a Node.js service:

```
push / pull_request
        |
        v
  +-----+-----+    parallel
  |  lint     |
  |  typecheck|
  |  unit-test|  -- coverage gate (80% lines, 75% branches)
  +-----+-----+
        |
        v
  +-----+-----+    parallel
  |  e2e-test |  Cypress on chrome / firefox / edge
  |  a11y-test|  cypress-axe contract checks
  +-----+-----+
        |
        v
  +-----------+
  | build-img |  Docker buildx (linux/amd64), GHCR push on main
  +-----+-----+
        |
        v        only on push to main
  +-----------+
  | deploy-   |  scripts/deploy-staging.sh, environment: staging
  | staging   |
  +-----------+
```

The shape — coverage thresholds as a regression gate, a matrix of e2e
browsers, an a11y stage, and a single staging deploy gated on every
preceding job — is the thing being studied. Two equivalent expressions
of it are checked into the repo: a primary GitHub Actions workflow at
`.github/workflows/ci.yml`, and an Azure DevOps mirror at
`azure-pipelines/azure-pipelines.yml`. The two have a 1:1 job set; only
the YAML dialect differs.

## The demo app

A todo list HTTP API in Express + TypeScript + Zod. CRUD endpoints
(`POST/GET/PUT/DELETE /todos`, `GET /todos/:id`) plus a `GET /healthz`
liveness probe. A request-id middleware threads `x-request-id` through
every response; a typed error envelope (`{ error: { code, message,
requestId, details? } }`) is returned by every error path.

The app is small on purpose. The point is that the pipeline runs
against real source code, with meaningful coverage of real branches —
not a placeholder.

## Coverage

From the most recent green local run (committed `coverage/lcov.info`
and `coverage/coverage-summary.json`):

| Metric     | Result            | Threshold |
| ---------- | ----------------- | --------- |
| Lines      | 100 % (99 / 99)   | 80 %      |
| Statements | 100 % (101 / 101) | 80 %      |
| Functions  | 100 % (20 / 20)   | 80 %      |
| Branches   | 89.47 % (17 / 19) | 75 %      |

47 Jest unit tests across 5 suites. 10 Cypress specs (6 CRUD lifecycle,
4 error envelope contract checks).

## Quickstart

```bash
pnpm install
pnpm test                     # unit tests + coverage gate
pnpm typecheck                # tsc --noEmit
pnpm lint && pnpm format:check
pnpm e2e                      # build + boot + cypress chrome
pnpm deploy-staging-dryrun    # print the staging deploy plan
```

Local Cypress runs need the Cypress binary cached
(`pnpm exec cypress install` once per machine). CI caches it on
`pnpm-lock.yaml`.

## Layout

```
.
├── src/                         demo app (Express + Zod)
│   ├── app.ts                   express factory
│   ├── server.ts                bootstrap
│   ├── routes/todos.ts          CRUD handlers
│   ├── store/memory.ts          in-memory store (replaceable)
│   └── lib/                     validation, error envelope, request id
├── tests/unit/                  Jest unit tests (47 cases)
├── cypress/e2e/                 Cypress specs
│   ├── todos.cy.ts              CRUD lifecycle
│   └── a11y.cy.ts               error envelope contract
├── .github/workflows/
│   ├── ci.yml                   the canonical pipeline
│   └── pr-checks.yml            coverage comment on PRs
├── azure-pipelines/             Azure DevOps mirror + README
├── docs/
│   ├── coverage.md
│   ├── merge-gates.md
│   └── staging-deploy.md
├── scripts/deploy-staging.sh    idempotent staging deploy stub
├── Dockerfile                   multi-stage build artifact
├── docker-compose.yml           local app + cypress (gated)
├── jest.config.ts               coverage threshold gate
└── cypress.config.ts
```

## What this is _not_

- **Not a Kubernetes deploy.** The build artifact is a single container
  image. See `SAY-5/kube-deploy` for the equivalent project at
  Kubernetes scope.
- **Not validated against a real Azure DevOps tenant.** The mirror
  pipeline is documented as a structural reference; see
  `azure-pipelines/README.md`.
- **Not a monorepo.** Single Node app. The `pnpm-workspace.yaml`
  scaffolding is intentionally absent.
- **Not a production app.** The todos app is a fixture for the
  pipeline. The store is in-memory and resets on restart.
- **Not a canary or blue-green deploy.** Single staging environment.
- **Not rollback automation.** Rollback is manual via the previous SHA
  tag in GHCR.
- **Not observability beyond GitHub Actions logs.** No metrics, no
  tracing, no log aggregation. The artifact uploads (coverage, Cypress
  videos, Cypress screenshots on failure) are the entire post-mortem
  surface.

## Where to look first

- `.github/workflows/ci.yml` — the pipeline.
- `docs/merge-gates.md` — the branch protection rules to apply once.
- `docs/coverage.md` — what the threshold gate catches and how to
  read a regression.
- `ARCHITECTURE.md` — pipeline DAG, threshold rationale, deliberate
  omissions.
