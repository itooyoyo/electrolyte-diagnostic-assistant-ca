import { assessDifferential } from "../differentialLogic.ts";
import type { DifferentialInput } from "../differentialTypes.ts";
import type {
  Disposition,
  MonitoringItem,
  WorkflowChecklistItem,
  WorkflowDiagnosis,
  WorkflowInput,
  WorkflowReferral,
  WorkflowResult,
  WorkflowStatus,
  WorkflowStep,
} from "./types.ts";

const reviewedLabels: Record<string, string> = {
  ecg: "ECG",
  consciousness: "意識",
  urineOutput: "尿量",
  qt: "QT",
};

const measured = (value: string) => value.trim() !== "" && value !== "unmeasured";
const statusOf = (items: WorkflowChecklistItem[], ready = true): WorkflowStatus => {
  if (!ready || items.every((item) => !item.complete)) return "pending";
  return items.every((item) => item.complete) ? "complete" : "attention";
};
const item = (id: string, label: string, complete: boolean, urgent = false): WorkflowChecklistItem => ({ id, label, complete, urgent });
function diagnosticEvidence(input: DifferentialInput, name: string) {
  const supports: string[] = [];
  const contradictions: string[] = [];
  const highPth = input.pth === "high" || input.pth === "inappropriatelyNormal";
  const lowPth = input.pth === "low" || input.pth === "suppressed";
  if (name.includes("原発性副甲状腺")) {
    if (highPth) supports.push(input.pth === "high" ? "PTH高値" : "高Caに対してPTHが抑制されていない");
    if (input.phosphorusPattern === "low") supports.push("低P");
    if (input.urineCalciumPattern === "low") contradictions.push("尿Caが極端に低く、FHHも検討が必要");
  }
  if (name.includes("FHH")) {
    if (input.urineCalciumPattern === "low") supports.push("尿Ca低値");
    if (input.findings.includes("familyHypercalcemia")) supports.push("家族性高Ca血症を示唆する病歴");
    if (input.urineCalciumPattern === "high") contradictions.push("尿Ca高値は典型的なFHH像と矛盾");
  }
  if (name.includes("骨髄腫")) {
    if (input.findings.includes("anemia")) supports.push("貧血");
    if (input.findings.includes("bonePain")) supports.push("骨痛");
    if (input.totalProteinPattern === "high") supports.push("高蛋白");
    if (highPth) contradictions.push("PTH高値はPTH非依存性高Caと矛盾し、他原因を再評価");
  }
  if (name.includes("悪性腫瘍")) {
    if (input.pthrp === "high") supports.push("PTHrP高値");
    if (lowPth) supports.push("PTH抑制");
  }
  if (name.includes("ビタミンD欠乏")) {
    if (input.vitaminD25 === "low") supports.push("25(OH)D低値");
    if (input.vitaminD25 === "normal" || input.vitaminD25 === "high") contradictions.push("25(OH)Dが正常〜高値で、ビタミンD欠乏像と矛盾");
  }
  if (name.includes("CKD-MBD")) {
    if (input.findings.includes("ckd") || Number(input.egfr) < 45) supports.push("腎機能低下");
    if (input.phosphorusPattern === "high") supports.push("高P");
  }
  if (name.includes("Hungry bone")) {
    if (input.findings.includes("parathyroidSurgery")) supports.push("副甲状腺術後");
    if (input.alpPattern === "high") supports.push("ALP高値");
  }
  if (name.includes("低Mg")) {
    if (input.magnesiumPattern === "low") supports.push("Mg低値");
    if (input.pth === "low" || input.pth === "inappropriatelyNormal") supports.push("低Caに対するPTH反応不良");
  }
  return { supports: supports.length ? supports : ["現在の入力パターンと整合"], contradictions };
}

