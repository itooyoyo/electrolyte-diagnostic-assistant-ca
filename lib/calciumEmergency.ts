import { calculateCorrectedCalcium } from "./calcium.ts";
import { calciumValidationRules } from "../data/calciumInputValidation.ts";
import type { ActionCenterInput } from "./action-center/types.ts";

const criticalSymptoms: Record<string, string> = {
  consciousness: "意識障害", seizure: "けいれん", qtLong: "QT延長", tetany: "テタニー",
  oliguria: "乏尿", severeArrhythmia: "重篤な不整脈", shock: "循環不全",
  hypotension: "低血圧", laryngospasm: "喉頭痙攣", respiratoryDistress: "呼吸障害",
  oliguriaAnuria: "乏尿／無尿", rapidWorsening: "急速な症状悪化", carpopedalSpasm: "手足の攣縮",
};

export function assessCalciumEmergency(input: ActionCenterInput) {
  const d = input.differential;
  const suspicious: string[] = [];
  const read = (field: "totalCalcium" | "albumin" | "ionizedCalcium") => {
    const raw = d[field].trim();
    if (!raw) return;
    const rule = calciumValidationRules[field];
    const value = Number(raw);
    if (!Number.isFinite(value) || value < rule.plausibleMinimum || value > rule.plausibleMaximum) {
      suspicious.push(rule.label);
      return;
    }
    return value;
  };
  const total = read("totalCalcium");
  const albumin = read("albumin");
  const ionized = read("ionizedCalcium");
  // An elevated Alb must not lower the measured total Ca for triage.
  const adjusted = total !== undefined && albumin !== undefined && albumin <= 4
    ? calculateCorrectedCalcium(total, albumin) : undefined;
  const reasons = [...new Set(input.symptoms.map(id => criticalSymptoms[id]).filter(Boolean))];
  const symptomaticHypo = input.symptoms.some(id => ["tetany", "seizure", "qtLong", "laryngospasm", "carpopedalSpasm"].includes(id));
  const highTotal = total !== undefined && total >= 14;
  const highAdjusted = adjusted !== undefined && adjusted >= 14;
  const lowAdjusted = adjusted !== undefined && adjusted < 7.6;
  const lowMeasured = total !== undefined && total < 7.6;
  const lowUnconfirmed = lowMeasured && !lowAdjusted && ionized === undefined;
  // These are local reassessment alerts, not treatment cutoffs or a conversion of total Ca.
  const highIonized = ionized !== undefined && ionized >= 1.6;
  const lowIonized = ionized !== undefined && ionized <= 0.9;
  if (highIonized) reasons.push("イオン化Ca 1.60 mmol/L以上（緊急再評価域）");
  if (lowIonized) reasons.push("イオン化Ca 0.90 mmol/L以下（緊急再評価域）");
  if (highTotal) reasons.push("総Ca 14 mg/dL以上");
  if (highAdjusted) reasons.push("補正Ca 14 mg/dL以上（推定値）");
  if (lowAdjusted) reasons.push("補正Ca 7.6 mg/dL未満（推定値）");
  if (lowUnconfirmed) reasons.push("総Ca 7.6 mg/dL未満（イオン化Caで真の低Caを緊急確認）");
  if (suspicious.includes("総Ca") || suspicious.includes("イオン化Ca")) reasons.push("Caの値または単位を直ちに再確認");
  const severeHyper = highIonized || (ionized === undefined && !suspicious.includes("イオン化Ca") && (highTotal || highAdjusted));
  const trustworthyLowTotal = adjusted !== undefined && adjusted < 7.6 && lowMeasured && albumin !== undefined && albumin >= 3.5;
  // A discordant measurement still triggers assessment, but does not select opposing treatments.
  const caKnownHigh = ionized !== undefined ? ionized > 1.35 : highTotal || (adjusted !== undefined && adjusted > 10.5);
  const allowIvCalcium = ionized !== undefined
    ? lowIonized || (symptomaticHypo && ionized < 1.1)
    : !suspicious.includes("イオン化Ca") && trustworthyLowTotal;
  const possibleSymptomaticLowCa = input.symptoms.some(id =>
    ["perioralNumbness", "distalNumbness", "muscleCramps", "legCramps"].includes(id));
  const recheckLowCa = possibleSymptomaticLowCa || albumin !== undefined && albumin > 4 ||
    lowAdjusted || lowIonized || lowUnconfirmed || symptomaticHypo;
  const renalRisk = (Number(d.egfr) > 0 && Number(d.egfr) < 30) || d.findings.includes("ckd");
  const volumeRisk = input.contexts.includes("dehydration") ||
    input.symptoms.some(id => ["dehydration", "polyuria", "thirst"].includes(id));
  const moderateHyperRisk = (adjusted ?? total ?? 0) >= 12 && (ionized === undefined || caKnownHigh) &&
    (renalRisk || volumeRisk);
  return { reasons, severeHyper, allowIvCalcium, possibleSymptomaticLowCa, recheckLowCa, moderateHyperRisk, suspicious };
}
