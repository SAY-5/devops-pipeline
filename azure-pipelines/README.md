# Azure DevOps mirror

`azure-pipelines.yml` is the Azure DevOps Pipelines equivalent of the
canonical GitHub Actions workflow at `.github/workflows/ci.yml`.

The two pipelines have a 1:1 job set:

| GitHub Actions job  | Azure DevOps stage / job                      |
| ------------------- | --------------------------------------------- |
| `lint`              | `Validate` -> `Lint`                          |
| `typecheck`         | `Validate` -> `Typecheck`                     |
| `unit-test`         | `Validate` -> `UnitTest`                      |
| `e2e-test` (matrix) | `Acceptance` -> `E2E` (matrix)                |
| `a11y-test`         | `Acceptance` -> `A11y`                        |
| `build-image`       | `Build` -> `BuildImage`                       |
| `deploy-staging`    | `DeployStaging` -> `Staging` (deployment job) |

## Status

This pipeline has **not been validated against a real Azure DevOps tenant**.
The structure mirrors the canonical GitHub Actions pipeline and is
documented here as a reference for org-internal Azure DevOps users who
already have an organisation, project, and self-hosted or Microsoft-hosted
agents available.

## Enabling the pipeline

1. Create an Azure DevOps project, or pick an existing one.
2. Pipelines -> New pipeline -> GitHub -> select this repository.
3. When asked for the configuration source, choose
   `Existing Azure Pipelines YAML file` and point it at
   `/azure-pipelines/azure-pipelines.yml`.
4. Approve the pipeline run on first execution.
5. Add a `staging` environment in Pipelines -> Environments and gate it
   behind the approvers your team requires.

## Local validation (optional)

If you have the Azure CLI with the `azure-devops` extension installed,
you can statically validate the YAML before pushing:

```bash
az pipelines validate --yaml azure-pipelines/azure-pipelines.yml
```

Without an Azure DevOps tenant you can still YAML-lint the file, e.g.
with `yamllint`:

```bash
yamllint azure-pipelines/azure-pipelines.yml
```

## Differences vs. GitHub Actions

The Azure DevOps mirror diverges from the GitHub pipeline in three
mechanical ways only — there is no functional difference:

- **Task names.** `actions/setup-node@v4` becomes `NodeTool@0`,
  `pnpm/action-setup` becomes `npm install -g pnpm`.
- **Server lifecycle.** GitHub Actions uses
  `cypress-io/github-action@v6` to start/stop the server. The Azure
  mirror does this with a small bash block (`node dist/server.js &`,
  curl-poll `/healthz`, kill the PID after Cypress finishes).
- **Artifact upload.** `actions/upload-artifact@v4` becomes
  `PublishPipelineArtifact@1`. Coverage uploads also use
  `PublishCodeCoverageResults@2`.

The Docker push and GHCR step is omitted from the Azure mirror because
container registry destinations are environment-specific. Wire your own
ACR (Azure Container Registry) push into the `Build` stage when you
adopt this file.
