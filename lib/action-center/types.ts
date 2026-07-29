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
}
