import type { DifferentialInput } from "../differentialTypes.ts";

export type ActionUrgency = "emergency" | "high" | "medium" | "low" | "pending";
export type ActionCategory =
  | "safety" | "redFlag" | "assessment" | "emergencyTreatment" | "pretreatment"
  | "requiredTest" | "cause" | "monitoring" | "consultation" | "followup";

export interface ActionCenterInput {
  differential: DifferentialInput;
  symptoms: string[];
  contexts: string[];
  completed: string[];
  hemoglobin: string;
  agRatio: string;
  cccr: string;
  pthValue: string;
  postoperativeDay: string;
}

export type DiagnosticTier = "primary" | "exclude" | "needsData";
export type DiagnosticPriority = "high" | "medium" | "low" | "pending";
export interface DiagnosticMissing {
  tests: string[];
  history: string[];
  medications: string[];
  examination: string[];
  course: string[];
}
export interface DiagnosticCard {
  id: string;
  name: string;
  tier: DiagnosticTier;
  priority: DiagnosticPriority;
  reason: string;
  supports: string[];
  contradictions: string[];
  missing: DiagnosticMissing;
  nextChecks: string[];
  caution?: string;
}
export interface CauseTreatmentPlan {
  diagnosisId: string;
  diagnosisName: string;
  treatmentPosition: string;
  definitiveTreatment: string[];
  medications: CauseMedicationCandidate[];
  rationale: string[];
  beforeTreatment: string[];
  monitoring: string[];
  goals: string[];
  changeOrStop: string[];
  specialistTransition: string[];
  sources: string[];
  treatment: string[];
  additionalTests: string[];
  consultation: string[];
  followup: string[];
  caution: string;
}

export interface CauseMedicationCandidate {
  id: string;
  name: string;
  role: string;
  whenToConsider: string[];
  referenceDose?: string[];
  before: string[];
  monitoring: string[];
  changeOrStop: string[];
  cautions: string[];
  source: string;
}

export interface ClinicalAction {
  id: string;
  label: string;
  urgency: ActionUrgency;
  category: ActionCategory;
  detail?: string;
}

export interface ActionCenterResult {
  urgency: ActionUrgency;
  redFlag: boolean;
  redFlagReasons: string[];
  summary: ClinicalAction[];
  actions: ClinicalAction[];
  missing: string[];
  pretreatment: string[];
  monitoring: string[];
  cautions: string[];
  characterMessage: string;
  diagnoses: DiagnosticCard[];
  causePlans: CauseTreatmentPlan[];
}

export interface TodaysPlan {
  diagnosisId: string;
  diagnosisName: string;
  priorities: string[];
  avoid: string[];
  nextStep: string;
}
