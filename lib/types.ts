export type CalciumStatus = "low" | "normal" | "high";
export type Urgency = "emergency" | "early" | "routine";

export interface FormState {
  totalCalcium: string;
  albumin: string;
  ionizedCalcium: string;
  egfr: string;
  creatinine: string;
  findings: string[];
  backgrounds: string[];
}

export interface Assessment {
  ready: boolean;
  errors: Partial<Record<"totalCalcium" | "albumin" | "ionizedCalcium" | "egfr" | "creatinine", string>>;
  correctedCalcium?: number;
  status?: CalciumStatus;
  urgency?: Urgency;
  urgencyFactors: string[];
}

export interface ChecklistItem {
  id: string;
  label: string;
}

export interface TestItem {
  name: string;
  reason: string;
}
