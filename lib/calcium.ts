import type { CalciumStatus } from "./types.ts";

export function calculateCorrectedCalcium(totalCalcium: number, albumin: number): number {
  return totalCalcium + 0.8 * (4 - albumin);
}

export function classifyCalcium(correctedCalcium: number): CalciumStatus {
  if (correctedCalcium < 8.5) return "low";
  if (correctedCalcium > 10.5) return "high";
  return "normal";
}
