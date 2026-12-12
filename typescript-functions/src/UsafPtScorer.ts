/** USAF PFRA scoring using the AFPC charts corrected 17 March 2026. */
import { USAF_SCORING_TABLES } from "./usaf-scoring-tables.generated.js";
import {
  AGE_GROUPS, CARDIO_COMPONENTS, CORE_COMPONENTS, STRENGTH_COMPONENTS,
  type AgeGroup, type CardioComponent, type ComponentTable, type CoreComponent,
  type ScoredComponent, type Sex, type StrengthComponent,
} from "./usafPtTypes.js";

export const SCORING_TABLE_VERSION = "AFPC standard PFRA scoring charts, corrected 17 March 2026";
export const SCORING_SOURCE_SHA256 = "24052f9a00b6b6ae944d22d9fc11654f9bb9005fd248ac4f72e3909115a593a1";
export const PASSING_COMPOSITE = 75;
export const EXCELLENT_COMPOSITE = 90;
export const COMPOSITE_MAX = 100;
export const WAIST_MAX_POINTS = 20;
/** Full body-composition credit is awarded at or below this hundredths value. */
export const WAIST_FULL_CREDIT_LIMIT = USAF_SCORING_TABLES.waist[0][1];
export const COMPONENT_MAX_POINTS: Record<"cardio" | "strength" | "core" | "bodyComposition", number> = {
  cardio: 50, strength: 15, core: 15, bodyComposition: WAIST_MAX_POINTS,
};

export type UsafCategory = "excellent" | "satisfactory" | "unsatisfactory";

export interface ComponentScore {
  component: ScoredComponent;
  value: number;
  unit: ComponentTable["unit"];
  points: number;
  maxPoints: number;
  minimumMet: boolean;
  minimumBound: number;
}

export interface BodyCompositionScore {
  component: "waistToHeightRatio";
  ratio: number;
  unit: "ratio";
  points: number;
  maxPoints: number;
  /** Body composition awards 0-20 points but has no component minimum. */
  minimumMet: true;
}

export interface ComponentInput<C extends ScoredComponent = ScoredComponent> {
  component: C | string;
  value: number | string;
}

export interface AssessmentInput {
  sex: Sex | string;
  age?: number;
  ageGroup?: AgeGroup | string;
  dateOfBirth?: string | Date;
  testDate?: string | Date;
  cardio: ComponentInput<CardioComponent>;
  strength: ComponentInput<StrengthComponent>;
  core: ComponentInput<CoreComponent>;
  /** Pre-computed ratio, truncated rather than rounded to two decimals. */
  waistToHeightRatio: number;
}

export interface AssessmentResult {
  composite: number;
  passed: boolean;
  category: UsafCategory;
  components: {
    cardio: ComponentScore;
    strength: ComponentScore;
    core: ComponentScore;
    bodyComposition: BodyCompositionScore;
  };
  failedComponents: ScoredComponent[];
}

export interface ComponentPermutation {
  cardio: CardioComponent;
  strength: StrengthComponent;
  core: CoreComponent;
}

type RawEventComponent = Exclude<keyof typeof USAF_SCORING_TABLES, "waist">;

export class UsafPtScorer {
  static ageOn(dateOfBirth: string | Date, asOf: string | Date = new Date()): number {
    const dob = toDate(dateOfBirth);
    const date = toDate(asOf);
    let age = date.getUTCFullYear() - dob.getUTCFullYear();
    if (date.getUTCMonth() < dob.getUTCMonth() ||
        (date.getUTCMonth() === dob.getUTCMonth() && date.getUTCDate() < dob.getUTCDate())) age -= 1;
    return age;
  }

  static ageGroup(age: number): AgeGroup {
    if (!Number.isFinite(age) || age < 0) throw new RangeError(`invalid age: ${age}`);
    if (age < 25) return "<25";
    if (age >= 60) return "60+";
    return `${Math.floor(age / 5) * 5}-${Math.floor(age / 5) * 5 + 4}` as AgeGroup;
  }

