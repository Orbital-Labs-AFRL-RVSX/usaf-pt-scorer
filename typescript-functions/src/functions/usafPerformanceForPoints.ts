import { Double } from "@osdk/functions";
import { UsafPtScorer } from "../UsafPtScorer.js";

export interface UsafPerformanceForPointsResult {
  achievable: boolean;
  bound: Double;
  unit: string;
}

export default function usafPerformanceForPoints(
  sex: string,
  ageOrAgeGroup: string,
  component: string,
  targetPoints: Double,
): UsafPerformanceForPointsResult {
  const ageGroup = UsafPtScorer.ageGroupFrom(ageOrAgeGroup);
  const bound = UsafPtScorer.performanceForPoints(sex, ageGroup, component, targetPoints);
  const { unit } = UsafPtScorer.componentMinimum(sex, ageGroup, component);
  return { achievable: bound !== null, bound: bound ?? -1, unit };
}
