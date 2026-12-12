export {
  UsafPtScorer,
  SCORING_TABLE_VERSION,
  SCORING_SOURCE_SHA256,
  PASSING_COMPOSITE,
  EXCELLENT_COMPOSITE,
  COMPOSITE_MAX,
  COMPONENT_MAX_POINTS,
  WAIST_MAX_POINTS,
  WAIST_FULL_CREDIT_LIMIT,
} from "./UsafPtScorer.js";
export type {
  AssessmentInput,
  AssessmentResult,
  BodyCompositionScore,
  ComponentInput,
  ComponentPermutation,
  ComponentScore,
  UsafCategory,
} from "./UsafPtScorer.js";
export {
  AGE_GROUPS,
  CARDIO_COMPONENTS,
  CORE_COMPONENTS,
  STRENGTH_COMPONENTS,
} from "./usafPtTypes.js";
export type {
  AgeGroup,
  CardioComponent,
  ComponentTable,
  CoreComponent,
  ScoredComponent,
  Sex,
  StrengthComponent,
} from "./usafPtTypes.js";
export { USAF_SCORING_TABLES } from "./usaf-scoring-tables.generated.js";
