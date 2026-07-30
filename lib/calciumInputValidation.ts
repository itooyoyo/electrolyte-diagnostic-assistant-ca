import { calculateCorrectedCalcium, classifyCalcium } from "./calcium.ts";
import { calciumValidationRules, type ValidationField } from "../data/calciumInputValidation.ts";
import type { DifferentialInput } from "./differentialTypes.ts";

export type ValidationSeverity = "error" | "warning";
export interface CalciumInputWarning {
  field: ValidationField | "calciumConsistency";
  severity: ValidationSeverity;
  short: string;
  detail: string;
}
export interface ValidationExtras {
  hemoglobin?: string;
  pthValue?: string;
  cccr?: string;
}

const valueFor = (input: DifferentialInput, extras: ValidationExtras, field: ValidationField) => {
  if (field === "hemoglobin" || field === "pthValue" || field === "cccr") return extras[field] ?? "";
  return input[field] as string;
};

export function validateCalciumInputs(input: DifferentialInput, extras: ValidationExtras = {}): CalciumInputWarning[] {
  const warnings: CalciumInputWarning[] = [];
  for (const [field, rule] of Object.entries(calciumValidationRules) as [ValidationField, typeof calciumValidationRules[ValidationField]][]) {
    const raw = valueFor(input, extras, field).trim();
    if (!raw) continue;
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= rule.minimum) {
      warnings.push({
        field, severity: "error", short: `${rule.label}の値または単位を確認してください`,
        detail: `${rule.label} ${raw}${rule.unit ? ` ${rule.unit}` : ""}は評価に使用できません。負数や0、文字入力、別項目への入力でないか確認してください。`,
      });
    } else if (value < rule.plausibleMinimum || value > rule.plausibleMaximum) {
      warnings.push({
        field, severity: "warning", short: `${rule.label}の値または単位を確認してください`,
        detail: `${rule.label} ${raw}${rule.unit ? ` ${rule.unit}` : ""}は通常想定される範囲から大きく外れています。${rule.hint}入力ミスでなければ、そのまま評価を継続できます。`,
      });
    }
  }

  const total = Number(input.totalCalcium);
  const albumin = Number(input.albumin);
  const ionized = Number(input.ionizedCalcium);
  const coreUsable = input.totalCalcium.trim() && input.albumin.trim() && total > 0 && albumin > 0;
  if (coreUsable && input.ionizedCalcium.trim() && ionized > 0) {
    const corrected = calculateCorrectedCalcium(total, albumin);
    const correctedStatus = classifyCalcium(corrected);
    const ionizedStatus = ionized < 1.0 ? "low" : ionized > 1.35 ? "high" : "normal";
    const ionizedExtreme = ionized < 0.4 || ionized > 2.5;
    if (ionizedExtreme || correctedStatus !== ionizedStatus) {
      warnings.push({
        field: "calciumConsistency", severity: "warning", short: "総Ca／補正Caとイオン化Caが整合しません",
        detail: `総CaとAlbから算出した補正Caは${corrected.toFixed(1)} mg/dLです。入力値、単位、採血条件、酸塩基状態、異常蛋白血症等を確認してください。`,
      });
    }
  }
  return warnings;
}

export const hasBlockingCoreError = (warnings: CalciumInputWarning[]) =>
  warnings.some((warning) => warning.severity === "error" && (warning.field === "totalCalcium" || warning.field === "albumin"));
