# Branch protection

Configure GitHub rulesets for both `dev` and `main` after these workflows have
run once, so their status-check names are available in repository settings.

## `dev`

- Require a pull request before merging.
- Require one approval and dismissal of stale approvals.
- Require conversation resolution.
- Require branches to be up to date before merging.
- Block force pushes and deletions.
- Require these status checks:
  - `Test (Node 22)`
  - `Test (Node 24)`
  - `Runtime (Node 18)`
  - `Runtime (Node 20)`
  - `Runtime (Node 22)`
  - `Runtime (Node 24)`
  - `Official table conformance`

## `main`

Use the same settings and required checks. Normal feature work targets `dev`;
open a `dev` to `main` pull request when the integration branch is ready.

The `Release candidate` workflow then opens or updates a version/changelog PR.
Merging that PR creates a GitHub release and publishes the exact release tag to
npm with provenance in the same workflow.

## One-time release setup

1. Create a GitHub environment named `npm`; require an approver if desired.
2. On npmjs.com, add `Orbital-Labs-AFRL-RVSX/usaf-pt-scorer` as a trusted
   publisher using the workflow filename `release-candidate.yml` and
   environment name `npm`.
3. In GitHub Actions settings, allow actions to create and approve pull
   requests so Release Please can maintain the release candidate PR. This is a
   repository-wide permission; review all workflows before enabling it.

No long-lived `NPM_TOKEN` repository secret is needed.
