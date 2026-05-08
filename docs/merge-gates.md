# Merge gates

The `main` branch is intended to be guarded by GitHub branch protection
rules so that no commit lands without all CI checks passing.

## Required status checks

These six checks must be required for a merge into `main`:

- `lint`
- `typecheck`
- `unit-test`
- `e2e-test (chrome)` (and the `firefox` and `edge` matrix legs)
- `a11y-test`
- `build-image`

The `deploy-staging` job runs on push to `main` only and is therefore
**not** a required check on PRs (it is the consequence of a merge, not
a precondition of one).

## Applying the protection rules

Branch protection is an account-level operation; this repository does
not auto-apply it. The owner runs the following once after the
repository is created and the first green build has produced the
required check names:

```bash
gh api -X PUT \
  repos/SAY-5/devops-pipeline/branches/main/protection \
  -F required_status_checks.strict=true \
  -F 'required_status_checks.contexts[]=lint' \
  -F 'required_status_checks.contexts[]=typecheck' \
  -F 'required_status_checks.contexts[]=unit-test' \
  -F 'required_status_checks.contexts[]=e2e-test (chrome)' \
  -F 'required_status_checks.contexts[]=e2e-test (firefox)' \
  -F 'required_status_checks.contexts[]=e2e-test (edge)' \
  -F 'required_status_checks.contexts[]=a11y-test' \
  -F 'required_status_checks.contexts[]=build-image' \
  -F enforce_admins=false \
  -F required_pull_request_reviews.dismiss_stale_reviews=true \
  -F required_pull_request_reviews.required_approving_review_count=1 \
  -F restrictions= \
  -F allow_force_pushes=false \
  -F allow_deletions=false
```

## Why these rules

- **`strict=true`** forces the PR branch to be up to date with `main`
  before merge. This eliminates the "green on a stale base" class of
  bug where a PR passes against an old `main` and breaks immediately
  on merge.
- **`dismiss_stale_reviews=true`** means an approval is invalidated
  when the PR receives new commits. Reviews are tied to a specific
  diff, not to the PR identity.
- **`required_approving_review_count=1`** is a soft floor. Increase
  for org-internal forks that require two-person sign-off.
- **`enforce_admins=false`** is deliberate for a single-owner
  portfolio repository. In an org context, set this to `true` so the
  rules apply to the owner as well.
- **`allow_force_pushes=false`** prevents a force-push from rewriting
  reviewed history.

## Verification

After applying the rules:

```bash
gh api repos/SAY-5/devops-pipeline/branches/main/protection | jq '.required_status_checks.contexts'
```

The output should be the eight check names listed above.
