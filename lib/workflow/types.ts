import type { DifferentialInput } from "../differentialTypes.ts";

export type WorkflowStatus = "unconfirmed" | "inProgress" | "attention" | "provisionalComplete" | "notApplicable";
export type CandidateTier = "primary" | "secondary" | "needsData";
export type ConsultationTiming = "emergency" | "early" | "afterCause" | "optional" | "insufficient";
export type CareSettingLevel = "emergency" | "inpatient" | "closeOutpatient" | "outpatient" | "insufficient";

export interface WorkflowInput {
  differential: DifferentialInput;
  reviewed: string[];
  treatmentIds: string[];
  treatmentStarted: boolean;
  monitoringPlanned: boolean;
  referralReviewed: boolean;
}

export interface WorkflowChecklistItem {
  id: string;
  label: string;
  complete: boolean;
  urgent?: boolean;
}

export interface WorkflowStep {
  number: number;
  title: string;
  summary: string;
  status: WorkflowStatus;
  items: WorkflowChecklistItem[];
}

export interface WorkflowDiagnosis {
  id: string;
  name: string;
  tier: CandidateTier;
  supports: string[];
  contradictions: string[];
  missing: string[];
  nextChecks: string[];
  urgency: "emergency" | "early" | "routine";
}

export interface WorkflowReferral {
  specialty: string;
  timing: ConsultationTiming;
  reason: string;
}

export interface MonitoringItem {
  intervention: string;
  timing: string;
  tests: string[];
  cautions: string[];
  adjustBy: string[];
}

export interface WorkflowResult {
  steps: WorkflowStep[];
  progress: number;
  diagnoses: WorkflowDiagnosis[];
  monitoring: MonitoringItem[];
  referrals: WorkflowReferral[];
  careSetting: CareSettingLevel;
  careSettingReason: string;
  missingInformation: string[];
  redFlag: boolean;
  redFlagReasons: string[];
}