function causeItems(input: DifferentialInput, names: string[]) {
  const ids = new Set<string>();
  if (input.pth === "unmeasured") ids.add("PTH");
  if (!measured(input.magnesium) && input.magnesiumPattern === "unmeasured") ids.add("Mg");
  if (!measured(input.phosphorus) && input.phosphorusPattern === "unmeasured") ids.add("P");
  if (input.pth === "suppressed" || input.pth === "low") {
    if (input.pthrp === "unmeasured") ids.add("PTHrP");
    if (input.vitaminD25 === "unmeasured") ids.add("25(OH)D");
    if (input.vitaminD125 === "unmeasured") ids.add("1,25(OH)₂D");
  }
  if (names.some((name) => name.includes("FHH")) && input.urineCalciumPattern === "unmeasured") ids.add("尿Ca／CCCR");
  return [...ids].map((label) => item(`cause-${label}`, label, false, true));
}

function monitoringFor(input: WorkflowInput, redFlag: boolean): MonitoringItem[] {
  const monitoring: MonitoringItem[] = [];
  if (input.treatmentIds.includes("calcitonin")) monitoring.push({ intervention: "カルシトニン", timing: "4〜6時間を目安", tests: ["Ca", "症状"] });
  if (input.treatmentIds.includes("bisphosphonate")) monitoring.push({ intervention: "ビスホスホネート", timing: "24〜48時間を目安", tests: ["Ca", "Cr", "P", "Mg"] });
  if (input.treatmentIds.includes("iv-calcium")) monitoring.push({ intervention: "低Ca静注", timing: "4〜6時間を目安", tests: ["イオン化Ca", "Mg", "P", "ECG"] });
  if (input.treatmentIds.includes("magnesium")) monitoring.push({ intervention: "Mg補正", timing: "補正後早期", tests: ["Mg", "Ca", "P"] });
  if (!monitoring.length) monitoring.push({
    intervention: redFlag ? "緊急初期対応" : "原因評価・経過観察",
    timing: redFlag ? "初期対応中に反復" : "病態と変化速度に応じて",
    tests: ["Ca", "イオン化Ca", "P", "Mg", "腎機能"],
  });
  return monitoring;
}

function referralsFor(input: DifferentialInput, diagnoses: WorkflowDiagnosis[], redFlag: boolean): WorkflowReferral[] {
  const names = diagnoses.map((entry) => entry.name).join(" ");
  const referrals: WorkflowReferral[] = [];
  if (redFlag) referrals.push({ specialty: "救急", level: 5, reason: "Red Flagまたは重症Ca異常のため緊急評価が必要" });
  if (/副甲状腺|FHH|ビタミンD|低Mg/.test(names)) referrals.push({ specialty: "内分泌", level: 5, reason: "PTH・Ca調節異常の確定診断と原因治療" });
  if (/CKD-MBD/.test(names) || Number(input.egfr) < 45) referrals.push({ specialty: "腎臓", level: 4, reason: "腎機能低下とCa・P・PTHの統合評価" });
  if (/骨髄腫/.test(names)) referrals.push({ specialty: "血液", level: 5, reason: "単クローン性蛋白・骨病変の精査" });
  if (/リンパ腫|肉芽腫/.test(names)) referrals.push({ specialty: "血液／呼吸器", level: 4, reason: "リンパ腫・肉芽腫性疾患と感染症の評価" });
  if (!referrals.length) referrals.push({ specialty: "内科", level: 3, reason: "Ca異常の再検と原因評価" });
  return referrals;
}

function dispositionFor(input: DifferentialInput, redFlag: boolean): { disposition: Disposition; dispositionReason: string } {
  if (!measured(input.totalCalcium)) {
    return { disposition: "outpatient", dispositionReason: "Ca・症状・全身状態を入力後に診療場所を判定します" };
  }
  const ca = Number(input.totalCalcium) + (measured(input.albumin) ? 0.8 * (4 - Number(input.albumin)) : 0);
  if ((Number.isFinite(ca) && ca >= 16) || input.findings.includes("unstable") || input.findings.includes("consciousness")) {
    return { disposition: "icu", dispositionReason: "高度高Caまたは循環・意識のRed Flagがあり、集中治療環境を検討" };
  }
  if (redFlag || (Number.isFinite(ca) && ca < 7) || input.findings.some((id) => ["seizure", "arrhythmia", "laryngospasm", "tetany"].includes(id))) {
    return { disposition: "admission", dispositionReason: "症候性または重症Ca異常のため監視下治療を検討" };
  }
  if (Number.isFinite(ca) && (ca >= 14 || ca < 8)) return { disposition: "observation", dispositionReason: "再検と原因評価、変化速度の確認が必要" };
  return { disposition: "outpatient", dispositionReason: "安定した軽症例では早期外来再検を検討。臨床状況を優先" };
}

