# Coverage

## Thresholds

Configured in `jest.config.ts`:

| Metric     | Threshold | Rationale                                                                                                                                                                             |
| ---------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lines      | 80 %      | A regression that drops one full route handler (~10 lines) from the test plan trips the gate.                                                                                         |
| Branches   | 75 %      | Branch coverage is the lever for catching missing error-path tests; 75 % allows for a small number of defensive branches that intentionally fall through to the global error handler. |
| Functions  | 80 %      | Every public function should have at least one test exercising it.                                                                                                                    |
| Statements | 80 %      | Tracks lines closely; kept aligned with the lines threshold.                                                                                                                          |

A failing threshold causes `pnpm test` to exit non-zero, which fails the
`unit-test` job in CI.

## What the gate catches

The 80 / 75 thresholds are calibrated to the size of this codebase
(roughly 200 production lines). The regressions they catch in practice:

- A new route added without a test (drops functions and lines together).
- An error branch made unreachable by a refactor (drops branches
  without changing lines).
- A deletion of a test file (drops the metric the deleted test
  exercised, usually branches first).

## Reports

Two reporters are configured:

- `text-summary` prints to the job log and is the canonical "did
  coverage hold?" signal in CI output.
- `lcov` writes `coverage/lcov.info` and `coverage/lcov-report/`. The
  `unit-test` job uploads the `coverage/` directory as an artifact named
  `coverage-lcov` retained for 14 days.
- `json-summary` writes `coverage/coverage-summary.json`, which the
  `pr-checks.yml` workflow consumes via `MishaKav/jest-coverage-comment`
  to post a coverage diff on every PR.

## Reading an LCOV regression

`coverage/lcov-report/index.html` is the entry point. The columns to
watch:

1. **% Branches** — the most diagnostic metric. A drop here without a
   drop in lines means a previously-covered conditional has lost its
   test, often via deletion of a `should reject` style test.
2. **Uncovered Lines** — direct line references into `src/`. Click
   through to see the specific gap.

A drop of more than 2 percentage points on lines or branches between
two consecutive `main` builds is treated as a regression that should be
investigated before the next merge.

## Reproduction

```bash
pnpm install
pnpm test
open coverage/lcov-report/index.html
```

The committed README cites the latest coverage numbers from a green
`main` build.
