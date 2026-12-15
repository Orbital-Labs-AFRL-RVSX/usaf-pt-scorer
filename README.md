# USAF PT Scorer

[![npm version](https://img.shields.io/npm/v/@skorm11x/usaf-pt-scorer)](https://www.npmjs.com/package/@skorm11x/usaf-pt-scorer)
[![CI](https://github.com/Orbital-Labs-AFRL-RVSX/usaf-pt-scorer/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Orbital-Labs-AFRL-RVSX/usaf-pt-scorer/actions/workflows/ci.yml)
[![scoring tables verified](https://github.com/Orbital-Labs-AFRL-RVSX/usaf-pt-scorer/actions/workflows/scoring-verification.yml/badge.svg?branch=main)](https://github.com/Orbital-Labs-AFRL-RVSX/usaf-pt-scorer/actions/workflows/scoring-verification.yml)
[![license](https://img.shields.io/npm/l/@skorm11x/usaf-pt-scorer)](./LICENSE)

Zero-dependency TypeScript utilities for the United States Air Force Physical
Fitness Readiness Assessment (PFRA), using the AFPC scoring charts corrected
17 March 2026.

Available as:

- a dual ESM/CJS npm library with type declarations; and
- drop-in Palantir Foundry/WarpCore TypeScript functions under
  `typescript-functions/`.

## Scoring model

| Component | Options | Maximum |
|---|---|---:|
| Cardio | 2-mile run or 20m HAMR | 50 |
| Strength | Push-ups or hand-release push-ups | 15 |
| Core | Sit-ups, cross-leg reverse crunch, or forearm plank | 15 |
| Body composition | Waist-to-height ratio | 20 |

Passing requires at least 75 points and every cardio, strength, and core event
minimum. Categories are `excellent` (90+ and passing), `satisfactory` (75-89.9
and passing), and `unsatisfactory`.

## Install

```bash
npm install @skorm11x/usaf-pt-scorer
```

```ts
import { UsafPtScorer } from "@skorm11x/usaf-pt-scorer";
```

## Usage

```ts
const result = UsafPtScorer.scoreAssessment({
  sex: "male",
  ageGroup: "<25", // alternatively age, or dateOfBirth + testDate
  cardio: { component: "run", value: "19:45" },
  strength: { component: "pushUps", value: 67 },
  core: { component: "sitUps", value: 58 },
  waistToHeightRatio: 0.56,
});
// { composite: 75, passed: true, category: "satisfactory", ... }
```

Single events and body composition:

```ts
UsafPtScorer.scoreRun("male", 24, "13:25");
UsafPtScorer.scoreHamr("female", "60+", 44);
UsafPtScorer.scoreComponent("male", "30-34", "Push Ups", 28);

// AFMAN-required truncation to two decimal places is applied before scoring.
UsafPtScorer.scoreWaist("49.999", "100"); // ratio 0.49, 20 points
UsafPtScorer.scoreWaistToHeightRatio(0.50); // 19 points
```

The public API intentionally parallels `@skorm11x/ussf-hpa-scorer`:

```ts
UsafPtScorer.ageGroupFrom("44");
UsafPtScorer.sexFrom("F");
UsafPtScorer.componentFrom("Hand-Release Push Ups");
UsafPtScorer.table("male", "<25", "run");
UsafPtScorer.componentMinimum("male", "<25", "run");
UsafPtScorer.performanceForPoints("male", "<25", "run", 49);
UsafPtScorer.componentPermutations();
UsafPtScorer.scorePermutations(profileAndRatio, recordedPerformances);
```

## Foundry / WarpCore

Copy `typescript-functions/src/` into a Foundry TypeScript functions repository.
Each file under `src/functions/` is a self-contained published function with a
default export and primitive Foundry-compatible arguments.

| Function | Purpose |
|---|---|
| `scoreUsafAssessment` | Full four-component assessment |
| `scoreUsafComponent` | One cardio, strength, or core event |
| `scoreUsafWaist` | Waist-to-height calculation and points |
| `usafComponentMinimum` | Required event minimum |
| `usafPerformanceForPoints` | Inverse scoring lookup |

The functions use `Double` from `@osdk/functions`. For an older
`@foundry/functions-api` repository, update that import path to the API version
provided by the target repository.

## Scoring data provenance

The embedded tables were deterministically extracted from the AFPC standard
PFRA charts corrected 17 March 2026. The source PDF SHA-256 is:

```text
24052f9a00b6b6ae944d22d9fc11654f9bb9005fd248ac4f72e3909115a593a1
```

`scripts/extract-usaf-scoring.mjs` refuses to process a PDF whose SHA-256 does
not match that revision. The official chart and DAFMAN 36-2905 remain the
authorities for operational scoring.

- [AFPC PFRA scoring charts](https://www.afpc.af.mil/Portals/70/documents/FITNESS/Tab%202.%20PFRA%20Scoring%20Charts,%20cao%2017%20Mar%2026.pdf)
- [DAFMAN 36-2905](https://static.e-publishing.af.mil/production/1/af_a1/publication/afman36-2905/dafman36-2905.pdf)

## Development

```bash
npm ci
npm run check
npm run test:scoring
```

The dedicated scoring verification exercises all **3,096 event thresholds**
across 126 sex/age/component tables, every component-minimum boundary, and all
12 waist-to-height tiers. The generated source records the SHA-256 of the exact
official PDF accepted by the extractor.

To regenerate the table from the exact official PDF revision:

```bash
npm run regen -- /path/to/Tab-2-PFRA-Scoring-Charts.pdf \
  > typescript-functions/src/usaf-scoring-tables.generated.ts
```

Feature pull requests target the protected `dev` branch. A checked `dev` to
`main` merge starts Release Please, which opens a reviewable version/changelog
PR. Use a Conventional Commit PR title (`fix:`, `feat:`, or `feat!:`) to select
the semantic-version bump. Merging the release PR creates a GitHub release and
publishes that exact tag to npm with provenance through trusted publishing.

Repository maintainers can follow the one-time setup and required-check list in
[`.github/BRANCH_PROTECTION.md`](.github/BRANCH_PROTECTION.md).

## License

MIT