  static ageGroupFrom(value: number | string): AgeGroup {
    if (typeof value === "number") return UsafPtScorer.ageGroup(value);
    const normalized = value.trim().toLowerCase().replace(/\s+/g, "");
    const aliases: Record<string, AgeGroup> = {
      "<25": "<25", u25: "<25", under25: "<25",
      "60+": "60+", ">=60": "60+", above60: "60+", over60: "60+",
    };
    if (normalized in aliases) return aliases[normalized]!;
    if ((AGE_GROUPS as readonly string[]).includes(normalized)) return normalized as AgeGroup;
    const age = Number(normalized);
    if (Number.isFinite(age)) return UsafPtScorer.ageGroup(age);
    throw new Error(`unrecognized age group: ${value}`);
  }

  static sexFrom(value: string): Sex {
    const normalized = value.trim().toLowerCase();
    if (normalized === "male" || normalized === "m") return "male";
    if (normalized === "female" || normalized === "f") return "female";
    throw new Error(`unrecognized sex: ${value} (expected "male" or "female")`);
  }

  static componentFrom(value: string): ScoredComponent {
    const normalized = value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
    const aliases: Record<string, ScoredComponent> = {
      run: "run", "2milerun": "run", twomilerun: "run", "2mile": "run", twomile: "run", run2mile: "run", "2mi": "run", "2mirun": "run",
      hamr: "hamr", "20mhamr": "hamr", hamr20m: "hamr", beep: "hamr", shuttle: "hamr", shuttlerun: "hamr",
      pushups: "pushUps", pushup: "pushUps", "1minpushups": "pushUps",
      handreleasepushups: "handReleasePushUps", handreleasepushup: "handReleasePushUps", hrpu: "handReleasePushUps", handrelease: "handReleasePushUps", "2minhandreleasepushups": "handReleasePushUps",
      situps: "sitUps", situp: "sitUps", "1minsitups": "sitUps",
      crosslegreversecrunch: "crossLegReverseCrunch", crosslegreversecrunches: "crossLegReverseCrunch", clrc: "crossLegReverseCrunch", reversecrunch: "crossLegReverseCrunch", crosslegcrunch: "crossLegReverseCrunch",
      plank: "plank", forearmplank: "plank", plankhold: "plank",
    };
    const component = aliases[normalized];
    if (component === undefined) throw new Error(`unrecognized component: ${value}`);
    return component;
  }

  static resolveAge(input: Pick<AssessmentInput, "age" | "dateOfBirth" | "testDate">): number {
    if (input.age !== undefined) return input.age;
    if (input.dateOfBirth !== undefined) return UsafPtScorer.ageOn(input.dateOfBirth, input.testDate ?? new Date());
    throw new Error("provide `age`, `ageGroup`, or `dateOfBirth`");
  }

  static resolveAgeGroup(input: Pick<AssessmentInput, "age" | "ageGroup" | "dateOfBirth" | "testDate">): AgeGroup {
    return input.ageGroup !== undefined
      ? UsafPtScorer.ageGroupFrom(input.ageGroup)
      : UsafPtScorer.ageGroup(UsafPtScorer.resolveAge(input));
  }

  static ageGroups(): readonly AgeGroup[] { return AGE_GROUPS; }

  static table(sex: Sex | string, ageGroup: AgeGroup, component: ScoredComponent | string): ComponentTable {
    const sx = UsafPtScorer.sexFrom(sex);
    const comp = UsafPtScorer.componentFrom(component);
    const ageIndex = AGE_GROUPS.indexOf(ageGroup);
    if (ageIndex < 0) throw new Error(`unrecognized age group: ${ageGroup}`);
    const column = 1 + ageIndex * 2 + (sx === "female" ? 1 : 0);
    const raw = USAF_SCORING_TABLES[comp as RawEventComponent];
    const rows = raw.map((row) => [row[column]!, row[0]] as const);
    const direction = comp === "run" ? "lte" : "gte";
    const unit = comp === "run" || comp === "plank" ? "seconds" : comp === "hamr" ? "shuttles" : "reps";
    return {
      direction, unit,
      ...(comp === "run" ? { distance: "2-mile" } : {}),
      minimum: { bound: rows.at(-1)![0], inclusive: true },
      rows,
    };
  }

