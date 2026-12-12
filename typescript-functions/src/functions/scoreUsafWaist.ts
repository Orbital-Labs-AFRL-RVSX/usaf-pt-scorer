import { Double } from "@osdk/functions";
import { UsafPtScorer } from "../UsafPtScorer.js";

export interface UsafWaistScore {
  ratio: Double;
  points: Double;
  maxPoints: Double;
}

export default function scoreUsafWaist(
  waist: Double,
  height: Double,
): UsafWaistScore {
  const result = UsafPtScorer.scoreWaist(waist, height);
  return { ratio: result.ratio, points: result.points, maxPoints: result.maxPoints };
}
