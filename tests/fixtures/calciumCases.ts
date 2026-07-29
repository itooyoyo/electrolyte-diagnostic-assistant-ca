import type { DifferentialInput } from "../../lib/differentialTypes.ts";
import type { TreatmentInput, TreatmentMode } from "../../lib/treatment/types.ts";

export function diagnostic(overrides: Partial<DifferentialInput> = {}): DifferentialInput {
  return {
    totalCalcium: "12", albumin: "4", ionizedCalcium: "", phosphorus: "", magnesium: "",
    creatinine: "1", egfr: "80", alp: "", totalProtein: "", glucose: "", age: "60",
    pth: "unmeasured", pthrp: "unmeasured", vitaminD25: "unmeasured", vitaminD125: "unmeasured",
    phosphorusPattern: "unmeasured", magnesiumPattern: "unmeasured", alpPattern: "unmeasured",
    ldhPattern: "unmeasured", totalProteinPattern: "unmeasured", agRatioPattern: "unmeasured",
    urineCalciumPattern: "unmeasured", serumCalciumForCccr: "", serumCreatinineForCccr: "",
    urineCalcium: "", urineCreatinine: "", findings: [], ...overrides,
  };
}

export function treatment(mode: TreatmentMode, correctedCalcium: string, overrides: Partial<TreatmentInput> = {}): TreatmentInput {
  return {
    mode, correctedCalcium, ionizedCalcium: "", phosphorus: "", magnesium: "", egfr: "",
    symptoms: [], contexts: [], ...overrides,
  };
}

