import { describe, expect, it } from "vitest";
import {
  USAF_SCORING_SOURCE_SHA256,
  USAF_SCORING_TABLES,
} from "../typescript-functions/src/usaf-scoring-tables.generated.js";
import {
  SCORING_SOURCE_SHA256,
  UsafPtScorer as Pt,
} from "../typescript-functions/src/UsafPtScorer.js";
import {
  AGE_GROUPS,
  CARDIO_COMPONENTS,
  CORE_COMPONENTS,
  STRENGTH_COMPONENTS,
  type ScoredComponent,
  type Sex,
} from "../typescript-functions/src/usafPtTypes.js";

const SEXES = ["male", "female"] as const satisfies readonly Sex[];
const COMPONENTS = [
  ...CARDIO_COMPONENTS,
  ...STRENGTH_COMPONENTS,
  ...CORE_COMPONENTS,
] as const satisfies readonly ScoredComponent[];

describe("official event-table conformance", () => {
  for (const sex of SEXES) {
    for (const ageGroup of AGE_GROUPS) {
      for (const component of COMPONENTS) {
        it(`${sex} ${ageGroup} ${component} reproduces every published threshold`, () => {
          const table = Pt.table(sex, ageGroup, component);
          const expectedMaximum = component === "run" || component === "hamr" ? 50 : 15;

          expect(table.rows.length).toBeGreaterThan(0);
          expect(table.rows[0]![1]).toBe(expectedMaximum);
          expect(table.minimum.inclusive).toBe(true);
          expect(table.minimum.bound).toBe(table.rows[table.rows.length - 1]![0]);

          for (let index = 0; index < table.rows.length; index += 1) {
            const [bound, points] = table.rows[index]!;
            const previous = table.rows[index - 1];

            expect(Pt.scoreComponent(sex, ageGroup, component, bound)).toMatchObject({
              component,
              points,
              minimumMet: true,
              minimumBound: table.minimum.bound,
            });

            if (previous !== undefined) {
              expect(points).toBeLessThanOrEqual(previous[1]);
              if (table.direction === "gte") expect(bound).toBeLessThan(previous[0]);
              else expect(bound).toBeGreaterThan(previous[0]);
            }
          }

          const failingValue =
            table.direction === "gte" ? table.minimum.bound - 1 : table.minimum.bound + 1;
          expect(Pt.scoreComponent(sex, ageGroup, component, failingValue)).toMatchObject({
            points: 0,
            minimumMet: false,
          });
        });
      }
    }
  }

  it("contains every demographic/event threshold from the source charts", () => {
    let rowCount = 0;
    let tableCount = 0;
    for (const sex of SEXES) {
      for (const ageGroup of AGE_GROUPS) {
        for (const component of COMPONENTS) {
          rowCount += Pt.scoringRows(sex, ageGroup, component).length;
          tableCount += 1;
        }
      }
    }

    expect(tableCount).toBe(126);
    expect(rowCount).toBe(3_096);
  });
});

describe("official waist-to-height table conformance", () => {
  it("reproduces all twelve published ratio tiers", () => {
    expect(USAF_SCORING_TABLES.waist).toHaveLength(12);

    for (let index = 0; index < USAF_SCORING_TABLES.waist.length; index += 1) {
      const [points, hundredths] = USAF_SCORING_TABLES.waist[index]!;
      const previous = USAF_SCORING_TABLES.waist[index - 1];
      const ratio = hundredths / 100;

      expect(Pt.scoreWaistToHeightRatio(ratio)).toMatchObject({ ratio, points });
      expect(Pt.scoreWaist(hundredths, 100)).toMatchObject({ ratio, points });

      if (previous !== undefined) {
        expect(points).toBeLessThan(previous[0]);
        expect(hundredths).toBeGreaterThan(previous[1]);
      }
    }
  });

  it("preserves the hash-pinned provenance in code and generated output", () => {
    const expectedHash = "24052f9a00b6b6ae944d22d9fc11654f9bb9005fd248ac4f72e3909115a593a1";
    expect(USAF_SCORING_SOURCE_SHA256).toBe(expectedHash);
    expect(SCORING_SOURCE_SHA256).toBe(expectedHash);
  });
});
