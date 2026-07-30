import type { CalciumStatus } from "@/lib/types";

export type SymptomPanelState = {
  hyperOpen: boolean;
  hypoOpen: boolean;
};

export type SymptomSelectionResult = {
  symptoms: string[];
  needsConfirmation: boolean;
};

export function getSymptomPanelState(
  status: CalciumStatus | "pending",
  discordant = false,
): SymptomPanelState {
  if (discordant || status === "pending" || status === "normal") {
    return { hyperOpen: true, hypoOpen: true };
  }

  return {
    hyperOpen: status === "high",
    hypoOpen: status === "low",
  };
}

export function toggleCalciumSymptomSelection(
  currentSymptoms: string[],
  symptomId: string,
  confirmClear = false,
): SymptomSelectionResult {
  if (symptomId === "noSymptoms") {
    const hasOtherSymptoms = currentSymptoms.some((item) => item !== "noSymptoms");
    if (hasOtherSymptoms && !confirmClear) {
      return { symptoms: currentSymptoms, needsConfirmation: true };
    }
    return { symptoms: ["noSymptoms"], needsConfirmation: false };
  }

  const withoutNoSymptoms = currentSymptoms.filter((item) => item !== "noSymptoms");
  const symptoms = withoutNoSymptoms.includes(symptomId)
    ? withoutNoSymptoms.filter((item) => item !== symptomId)
    : [...withoutNoSymptoms, symptomId];

  return { symptoms, needsConfirmation: false };
}
