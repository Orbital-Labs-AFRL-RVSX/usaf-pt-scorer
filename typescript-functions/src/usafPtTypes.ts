/** Shared types for USAF Physical Fitness Readiness Assessment scoring. */

export type Sex = "male" | "female";

export const AGE_GROUPS = [
  "<25", "25-29", "30-34", "35-39", "40-44",
  "45-49", "50-54", "55-59", "60+",
] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export const CARDIO_COMPONENTS = ["run", "hamr"] as const;
export type CardioComponent = (typeof CARDIO_COMPONENTS)[number];
export const STRENGTH_COMPONENTS = ["pushUps", "handReleasePushUps"] as const;
export type StrengthComponent = (typeof STRENGTH_COMPONENTS)[number];
export const CORE_COMPONENTS = ["sitUps", "crossLegReverseCrunch", "plank"] as const;
export type CoreComponent = (typeof CORE_COMPONENTS)[number];
export type ScoredComponent = CardioComponent | StrengthComponent | CoreComponent;
export type ComponentUnit = "seconds" | "reps" | "shuttles";
export type ScoringRow = readonly [bound: number, points: number];

export interface ComponentMinimum {
  bound: number;
  inclusive: boolean;
}

export interface ComponentTable {
  direction: "gte" | "lte";
  unit: ComponentUnit;
  distance?: string;
  minimum: ComponentMinimum;
  /** Rows are ordered best-to-worst. */
  rows: readonly ScoringRow[];
}
