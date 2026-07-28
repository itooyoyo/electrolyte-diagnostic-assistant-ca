import { calculateCorrectedCalcium, classifyCalcium } from "./calcium.ts";
import type { Assessment, FormState } from "./types.ts";

const ranges = {
  totalCalcium: [2, 20],
  albumin: [0.5, 6],
  ionizedCalcium: [0.2, 3],
  egfr: [0, 200],
  creatinine: [0.1, 30],
} as const;

function validateOptional(value: string, range: readonly [number, number]) {
  if (!value.trim()) return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= range[0] && number <= range[1]
    ? undefined
    : "入力値と単位を確認してください";
}

export function assessCalcium(form: FormState): Assessment {
  const errors: Assessment["errors"] = {};
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const error = validateOptional(form[key], ranges[key]);
    if (error) errors[key] = error;
  }
  if (!form.totalCalcium.trim()) errors.totalCalcium = "総Caを入力してください";
  if (!form.albumin.trim()) errors.albumin = "Albを入力してください";
  if (Object.keys(errors).length) return { ready: false, errors, urgencyFactors: [] };

  const correctedCalcium = calculateCorrectedCalcium(Number(form.totalCalcium), Number(form.albumin));
  const status = classifyCalcium(correctedCalcium);
  const factors: string[] = [];
  const selected = new Set(form.findings);
  const critical: Record<string, string> = {
    seizure: "痙攣", consciousness: "意識障害", arrhythmia: "不整脈",
    unstable: "循環不安定", qtLong: "著明なQT延長",
  };
  Object.entries(critical).forEach(([id, label]) => selected.has(id) && factors.push(label));
  if (correctedCalcium < 7) factors.push("補正Ca 7 mg/dL未満");
  if (correctedCalcium >= 14) factors.push("補正Ca 14 mg/dL以上");
  if (status === "low" && ["numbness", "tetany", "chvostek", "trousseau"].some((id) => selected.has(id))) factors.push("症候性低Ca");
  const renalImpairment = form.egfr.trim() && Number(form.egfr) < 30;
  if (status === "high" && selected.has("dehydration") && (renalImpairment || form.backgrounds.includes("ckd"))) factors.push("高Caに脱水と腎障害を伴う");
  const urgency = factors.length ? "emergency" : status !== "normal" || selected.size ? "early" : "routine";
  return { ready: true, errors, correctedCalcium, status, urgency, urgencyFactors: factors };
}