export function buildClinicalWorkflow(input: WorkflowInput): WorkflowResult {
  const assessment = assessDifferential(input.differential);
  const redFlag = assessment.redFlags.length > 0;
  const reviewItems = Object.entries(reviewedLabels).map(([id, label]) => item(id, label, input.reviewed.includes(id), redFlag));
  const truthItems = [
    item("total-ca", "総Ca", measured(input.differential.totalCalcium)),
    item("albumin", "Alb", measured(input.differential.albumin)),
    item("ionized-ca", "イオン化Ca", measured(input.differential.ionizedCalcium) || assessment.ionizedCalciumRecommendations.length === 0, assessment.ionizedCalciumRecommendations.length > 0),
  ];
  const pthItems = [item("pth", "PTH", input.differential.pth !== "unmeasured", assessment.status !== "normal")];
  const diagnoses: WorkflowDiagnosis[] = assessment.priority.slice(0, 3).map((entry, index) => ({
    name: entry.name,
    rank: (index + 1) as 1 | 2 | 3,
    ...diagnosticEvidence(input.differential, entry.name),
  }));
  const missingCauses = causeItems(input.differential, diagnoses.map((entry) => entry.name));
  const causeComplete = [
    item("cause-reviewed", "原因候補を確認", diagnoses.length > 0),
    ...missingCauses,
  ];
  const treatmentItems = [item("treatment", "治療開始", input.treatmentStarted, redFlag)];
  const monitoringItems = [item("monitoring", "再検査計画", input.monitoringPlanned, input.treatmentStarted || redFlag)];
  const referralItems = [item("referral", "紹介先・診療場所を確認", input.referralReviewed, redFlag)];
  const steps: WorkflowStep[] = [
    { number: 1, title: "初期評価", summary: "Ca・Alb・症状を確認", status: assessment.ready ? "complete" : "attention", items: truthItems.slice(0, 2) },
    { number: 2, title: "Red Flag", summary: redFlag ? "緊急対応を優先" : "緊急所見を系統的に確認", status: statusOf(reviewItems), items: reviewItems },
    { number: 3, title: "真のCa異常か確認", summary: assessment.classification, status: statusOf(truthItems, assessment.ready), items: truthItems },
    { number: 4, title: "PTH依存性？", summary: assessment.pathophysiology, status: statusOf(pthItems, assessment.ready), items: pthItems },
    { number: 5, title: "原因検索", summary: diagnoses[0]?.name ?? "入力後に原因候補を表示", status: statusOf(causeComplete, assessment.ready), items: causeComplete },
    { number: 6, title: "治療開始", summary: redFlag ? "評価と並行して初期対応" : "重症度と原因に応じて開始", status: statusOf(treatmentItems), items: treatmentItems },
    { number: 7, title: "モニタリング", summary: "再検時刻と項目を設定", status: statusOf(monitoringItems), items: monitoringItems },
    { number: 8, title: "専門科紹介", summary: "紹介先と診療場所を決定", status: statusOf(referralItems), items: referralItems },
  ];
  const progress = Math.round(steps.filter((step) => step.status === "complete").length / steps.length * 100);
  const monitoring = monitoringFor(input, redFlag);
  const referrals = referralsFor(input.differential, diagnoses, redFlag);
  const disposition = dispositionFor(input.differential, redFlag);
  return { steps, progress, diagnoses, monitoring, referrals, ...disposition, redFlag };
}

export function workflowBranchSummary(input: DifferentialInput) {
  if (input.pth === "high" || input.pth === "inappropriatelyNormal") {
    return { branch: "Yes：PTH依存性", causes: ["PHPT", "FHH", "Li", "CKD-MBD"] };
  }
  if (input.pth === "low" || input.pth === "suppressed") {
    return { branch: "No：PTH非依存性", causes: ["PTHrP", "VitD", "MM", "肉芽腫性疾患"] };
  }
  return { branch: "PTH未測定", causes: ["まずPTHを確認"] };
}
