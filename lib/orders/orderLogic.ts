import { calciumOrderItemsById } from "../../data/orders/calciumOrderItems.ts";
import type { DifferentialAssessment, DifferentialInput } from "../differentialTypes.ts";
import type { OrderGuidanceResult, OrderPriority, SuggestedOrder } from "./types.ts";

const has = (input: DifferentialInput, id: string) => input.findings.includes(id);

function measuredIds(input: DifferentialInput) {
  const measured = new Set<string>();
  if (input.totalCalcium.trim()) measured.add("total-ca");
  if (input.albumin.trim()) measured.add("albumin");
  if (input.ionizedCalcium.trim()) measured.add("ionized-ca");
  if (input.phosphorus.trim() || input.phosphorusPattern !== "unmeasured") measured.add("phosphorus");
  if (input.magnesium.trim() || input.magnesiumPattern !== "unmeasured") measured.add("magnesium");
  if (input.creatinine.trim() || input.egfr.trim()) measured.add("renal");
  if (input.pth !== "unmeasured") measured.add("pth");
  if (input.pthrp !== "unmeasured") measured.add("pthrp");
  if (input.vitaminD25 !== "unmeasured") measured.add("vitamin-d-25");
  if (input.vitaminD125 !== "unmeasured") measured.add("vitamin-d-125");
  if (input.alp.trim() || input.alpPattern !== "unmeasured") measured.add("alp");
  if (input.totalProtein.trim() || input.totalProteinPattern !== "unmeasured" || input.agRatioPattern !== "unmeasured") measured.add("protein");
  return measured;
}

function add(ids: string[], ...next: string[]) {
  for (const id of next) if (!ids.includes(id)) ids.push(id);
}

