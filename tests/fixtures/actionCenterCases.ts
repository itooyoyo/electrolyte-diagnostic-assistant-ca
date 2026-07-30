import type { ActionCenterInput } from "../../lib/action-center/types.ts";
import { diagnostic } from "./calciumCases.ts";

type CaseOverrides = Omit<Partial<ActionCenterInput>, "differential"> & {
  differential?: Partial<ActionCenterInput["differential"]>;
};

const make = (overrides: CaseOverrides): ActionCenterInput => ({
  differential: diagnostic(overrides.differential),
  symptoms: overrides.symptoms ?? [],
  contexts: overrides.contexts ?? [],
  completed: overrides.completed ?? [],
  hemoglobin: overrides.hemoglobin ?? "",
  agRatio: overrides.agRatio ?? "",
  cccr: overrides.cccr ?? "",
  pthValue: overrides.pthValue ?? "",
  postoperativeDay: overrides.postoperativeDay ?? "",
});

export const actionCenterCases = {
  phpt: make({ differential: { totalCalcium: "11.8", albumin: "4", pth: "high", phosphorus: "2.2", phosphorusPattern: "low", magnesiumPattern: "normal" } }),
  fhh: make({ differential: { totalCalcium: "11.2", albumin: "4", pth: "inappropriatelyNormal", urineCalciumPattern: "low", vitaminD25: "normal", findings: ["familyHypercalcemia"] }, cccr: "0.008" }),
  pthrp: make({ differential: { totalCalcium: "15", albumin: "4", pth: "suppressed", pthrp: "high", creatinine: "1.5", findings: ["weightLoss"] }, contexts: ["dehydration"] }),
  myeloma: make({ differential: { totalCalcium: "13.6", albumin: "4", pth: "suppressed", creatinine: "2.1", totalProtein: "9.7", totalProteinPattern: "high", agRatioPattern: "low", findings: ["anemia", "bonePain"] }, contexts: ["proteinuria"], hemoglobin: "8.8", agRatio: "0.6" }),
  vitaminD: make({ differential: { totalCalcium: "13", albumin: "4", pth: "suppressed", vitaminD25: "high" } }),
  calcitriol: make({ differential: { totalCalcium: "14", albumin: "4", pth: "suppressed", pthrp: "normal", vitaminD25: "normal", vitaminD125: "high", ldhPattern: "high" } }),
  ckdMbd: make({ differential: { totalCalcium: "11.4", albumin: "4", pth: "high", phosphorus: "6.2", phosphorusPattern: "high", egfr: "16", findings: ["ckd"] } }),
  lowMg: make({ differential: { totalCalcium: "7", albumin: "4", pth: "inappropriatelyNormal", magnesium: "0.7", magnesiumPattern: "low", phosphorus: "3.2", phosphorusPattern: "normal" } }),
  hungryBone: make({ differential: { totalCalcium: "6.9", albumin: "4", pth: "low", phosphorus: "2.1", phosphorusPattern: "low", magnesium: "0.9", magnesiumPattern: "low", alp: "850", alpPattern: "high", findings: ["parathyroidSurgery"] } }),
  hyperCrisis: make({ differential: { totalCalcium: "16.8", albumin: "4", pth: "unmeasured", creatinine: "3.6" }, symptoms: ["consciousness", "oliguria"], contexts: ["dehydration"] }),
  symptomaticHypo: make({ differential: { totalCalcium: "6.4", albumin: "4", pth: "unmeasured", magnesiumPattern: "normal" }, symptoms: ["tetany", "qtLong"] }),
} as const;