  static componentMinimum(sex: Sex | string, ageGroup: AgeGroup, component: ScoredComponent | string) {
    const table = UsafPtScorer.table(sex, ageGroup, component);
    return { ...table.minimum, unit: table.unit };
  }

  static scoringRows(sex: Sex | string, ageGroup: AgeGroup, component: ScoredComponent | string) {
    return UsafPtScorer.table(sex, ageGroup, component).rows;
  }

  static scoreComponent(sex: Sex | string, ageGroup: AgeGroup, component: ScoredComponent | string, value: number | string): ComponentScore {
    const comp = UsafPtScorer.componentFrom(component);
    const table = UsafPtScorer.table(sex, ageGroup, comp);
    const performance = table.unit === "seconds" ? toSeconds(value) : toCount(value);
    const minimumMet = table.direction === "gte" ? performance >= table.minimum.bound : performance <= table.minimum.bound;
    const match = minimumMet
      ? table.rows.find(([bound]) => table.direction === "gte" ? performance >= bound : performance <= bound)
      : undefined;
    return {
      component: comp, value: performance, unit: table.unit,
      points: match?.[1] ?? 0, maxPoints: table.rows[0]?.[1] ?? 0,
      minimumMet, minimumBound: table.minimum.bound,
    };
  }

  static scoreRun(sex: Sex | string, age: number | string, value: number | string) { return UsafPtScorer.scoreComponent(sex, UsafPtScorer.ageGroupFrom(age), "run", value); }
  static scoreHamr(sex: Sex | string, age: number | string, value: number) { return UsafPtScorer.scoreComponent(sex, UsafPtScorer.ageGroupFrom(age), "hamr", value); }
  static scorePushUps(sex: Sex | string, age: number | string, value: number) { return UsafPtScorer.scoreComponent(sex, UsafPtScorer.ageGroupFrom(age), "pushUps", value); }
  static scoreHandReleasePushUps(sex: Sex | string, age: number | string, value: number) { return UsafPtScorer.scoreComponent(sex, UsafPtScorer.ageGroupFrom(age), "handReleasePushUps", value); }
  static scoreSitUps(sex: Sex | string, age: number | string, value: number) { return UsafPtScorer.scoreComponent(sex, UsafPtScorer.ageGroupFrom(age), "sitUps", value); }
  static scoreCrossLegReverseCrunch(sex: Sex | string, age: number | string, value: number) { return UsafPtScorer.scoreComponent(sex, UsafPtScorer.ageGroupFrom(age), "crossLegReverseCrunch", value); }
  static scorePlank(sex: Sex | string, age: number | string, value: number | string) { return UsafPtScorer.scoreComponent(sex, UsafPtScorer.ageGroupFrom(age), "plank", value); }

  static performanceForPoints(sex: Sex | string, ageGroup: AgeGroup, component: ScoredComponent | string, targetPoints: number): number | null {
    let bound: number | null = null;
    for (const [candidate, points] of UsafPtScorer.table(sex, ageGroup, component).rows) {
      if (points >= targetPoints) bound = candidate;
      else break;
    }
    return bound;
  }

  static scoreWaist(waist: number | string, height: number | string): BodyCompositionScore {
    const measuredWaist = measurement(waist);
    const measuredHeight = measurement(height);
    const hundredths = Number((100n * measuredWaist.digits * measuredHeight.scale) / (measuredHeight.digits * measuredWaist.scale));
    if (!Number.isSafeInteger(hundredths)) throw new RangeError("waist-to-height ratio is out of range");
    return bodyCompositionScore(hundredths);
  }

  static scoreWaistToHeightRatio(ratio: number): BodyCompositionScore {
    if (!Number.isFinite(ratio) || ratio <= 0) throw new RangeError(`invalid waist-to-height ratio: ${ratio}`);
    return bodyCompositionScore(Math.trunc((ratio + Number.EPSILON) * 100));
  }

