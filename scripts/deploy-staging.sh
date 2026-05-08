#!/usr/bin/env bash
# deploy-staging.sh — idempotent staging deploy stub.
#
# In production this script is the contract between the pipeline and the staging
# environment. It is intentionally a stub in this repo: the pipeline is the
# product, not the deploy target. The Azure DevOps companion pipeline at
# azure-pipelines/azure-pipelines.yml shows the equivalent task wiring for
# Azure App Service.
#
# Required env:
#   IMAGE_TAG       fully qualified container image tag, e.g.
#                   ghcr.io/owner/repo:<sha>
#
# Optional env:
#   DRY_RUN=1       print the deploy plan and exit 0 (used by CI and by the
#                   `pnpm deploy-staging-dryrun` script)
#   STAGING_HOST    target host or App Service name (unused in this stub)
#
# Exit codes:
#   0  success (or successful dry run)
#   2  missing required environment

set -euo pipefail

if [[ -z "${IMAGE_TAG:-}" ]]; then
  echo "deploy-staging: IMAGE_TAG is required" >&2
  exit 2
fi

PLAN=$(cat <<EOF
deploy-staging plan
-------------------
  image:    ${IMAGE_TAG}
  host:     ${STAGING_HOST:-<unset>}
  strategy: rolling restart, health-gated on /healthz

steps that would run:
  1. authenticate against the staging container runtime
  2. pull ${IMAGE_TAG}
  3. start the new container with HOST=0.0.0.0 PORT=3000
  4. poll /healthz until 200 OK or 60s timeout
  5. swap traffic, drain previous container
  6. record deploy in audit log
EOF
)

echo "${PLAN}"

if [[ "${DRY_RUN:-0}" == "1" ]]; then
  echo
  echo "deploy-staging: DRY_RUN=1, exiting without side effects."
  exit 0
fi

echo
echo "deploy-staging: live deploy is not wired in this repo (the pipeline is the product)."
echo "deploy-staging: see azure-pipelines/azure-pipelines.yml for the Azure App Service variant."
echo "deploy-staging: treating this invocation as a no-op success."
exit 0
