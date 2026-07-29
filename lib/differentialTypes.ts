import type { CalciumStatus, Urgency } from "./types.ts";

export type PthInterpretation =
  | "unmeasured"
  | "suppressed"
  | "low"
  | "inappropriatelyNormal"
  | "high";

export type LabPattern = "unmeasured" | "low" | "normal" | "high";
export type UrineCalciumPattern = "unmeasured" | "low" | "intermediate" | "high";

export interface DifferentialInput {
  totalCalcium: string;
  albumin: string;
  ionizedCalcium: string;
  phosphorus: string;
  magnesium: string;
  creatinine: string;
  egfr: string;
  alp: string;
  totalProtein: string;
  glucose: string;
  age: string;
  pth: PthInterpretation;
  pthrp: LabPattern;
  vitaminD25: LabPattern;
  vitaminD125: LabPattern;
  phosphorusPattern: LabPattern;
  magnesiumPattern: LabPattern;
  alpPattern: LabPattern;
  ldhPattern: LabPattern;
  totalProteinPattern: LabPattern;
  agRatioPattern: LabPattern;
  urineCalciumPattern: UrineCalciumPattern;
  serumCalciumForCccr: string;
  serumCreatinineForCccr: string;
  urineCalcium: string;
  urineCreatinine: string;
  findings: string[];
}

export interface DifferentialItem {
  name: string;
  group: string;
  rationale: string;
  tests: string[];
  pearl?: string;
  caution?: string;
}

export interface DifferentialAssessment {
  ready: boolean;
  status?: CalciumStatus;
  correctedCalcium?: number;
  classification: string;
  pathophysiology: string;
  urgency: Urgency;
  redFlags: string[];
  priority: DifferentialItem[];
  mustNotMiss: DifferentialItem[];
  recommendedTests: string[];
  interpretations: string[];
  missingInformation: string[];
  ionizedCalciumRecommendations: string[];
  cautions: string[];
  specialistConsultation: string[];
  cccr?: number;
}
