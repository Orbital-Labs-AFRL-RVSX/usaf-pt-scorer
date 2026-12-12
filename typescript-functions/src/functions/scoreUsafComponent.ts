import { Double } from "@osdk/functions";
import { UsafPtScorer } from "../UsafPtScorer.js";

export interface UsafComponentResult {
  component: string;
  points: Double;
  maxPoints: Double;
  minimumMet: boolean;
  minimumBound: Double;
  unit: string;
}

export default function scoreUsafComponent(
  sex: string,
  ageOrAgeGroup: string,
  component: string,
  value: Double,
): UsafComponentResult {
  const result = UsafPtScorer.scoreComponent(
    sex,
    UsafPtScorer.ageGroupFrom(ageOrAgeGroup),
    component,
    value,
  );
  return {
    component: result.component,
    points: result.points,
    maxPoints: result.maxPoints,
    minimumMet: result.minimumMet,
    minimumBound: result.minimumBound,
    unit: result.unit,
  };
}
