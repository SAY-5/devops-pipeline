# Staging deploy contract

The `deploy-staging` job in `ci.yml` is the contract between the pipeline
and the staging environment. It runs only on pushes to `main` and only
after every other job has passed.

## What the job actually does in this repo

The job invokes `scripts/deploy-staging.sh` with `DRY_RUN=1` and the
just-built image tag. The script prints the deploy plan it would
execute and exits 0. **The pipeline is the product of this repo**;
wiring a real staging target is left as an extension.

## What a real wiring looks like

The Azure DevOps companion at `azure-pipelines/azure-pipelines.yml`
shows the equivalent stage with an Azure App Service deployment job.
For GitHub Actions the canonical approach is:

1. Replace the `Run idempotent staging deploy (stub)` step with the
   Azure CLI login and `az webapp config container set`:

   ```yaml
   - uses: azure/login@v2
     with:
       creds: ${{ secrets.AZURE_CREDENTIALS }}
   - uses: azure/webapps-deploy@v3
     with:
       app-name: my-staging-app
       images: ghcr.io/${{ github.repository }}:${{ github.sha }}
   ```

2. Configure the staging environment in
   `Settings -> Environments -> staging` with an approver gate and
   the relevant secrets (`AZURE_CREDENTIALS` plus any app-specific
   config).

3. Keep the existing `environment: staging` line on the
   `deploy-staging` job; that's the hook the approver gate plugs into.

## Why a stub here

This repository's deliberate scope is the canonical CI/CD shape: lint
-> typecheck -> unit -> e2e -> a11y -> build -> deploy. The stub keeps
the deploy step real (it runs, it prints, it exits cleanly, it's gated
on the same `environment: staging`) without binding the demonstration
to an Azure tenant the reader does not have.

## Idempotency

The script is structured so that re-running it with the same
`IMAGE_TAG` is a no-op against any real target. The plan it prints
explicitly notes the rolling-restart, health-gated deploy steps that a
production wiring would perform.