export function buildOrderGuidance(input: DifferentialInput, assessment: DifferentialAssessment): OrderGuidanceResult {
  if (!assessment.ready) return { orders: [], rationale: "総CaとAlbを入力してください。", chartNote: "", pearls: [], redFlag: false };
  const ids: string[] = [];
  add(ids, "total-ca", "albumin", "phosphorus", "magnesium", "renal", "ecg", "pth");
  const ionizedPriority = assessment.ionizedCalciumRecommendations.length > 0 || assessment.redFlags.length > 0;
  if (ionizedPriority || assessment.status !== "normal") add(ids, "ionized-ca");

  const priorityNames = assessment.priority.map((item) => item.name).join("／");
  const pthDependent = assessment.status === "high" && ["high", "inappropriatelyNormal"].includes(input.pth);
  const pthIndependent = assessment.status === "high" && ["low", "suppressed"].includes(input.pth);
  if (pthDependent) add(ids, "vitamin-d-25", "urine-ca", "urine-cr", "urine-ca-24h", "cccr", "history-ca", "family-history", "medication-history", "bone-density", "renal-imaging", "localization");
  if (priorityNames.includes("FHH")) add(ids, "urine-ca", "urine-cr", "cccr", "urine-ca-24h", "family-history", "history-ca", "vitamin-d-25", "renal", "medication-history");
  if (pthIndependent) add(ids, "pthrp", "vitamin-d-25", "vitamin-d-125", "cbc", "alp", "ldh", "protein", "urinalysis", "chest-imaging");
  if (priorityNames.includes("多発性骨髄腫")) add(ids, "cbc", "renal", "protein", "ldh", "urinalysis", "spep", "immunofix", "free-light-chain", "immunoglobulin", "urine-electrophoresis", "whole-body-imaging");
  if (input.vitaminD125 === "high" || priorityNames.includes("リンパ腫")) add(ids, "cbc", "ldh", "sil2r", "chest-imaging", "ace", "igra", "node-spleen");
  if (has(input, "sle") && ["rash", "cytopenia", "proteinuria"].some((id) => has(input, id))) add(ids, "urinalysis", "cbc", "renal", "autoimmune", "ldh", "vitamin-d-25", "vitamin-d-125");

  if (assessment.status === "low") add(ids, "vitamin-d-25", "urine-ca", "urine-cr");
  if (["low", "inappropriatelyNormal"].includes(input.pth)) add(ids, "surgery-history", "medication-history");
  if (input.pth === "high" && input.phosphorusPattern === "high" && Number(input.egfr || 200) >= 45) add(ids, "tsh-resistance");
  if (has(input, "ckd") || Number(input.egfr || 200) < 45 || priorityNames.includes("CKD-MBD")) add(ids, "ckd-trend", "vitamin-d-25", "alp");
  if (priorityNames.includes("Hungry bone")) add(ids, "surgery-history", "ionized-ca", "phosphorus", "magnesium", "alp", "pth", "ecg");
  if (priorityNames.includes("急性疾患")) add(ids, "ionized-ca", "ecg", "magnesium", "phosphorus", "renal", "acute-labs");

  const measured = measuredIds(input);
  const repeatIds = new Set<string>();
  if (assessment.redFlags.length) ["total-ca", "ionized-ca", "phosphorus", "magnesium", "renal", "ecg"].forEach((id) => repeatIds.add(id));
  if (input.magnesiumPattern === "low") repeatIds.add("magnesium");
  const urgentOverrides = new Set<string>();
  if (assessment.redFlags.length) ["ionized-ca", "ecg", "renal", "phosphorus", "magnesium"].forEach((id) => urgentOverrides.add(id));
  if (input.magnesiumPattern === "low") urgentOverrides.add("magnesium");

  const priorityRank: Record<OrderPriority, number> = { urgent: 0, next: 1, conditional: 2 };
  const orders = ids.map((id): SuggestedOrder => {
    const base = calciumOrderItemsById[id];
    if (!base) throw new Error(`Unknown calcium order item: ${id}`);
    const priority: OrderPriority = urgentOverrides.has(id) ? "urgent" : base.priority;
    return { ...base, priority, measured: measured.has(id), repeatRecommended: repeatIds.has(id) && measured.has(id) };
  }).sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  const diseaseNames = assessment.priority.slice(0, 3).map((item) => item.name);
  const chartNote = `${assessment.pathophysiology}。${diseaseNames.length ? `${diseaseNames.join("、")}の鑑別目的に、` : ""}${orders.filter((order) => !order.measured || order.repeatRecommended).slice(0, 10).map((order) => order.label).join("、")}を確認する。`;
  const pearls: string[] = [];
  if (pthDependent) pearls.push("高Caでは正常域PTHも、抑制されていなければ不適切正常です。");
  if (priorityNames.includes("FHH")) pearls.push("CCCR低値だけでFHHを確定しません。VitD、CKD、摂取量、薬剤、採尿条件を確認します。");
  if (priorityNames.includes("多発性骨髄腫")) pearls.push("SPEP単独では軽鎖型を見逃し得るため、免疫固定・血清遊離軽鎖を組み合わせます。");
  if (input.vitaminD125 === "high") pearls.push("ACEとsIL-2Rは非特異的です。感染症除外前にステロイドを機械的に開始しません。");
  if (input.magnesiumPattern === "low") pearls.push("低MgではCaだけ補充しても改善しにくいことがあります。");
  if (priorityNames.includes("Hungry bone")) pearls.push("Hungry boneはALP、骨病変、P、Mg、PTH、術後経過を合わせて評価します。");
  if (priorityNames.includes("CKD-MBD")) pearls.push("CKD-MBDは単回値ではなくCa・P・PTH・ALPの経時変化で判断します。");

  return {
    orders,
    rationale: assessment.interpretations[0] ?? `${assessment.pathophysiology}と優先鑑別から検査を絞り込みました。`,
    chartNote,
    pearls: pearls.slice(0, 3),
    redFlag: assessment.redFlags.length > 0,
  };
}

export function formatOrderNames(orders: SuggestedOrder[]) {
  return orders.map((order) => order.label).join("\n");
}

export function formatOrdersByPriority(orders: SuggestedOrder[]) {
  const labels: Record<OrderPriority, string> = { urgent: "今すぐ確認", next: "次に確認", conditional: "臨床状況に応じて確認" };
  return (["urgent", "next", "conditional"] as OrderPriority[])
    .map((priority) => {
      const items = orders.filter((order) => order.priority === priority);
      return items.length ? `【${labels[priority]}】\n${items.map((order) => `・${order.label}`).join("\n")}` : "";
    }).filter(Boolean).join("\n\n");
}
