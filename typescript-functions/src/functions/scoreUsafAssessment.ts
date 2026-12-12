import { Double } from "@osdk/functions";
import { UsafPtScorer } from "../UsafPtScorer.js";

export interface UsafAssessmentResult {
  composite: Double;
  passed: boolean;
  category: string;
  cardioPoints: Double;
  cardioMinimumMet: boolean;
  strengthPoints: Double;
  strengthMinimumMet: boolean;
  corePoints: Double;
  coreMinimumMet: boolean;
  bodyCompositionPoints: Double;
  failedComponents: string[];
}

export default function scoreUsafAssessment(
  sex: string,
  ageOrAgeGroup: string,
  cardioComponent: string,
  cardioValue: Double,
  strengthComponent: string,
  strengthValue: Double,
  coreComponent: string,
  coreValue: Double,
  waistToHeightRatio: Double,
): UsafAssessmentResult {
  const result = UsafPtScorer.scoreAssessment({
    sex,
    ageGroup: ageOrAgeGroup,
    cardio: { component: cardioComponent, value: cardioValue },
    strength: { component: strengthComponent, value: strengthValue },
    core: { component: coreComponent, value: coreValue },
    waistToHeightRatio,
  });
  return {
    composite: result.composite,
    passed: result.passed,
    category: result.category,
    cardioPoints: result.components.cardio.points,
    cardioMinimumMet: result.components.cardio.minimumMet,
    strengthPoints: result.components.strength.points,
    strengthMinimumMet: result.components.strength.minimumMet,
    corePoints: result.components.core.points,
    coreMinimumMet: result.components.core.minimumMet,
    bodyCompositionPoints: result.components.bodyComposition.points,
    failedComponents: result.failedComponents,
  };
}
