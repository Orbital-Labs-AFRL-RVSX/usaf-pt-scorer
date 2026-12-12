import { Double } from "@osdk/functions";
import { UsafPtScorer } from "../UsafPtScorer.js";

export interface UsafComponentMinimum {
  bound: Double;
  inclusive: boolean;
  unit: string;
}

export default function usafComponentMinimum(
  sex: string,
  ageOrAgeGroup: string,
  component: string,
): UsafComponentMinimum {
  return UsafPtScorer.componentMinimum(
    sex,
    UsafPtScorer.ageGroupFrom(ageOrAgeGroup),
    component,
  );
}
