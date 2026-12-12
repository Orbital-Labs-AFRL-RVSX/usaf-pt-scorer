import { describe, expect, it } from "vitest";
import { UsafPtScorer as Pt } from "../typescript-functions/src/UsafPtScorer.js";
import { AGE_GROUPS, CARDIO_COMPONENTS, CORE_COMPONENTS, STRENGTH_COMPONENTS } from "../typescript-functions/src/usafPtTypes.js";
import scoreUsafAssessment from "../typescript-functions/src/functions/scoreUsafAssessment.js";
import scoreUsafComponent from "../typescript-functions/src/functions/scoreUsafComponent.js";
import scoreUsafWaist from "../typescript-functions/src/functions/scoreUsafWaist.js";
import usafComponentMinimum from "../typescript-functions/src/functions/usafComponentMinimum.js";
import usafPerformanceForPoints from "../typescript-functions/src/functions/usafPerformanceForPoints.js";

describe("age and input helpers", () => {
  it("matches the USSF scorer's shared normalization contract", () => {
    expect(Pt.ageGroup(24)).toBe("<25");
    expect(Pt.ageGroup(25)).toBe("25-29");
    expect(Pt.ageGroup(60)).toBe("60+");
    expect(Pt.ageGroupFrom("under 25")).toBe("<25");
    expect(Pt.ageGroupFrom("44")).toBe("40-44");
    expect(Pt.sexFrom("F")).toBe("female");
    expect(Pt.componentFrom("Hand-Release Push Ups")).toBe("handReleasePushUps");
    expect(Pt.componentFrom("20m HAMR")).toBe("hamr");
    expect(Pt.ageOn("2000-06-15", "2026-06-14")).toBe(25);
    expect(Pt.ageOn("2000-06-15", "2026-06-15")).toBe(26);
  });
});

describe("component scoring", () => {
  const cases = [
    ["male", "<25", "run", "14:41", 47, true],
    ["female", "25-29", "run", "17:52", 47, true],
    ["female", "25-29", "run", "25:40", 35, true],
    ["female", "25-29", "run", "25:41", 0, false],
    ["female", "60+", "hamr", 44, 49, true],
    ["female", "60+", "hamr", 10, 0, false],
    ["male", "25-29", "pushUps", 28, 2.5, true],
    ["male", "30-34", "pushUps", 27, 2.5, true],
    ["male", "30-34", "pushUps", 28, 3, true],
    ["female", "50-54", "handReleasePushUps", 30, 15, true],
    ["female", "45-49", "sitUps", 34, 14.5, true],
    ["female", "45-49", "crossLegReverseCrunch", 23, 2.5, true],
    ["female", "45-49", "crossLegReverseCrunch", 22, 0, false],
    ["female", "60+", "plank", "2:40", 13.5, true],
    ["female", "60+", "plank", "0:49", 0, false],
  ] as const;

  it("matches independently transcribed AFPC chart values", () => {
    for (const [sex, age, component, value, points, minimumMet] of cases) {
      const result = Pt.scoreComponent(sex, age, component, value);
      expect([result.points, result.minimumMet], `${sex} ${age} ${component} ${value}`).toEqual([points, minimumMet]);
    }
  });

  it("has usable max/min bounds for every demographic and event", () => {
    const components = [...CARDIO_COMPONENTS, ...STRENGTH_COMPONENTS, ...CORE_COMPONENTS];
    for (const sex of ["male", "female"] as const) for (const age of AGE_GROUPS) for (const component of components) {
      const table = Pt.table(sex, age, component);
      expect(table.rows.length).toBeGreaterThan(0);
      expect(table.minimum.bound).toBe(table.rows.at(-1)![0]);
      expect(Pt.scoreComponent(sex, age, component, table.rows[0]![0]).points).toBe(table.rows[0]![1]);
      expect(Pt.scoreComponent(sex, age, component, table.minimum.bound).minimumMet).toBe(true);
    }
  });

  it("supports minimum and inverse lookups", () => {
    expect(Pt.componentMinimum("male", "<25", "run")).toEqual({ bound: 1185, inclusive: true, unit: "seconds" });
    expect(Pt.performanceForPoints("male", "<25", "run", 49)).toBe(843);
    expect(Pt.performanceForPoints("male", "<25", "plank", 16)).toBeNull();
  });
});