  static componentPermutations(): ComponentPermutation[] {
    const permutations: ComponentPermutation[] = [];
    for (const cardio of CARDIO_COMPONENTS)
      for (const strength of STRENGTH_COMPONENTS)
        for (const core of CORE_COMPONENTS) permutations.push({ cardio, strength, core });
    return permutations;
  }

  static scoreAssessment(input: AssessmentInput): AssessmentResult {
    const ageGroup = UsafPtScorer.resolveAgeGroup(input);
    const cardio = UsafPtScorer.scoreComponent(input.sex, ageGroup, input.cardio.component, input.cardio.value);
    const strength = UsafPtScorer.scoreComponent(input.sex, ageGroup, input.strength.component, input.strength.value);
    const core = UsafPtScorer.scoreComponent(input.sex, ageGroup, input.core.component, input.core.value);
    const bodyComposition = UsafPtScorer.scoreWaistToHeightRatio(input.waistToHeightRatio);
    const composite = round1(cardio.points + strength.points + core.points + bodyComposition.points);
    const failedComponents = [cardio, strength, core].filter(({ minimumMet }) => !minimumMet).map(({ component }) => component);
    const passed = composite >= PASSING_COMPOSITE && failedComponents.length === 0;
    const category: UsafCategory = !passed ? "unsatisfactory" : composite >= EXCELLENT_COMPOSITE ? "excellent" : "satisfactory";
    return { composite, passed, category, components: { cardio, strength, core, bodyComposition }, failedComponents };
  }

  static scorePermutations(
    input: Omit<AssessmentInput, "cardio" | "strength" | "core">,
    performances: Partial<Record<ScoredComponent | string, number | string>>,
  ): { permutation: ComponentPermutation; result: AssessmentResult }[] {
    const normalized: Partial<Record<ScoredComponent, number | string>> = {};
    for (const [key, value] of Object.entries(performances)) if (value !== undefined) normalized[UsafPtScorer.componentFrom(key)] = value;
    const results: { permutation: ComponentPermutation; result: AssessmentResult }[] = [];
    for (const permutation of UsafPtScorer.componentPermutations()) {
      const cardio = normalized[permutation.cardio];
      const strength = normalized[permutation.strength];
      const core = normalized[permutation.core];
      if (cardio === undefined || strength === undefined || core === undefined) continue;
      results.push({ permutation, result: UsafPtScorer.scoreAssessment({
        ...input,
        cardio: { component: permutation.cardio, value: cardio },
        strength: { component: permutation.strength, value: strength },
        core: { component: permutation.core, value: core },
      }) });
    }
    return results;
  }
}

function bodyCompositionScore(hundredths: number): BodyCompositionScore {
  const points = USAF_SCORING_TABLES.waist.find(([, limit]) => hundredths <= limit)?.[0] ?? 0;
  return { component: "waistToHeightRatio", ratio: hundredths / 100, unit: "ratio", points, maxPoints: WAIST_MAX_POINTS, minimumMet: true };
}

function measurement(value: number | string) {
  const text = String(value).trim();
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) || Number(text) <= 0) throw new RangeError(`invalid body measurement: ${value}`);
  const [whole, decimal = ""] = text.split(".");
  return { digits: BigInt(whole + decimal), scale: 10n ** BigInt(decimal.length) };
}

function round1(value: number) { return Math.round(value * 10) / 10; }

function toSeconds(value: number | string): number {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) throw new Error(`invalid time: ${value}`);
    return value;
  }
  const parts = value.trim().split(":");
  if (parts.length > 3 || parts.some((part) => !/^\d+$/.test(part))) throw new Error(`invalid time string: ${value}`);
  return parts.reduce((total, part) => total * 60 + Number(part), 0);
}

function toCount(value: number | string): number {
  const count = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(count) || count < 0 || !Number.isInteger(count)) throw new Error(`invalid count: ${value}`);
  return count;
}

function toDate(value: string | Date): Date {
  const date = typeof value === "string" ? new Date(value.length === 10 ? `${value}T00:00:00Z` : value) : value;
  if (Number.isNaN(date.getTime())) throw new Error(`invalid date: ${value}`);
  return date;
}
