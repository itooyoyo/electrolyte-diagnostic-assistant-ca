import type { CalciumStatus } from "./types.ts";

export function calculateCorrectedCalcium(totalCalcium: number, albumin: number): number {
  return albumin < 4 ? totalCalcium + 4 - albumin : totalCalcium;
}

export function classifyCalcium(correctedCalcium: number): CalciumStatus {
  if (correctedCalcium < 8.5) return "low";
  if (correctedCalcium > 10.5) return "high";
  return "normal";
}
