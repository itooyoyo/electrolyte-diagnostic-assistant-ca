export type TreatmentMode = "hyper" | "hypo";
export type TreatmentSeverity = "mild" | "moderate" | "severe" | "critical";

export interface TreatmentInput {
  mode: TreatmentMode;
  correctedCalcium: string;
  ionizedCalcium: string;
  phosphorus: string;
  magnesium: string;
  egfr: string;
  symptoms: string[];
  contexts: string[];
}

export interface Medication {
  id: string;
  name: string;
  purpose: string;
  indications: string[];
  referenceDose?: string[];
  route?: string;
  onset?: string;
  duration?: string;
  before: string[];
  monitoring: string[];
  cautions: string[];
  conflict?: string;
  sourceNote?: string;
}

export interface TreatmentAssessment {
  severity: TreatmentSeverity;
  severityLabel: string;
  redFlags: string[];
  recommendations: string[];
  medicationIds: string[];
  monitoring: string[];
  consultation: string[];
  message: string;
}

