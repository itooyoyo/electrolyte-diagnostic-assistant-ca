import type { DifferentialInput } from "../differentialTypes.ts";

export type WorkflowStatus = "complete" | "pending" | "attention";
export type Disposition = "outpatient" | "observation" | "admission" | "icu";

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
  name: string;
  rank: 1 | 2 | 3;
  supports: string[];
  contradictions: string[];
}

export interface WorkflowReferral {
  specialty: string;
  level: 1 | 2 | 3 | 4 | 5;
  reason: string;
}

export interface MonitoringItem {
  intervention: string;
  timing: string;
  tests: string[];
}

export interface WorkflowResult {
  steps: WorkflowStep[];
  progress: number;
  diagnoses: WorkflowDiagnosis[];
  monitoring: MonitoringItem[];
  referrals: WorkflowReferral[];
  disposition: Disposition;
  dispositionReason: string;
  redFlag: boolean;
}