describe("body composition", () => {
  it("truncates measurements to two decimals before scoring", () => {
    expect(Pt.scoreWaist("49.999", "100")).toMatchObject({ ratio: 0.49, points: 20 });
    expect(Pt.scoreWaist(50, 100)).toMatchObject({ ratio: 0.5, points: 19 });
    expect(Pt.scoreWaistToHeightRatio(0.56999)).toMatchObject({ ratio: 0.56, points: 10 });
    expect(Pt.scoreWaistToHeightRatio(0.6)).toMatchObject({ ratio: 0.6, points: 0 });
  });

  it("rejects invalid measurements", () => {
    expect(() => Pt.scoreWaist(0, 70)).toThrow();
    expect(() => Pt.scoreWaist("abc", 70)).toThrow();
  });
});

describe("full assessments and permutations", () => {
  it("applies USAF pass and category rules", () => {
    const satisfactory = Pt.scoreAssessment({
      sex: "male", ageGroup: "<25",
      cardio: { component: "run", value: "19:45" },
      strength: { component: "pushUps", value: 67 },
      core: { component: "sitUps", value: 58 },
      waistToHeightRatio: 0.56,
    });
    expect(satisfactory).toMatchObject({ composite: 75, passed: true, category: "satisfactory" });

    const missedMinimum = Pt.scoreAssessment({
      sex: "male", age: 22,
      cardio: { component: "run", value: "13:25" },
      strength: { component: "pushUps", value: 29 },
      core: { component: "sitUps", value: 58 },
      waistToHeightRatio: 0.49,
    });
    expect(missedMinimum).toMatchObject({ composite: 85, passed: false, category: "unsatisfactory", failedComponents: ["pushUps"] });

    const excellent = Pt.scoreAssessment({
      sex: "male", age: 22,
      cardio: { component: "hamr", value: 87 },
      strength: { component: "handReleasePushUps", value: 52 },
      core: { component: "crossLegReverseCrunch", value: 60 },
      waistToHeightRatio: 0.56,
    });
    expect(excellent).toMatchObject({ composite: 90, passed: true, category: "excellent" });
  });

  it("enumerates and scores all 12 standard event permutations", () => {
    expect(Pt.componentPermutations()).toHaveLength(12);
    const results = Pt.scorePermutations(
      { sex: "male", age: 22, waistToHeightRatio: 0.49 },
      { run: "13:25", hamr: 87, pushUps: 67, handReleasePushUps: 52, sitUps: 58, crossLegReverseCrunch: 60, plank: "3:40" },
    );
    expect(results).toHaveLength(12);
    expect(results.every(({ result }) => result.passed)).toBe(true);
  });
});

describe("Foundry/WarpCore functions", () => {
  it("exposes primitive signatures parallel to the USSF package", () => {
    expect(scoreUsafComponent("male", "<25", "run", 1185)).toMatchObject({ points: 35, minimumMet: true, unit: "seconds" });
    expect(usafComponentMinimum("male", "<25", "pushUps")).toMatchObject({ bound: 30, unit: "reps" });
    expect(usafPerformanceForPoints("male", "<25", "run", 49)).toMatchObject({ achievable: true, bound: 843, unit: "seconds" });
    expect(scoreUsafWaist(50, 100)).toEqual({ ratio: 0.5, points: 19, maxPoints: 20 });
    expect(scoreUsafAssessment("male", "<25", "run", 1185, "pushUps", 67, "sitUps", 58, 0.56)).toMatchObject({ composite: 75, passed: true, category: "satisfactory" });
  });
});
