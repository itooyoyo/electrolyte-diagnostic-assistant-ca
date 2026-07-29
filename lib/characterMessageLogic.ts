import { characterMessages } from "../data/characterMessages.ts";
import type { DifferentialAssessment, DifferentialInput } from "./differentialTypes";

export function selectCharacterMessage(input: DifferentialInput, assessment: DifferentialAssessment) {
  if (assessment.redFlags.length > 0) return characterMessages.redFlag;
  if (assessment.urgency === "emergency") return characterMessages.severe;
  if (!input.albumin.trim()) return characterMessages.albuminMissing;
  if (assessment.status === "high" && input.pth === "inappropriatelyNormal") return characterMessages.pthInappropriatelyNormal;
  if (assessment.status === "high" && input.urineCalciumPattern === "low") return characterMessages.urineCalciumLow;
  if (
    input.pth === "suppressed" &&
    input.totalProteinPattern === "high" &&
    input.findings.includes("anemia") &&
    (Number(input.egfr) < 60 || Number(input.creatinine) > 1.2)
  ) return characterMessages.myelomaPattern;
  if (assessment.status === "low" && input.magnesiumPattern === "low") return characterMessages.magnesiumLow;
  if (assessment.status === "low" && input.findings.includes("ppi") && input.findings.includes("calcium")) return characterMessages.ppiCalcium;
  const oneVitaminDMeasured = (input.vitaminD25 !== "unmeasured") !== (input.vitaminD125 !== "unmeasured");
  if (oneVitaminDMeasured) return characterMessages.vitaminDPair;
  if (input.pth === "unmeasured" && assessment.ready) return characterMessages.pthMissing;
  if (assessment.status === "normal") return characterMessages.normalRange;
  return characterMessages.default;
}
