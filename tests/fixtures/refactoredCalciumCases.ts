import { createEmptyActionCenterInput } from "../../lib/action-center/actionCenterLogic.ts";
import type { ActionCenterInput } from "../../lib/action-center/types.ts";

type Overrides = Omit<Partial<ActionCenterInput>, "differential"> & {
  differential?: Partial<ActionCenterInput["differential"]>;
};

const make = (overrides: Overrides): ActionCenterInput => {
  const empty = createEmptyActionCenterInput();
  return {
    ...empty,
    ...overrides,
    differential: {
      ...empty.differential,
      ...overrides.differential,
      findings: overrides.differential?.findings ?? [],
    },
  };
};

export const refactoredCalciumCases = {
  phpt: make({
    differential: { totalCalcium: "11.4", albumin: "3.5", phosphorus: "2.2", magnesium: "1.9", egfr: "82", pth: "high", vitaminD25: "normal" },
    pthValue: "82", symptoms: ["noSymptoms"],
  }),
  fhh: make({
    differential: { totalCalcium: "11.2", albumin: "4", phosphorus: "2.8", egfr: "85", pth: "inappropriatelyNormal", urineCalciumPattern: "low", findings: ["familyHypercalcemia"] },
    pthValue: "55", cccr: "0.006", symptoms: ["noSymptoms"],
  }),
  pthrp: make({
    differential: { totalCalcium: "15.2", albumin: "4", phosphorus: "2.0", creatinine: "1.6", pth: "suppressed", pthrp: "high", findings: ["weightLoss"] },
    pthValue: "5", contexts: ["dehydration"], symptoms: ["noSymptoms"],
  }),
  myeloma: make({
    differential: { totalCalcium: "13.7", albumin: "4", creatinine: "2.1", totalProtein: "9.8", totalProteinPattern: "high", agRatioPattern: "low", pth: "suppressed", findings: ["anemia", "bonePain"] },
    pthValue: "6", hemoglobin: "8.7", agRatio: "0.7", contexts: ["proteinuria"], symptoms: ["noSymptoms"],
  }),
  vitaminDExcess: make({
    differential: { totalCalcium: "13.2", albumin: "4", pth: "suppressed", vitaminD25: "high", vitaminD125: "normal", findings: ["vitaminD"] },
    pthValue: "4", symptoms: ["noSymptoms"],
  }),
  ckdMbd: make({
    differential: { totalCalcium: "11.5", albumin: "4", phosphorus: "6.1", phosphorusPattern: "high", egfr: "16", alp: "780", alpPattern: "high", pth: "high", findings: ["ckd", "activeVitaminD"] },
    pthValue: "420", symptoms: ["noSymptoms"],
  }),
  lowMagnesium: make({
    differential: { totalCalcium: "7.0", albumin: "4", ionizedCalcium: "0.82", magnesium: "0.7", phosphorus: "3.1", pth: "low", findings: ["persistentHypocalcemia"] },
    pthValue: "18", symptoms: ["noSymptoms"],
  }),
  hungryBone: make({
    differential: { totalCalcium: "6.8", albumin: "4", phosphorus: "2.0", phosphorusPattern: "low", magnesium: "1.2", magnesiumPattern: "low", alp: "880", alpPattern: "high", pth: "low", findings: ["parathyroidSurgery"] },
    postoperativeDay: "2", symptoms: ["perioralNumbness"],
  }),
  symptomaticSevereHypocalcemia: make({
    differential: { totalCalcium: "6.4", albumin: "4", ionizedCalcium: "0.72", magnesiumPattern: "normal", pth: "unmeasured" },
    symptoms: ["tetany", "qtLong"],
  }),
  insufficientInformation: make({
    differential: { totalCalcium: "12.0" },
  }),
} as const;
