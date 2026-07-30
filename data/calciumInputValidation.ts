export type ValidationField =
  | "totalCalcium" | "albumin" | "ionizedCalcium" | "phosphorus" | "magnesium"
  | "creatinine" | "egfr" | "alp" | "totalProtein" | "hemoglobin" | "pthValue"
  | "urineCalcium" | "urineCreatinine" | "cccr";

export interface ValidationRule {
  label: string;
  unit: string;
  minimum: number;
  plausibleMinimum: number;
  plausibleMaximum: number;
  hint: string;
}

export const calciumValidationRules: Record<ValidationField, ValidationRule> = {
  totalCalcium: { label: "総Ca", unit: "mg/dL", minimum: 0, plausibleMinimum: 2, plausibleMaximum: 20, hint: "小数点位置、mg/dLとmmol/Lの取り違えをご確認ください。" },
  albumin: { label: "Alb", unit: "g/dL", minimum: 0, plausibleMinimum: 0.5, plausibleMaximum: 6, hint: "40 g/Lを4.0 g/dLとして入力する項目でないかご確認ください。" },
  ionizedCalcium: { label: "イオン化Ca", unit: "mmol/L", minimum: 0, plausibleMinimum: 0.4, plausibleMaximum: 2.5, hint: "0.8 mmol/L、8 mg/dL、または未測定値の入力間違いでないかご確認ください。" },
  phosphorus: { label: "P", unit: "mg/dL", minimum: 0, plausibleMinimum: 0.1, plausibleMaximum: 20, hint: "単位と小数点位置をご確認ください。" },
  magnesium: { label: "Mg", unit: "mg/dL", minimum: 0, plausibleMinimum: 0.1, plausibleMaximum: 10, hint: "mmol/Lとの単位違いや小数点位置をご確認ください。" },
  creatinine: { label: "Cr", unit: "mg/dL", minimum: 0, plausibleMinimum: 0.1, plausibleMaximum: 30, hint: "μmol/Lとの単位違いや小数点位置をご確認ください。" },
  egfr: { label: "eGFR", unit: "mL/min/1.73m²", minimum: 0, plausibleMinimum: 0, plausibleMaximum: 200, hint: "桁数、小数点位置、別の腎機能指標でないかをご確認ください。" },
  alp: { label: "ALP", unit: "U/L", minimum: 0, plausibleMinimum: 1, plausibleMaximum: 5000, hint: "測定法、単位、小数点位置をご確認ください。" },
  totalProtein: { label: "総蛋白", unit: "g/dL", minimum: 0, plausibleMinimum: 1, plausibleMaximum: 15, hint: "g/Lとの単位違いや小数点位置をご確認ください。" },
  hemoglobin: { label: "Hb", unit: "g/dL", minimum: 0, plausibleMinimum: 1, plausibleMaximum: 25, hint: "g/Lとの単位違いや小数点位置をご確認ください。" },
  pthValue: { label: "PTH実測値", unit: "pg/mL", minimum: 0, plausibleMinimum: 0, plausibleMaximum: 5000, hint: "測定法、基準範囲、単位をご確認ください。" },
  urineCalcium: { label: "尿Ca", unit: "mg/dL", minimum: 0, plausibleMinimum: 0, plausibleMaximum: 1000, hint: "随時尿・蓄尿の別、単位、小数点位置をご確認ください。" },
  urineCreatinine: { label: "尿Cr", unit: "mg/dL", minimum: 0, plausibleMinimum: 0, plausibleMaximum: 1000, hint: "随時尿・蓄尿の別、単位、小数点位置をご確認ください。" },
  cccr: { label: "CCCR", unit: "", minimum: 0, plausibleMinimum: 0, plausibleMaximum: 0.1, hint: "比率は通常小数で入力します。12ではなく0.012等でないかご確認ください。" },
};
