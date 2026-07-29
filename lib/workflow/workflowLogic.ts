import { assessDifferential } from "../differentialLogic.ts";
import type { DifferentialInput, DifferentialItem } from "../differentialTypes.ts";
import type {
  CareSettingLevel,
  ConsultationTiming,
  MonitoringItem,
  WorkflowChecklistItem,
  WorkflowDiagnosis,
  WorkflowInput,
  WorkflowReferral,
  WorkflowResult,
  WorkflowStatus,
  WorkflowStep,
} from "./types.ts";

const reviewLabels: Record<string, string> = { ecg: "ECG", consciousness: "意識", urineOutput: "尿量", qt: "QT" };
const measured = (value: string) => value.trim() !== "" && value !== "unmeasured";
const checklist = (id: string, label: string, complete: boolean, urgent = false): WorkflowChecklistItem => ({ id, label, complete, urgent });
const has = (input: DifferentialInput, id: string) => input.findings.includes(id);

function candidateEvidence(input: DifferentialInput, diagnosis: DifferentialItem, assessmentMissing: string[]) {
  const name = diagnosis.name;
  const supports: string[] = [];
  const contradictions: string[] = [];
  const missing: string[] = [];
  const nextChecks = [...diagnosis.tests];
  const pthHigh = ["high", "inappropriatelyNormal"].includes(input.pth);
  const pthLow = ["low", "suppressed"].includes(input.pth);

  if (name.includes("原発性副甲状腺")) {
    if (pthHigh) supports.push(input.pth === "high" ? "PTH高値" : "高Caに対してPTHが抑制されていない");
    if (input.phosphorusPattern === "low") supports.push("低P");
    if (input.urineCalciumPattern === "low") contradictions.push("尿中Ca排泄低下は典型的PHPTと一致しにくく、FHHまたは尿中Caを低下させる条件の再評価が必要です。");
    if (input.urineCalciumPattern === "unmeasured") missing.push("尿Ca・尿Cr・CCCR");
  }
  if (name.includes("FHH")) {
    if (input.urineCalciumPattern === "low") supports.push("尿Ca低値");
    if (has(input, "familyHypercalcemia")) supports.push("家族性高Ca血症を示唆する病歴");
    if (input.urineCalciumPattern === "high") contradictions.push("尿Ca高値は典型的FHH像と一致しません。");
    if (!measured(input.egfr) || input.vitaminD25 === "unmeasured") missing.push("CKD・VitD欠乏・薬剤などCCCR交絡因子");
  }
  if (name.includes("骨髄腫")) {
    if (has(input, "anemia")) supports.push("貧血");
    if (has(input, "bonePain")) supports.push("骨痛");
    if (input.totalProteinPattern === "high") supports.push("高蛋白");
    if (pthHigh) contradictions.push("現在の検査組合せはPTH非依存性高Caと整合しません。入力、測定時期、腎機能、併存病態を再確認してください。");
    if (!has(input, "anemia")) missing.push("CBC");
    if (!measured(input.creatinine) && !measured(input.egfr)) missing.push("腎機能");
  }
  if (name.includes("悪性腫瘍")) {
    if (input.pthrp === "high") supports.push("PTHrP高値");
    if (pthLow) supports.push("PTH抑制");
    if (!has(input, "knownMalignancy")) missing.push("原発巣・既知悪性腫瘍の情報");
  }
  if (name.includes("ビタミンD欠乏")) {
    if (input.vitaminD25 === "low") supports.push("25(OH)D低値");
    if (["normal", "high"].includes(input.vitaminD25)) contradictions.push("現在の25(OH)D値は単純なVitD欠乏を支持しません。他の二次性副甲状腺機能亢進症の原因を再評価してください。");
  }
  if (name.includes("リンパ腫") || name.includes("肉芽腫")) {
    if (input.vitaminD125 === "high") supports.push("1,25(OH)₂D高値");
    missing.push("感染症評価と画像・組織診断");
    contradictions.push("ACE・sIL-2R単独では確定できません。感染症除外前の機械的なステロイド開始は避けてください。");
  }
  if (name.includes("CKD-MBD")) {
    if (has(input, "ckd") || Number(input.egfr) < 45) supports.push("腎機能低下");
    if (input.phosphorusPattern === "high") supports.push("高P");
    missing.push("Ca・P・PTH・ALPの経時変化と既治療");
  }
  if (name.includes("Hungry bone")) {
    if (has(input, "parathyroidSurgery")) supports.push("副甲状腺術後");
    if (input.alpPattern === "high") supports.push("ALP高値");
    missing.push("術後日数とCa・P・Mg・ALP・PTHの推移");
  }
  if (name.includes("低Mg")) {
    if (input.magnesiumPattern === "low") supports.push("Mg低値");
    if (["low", "inappropriatelyNormal"].includes(input.pth)) supports.push("低Caに対するPTH反応不良");
    contradictions.push("低Mg存在下では原発性副甲状腺機能低下症を確定できません。Mg補正後に再評価してください。");
  }
  if (!supports.length) supports.push("現在の入力パターンと部分的に整合");
  return {
    supports,
    contradictions: [...new Set(contradictions)],
    missing: [...new Set([...missing, ...assessmentMissing.filter((entry) => !/phosphorus|magnesium/i.test(entry)).slice(0, 2)])],
    nextChecks,
  };
}

function relevantCauseChecks(input: DifferentialInput, diagnosisNames: string[]) {
  const items: WorkflowChecklistItem[] = [];
  if (input.pth === "unmeasured") items.push(checklist("pth", "PTH", false, true));
  if (!measured(input.magnesium) && input.magnesiumPattern === "unmeasured") items.push(checklist("mg", "Mg", false, true));
  if (!measured(input.phosphorus) && input.phosphorusPattern === "unmeasured") items.push(checklist("p", "P", false));
  if (["low", "suppressed"].includes(input.pth)) {
    items.push(checklist("pthrp", "PTHrP", input.pthrp !== "unmeasured"));
    items.push(checklist("vitd25", "25(OH)D", input.vitaminD25 !== "unmeasured"));
    items.push(checklist("vitd125", "1,25(OH)₂D", input.vitaminD125 !== "unmeasured"));
  }
  if (diagnosisNames.some((name) => name.includes("FHH"))) items.push(checklist("urine-ca", "尿Ca／CCCR", input.urineCalciumPattern !== "unmeasured"));
  return items;
}

function monitoringFor(input: WorkflowInput, redFlag: boolean): MonitoringItem[] {
  const commonAdjust = ["症状", "初期値", "治療反応", "腎機能", "投与経路", "施設プロトコル"];
  const result: MonitoringItem[] = [];
  if (input.treatmentIds.includes("saline")) result.push({ intervention: "生理食塩水", timing: "開始後早期から反復評価", tests: ["尿量", "Na", "K", "Cr", "呼吸状態"], cautions: ["心不全・体液過剰"], adjustBy: commonAdjust });
  if (input.treatmentIds.includes("calcitonin")) result.push({ intervention: "カルシトニン", timing: "再検時期の参考：4〜6時間後", tests: ["Ca", "症状", "反応低下"], cautions: ["短期間使用を前提に再評価"], adjustBy: commonAdjust });
  if (input.treatmentIds.includes("bisphosphonate")) result.push({ intervention: "静注ビスホスホネート", timing: "再検時期の参考：24〜48時間後", tests: ["Ca", "P", "Mg", "腎機能"], cautions: ["効果発現は即時ではありません"], adjustBy: commonAdjust });
  if (input.treatmentIds.includes("denosumab")) result.push({ intervention: "デノスマブ", timing: "早期および遅発性低Caを見据えて再検", tests: ["Ca", "P", "Mg", "25(OH)D"], cautions: ["CKDでは遷延性低Caに注意"], adjustBy: commonAdjust });
  if (input.treatmentIds.includes("iv-calcium")) result.push({ intervention: "静注Ca", timing: "再検時期の参考：4〜6時間後または症状に応じて", tests: ["ECG", "イオン化Ca", "Mg", "P", "腎機能"], cautions: ["血管外漏出", "投与経路", "ジギタリス使用"], adjustBy: commonAdjust });
  if (input.treatmentIds.includes("magnesium")) result.push({ intervention: "Mg補正", timing: "補正後早期に反応を再評価", tests: ["Mg", "Ca", "P", "腎機能"], cautions: ["腎機能に応じて補正法を調整"], adjustBy: commonAdjust });
  if (!result.length) result.push({ intervention: redFlag ? "緊急初期対応" : "原因評価・経過確認", timing: redFlag ? "初期対応中に反復" : "病態と変化速度に応じて", tests: ["Ca", "イオン化Ca", "P", "Mg", "腎機能", "症状"], cautions: [], adjustBy: commonAdjust });
  return result;
}

function referralsFor(input: DifferentialInput, diagnoses: WorkflowDiagnosis[], redFlag: boolean): WorkflowReferral[] {
  const names = diagnoses.map((entry) => entry.name).join(" ");
  const referrals: WorkflowReferral[] = [];
  const add = (specialty: string, timing: ConsultationTiming, reason: string) => referrals.push({ specialty, timing, reason });
  if (redFlag) add("救急／集中治療", "emergency", "Red Flagまたは重症Ca異常のため緊急相談を検討");
  if (/副甲状腺|FHH|ビタミンD|低Mg/.test(names)) add("内分泌・代謝", redFlag ? "early" : "afterCause", "PTH・Ca調節異常の確定と原因治療方針の検討");
  if (/CKD-MBD/.test(names) || Number(input.egfr) < 45) add("腎臓", "early", "腎機能低下とCa・P・PTH・既治療の統合評価");
  if (/骨髄腫/.test(names)) add("血液", "early", "高Ca、貧血、腎障害、異常蛋白を認め、骨髄腫の早期除外を検討");
  if (/リンパ腫|肉芽腫/.test(names)) add("血液／呼吸器／感染症", "early", "リンパ腫・肉芽腫性疾患と感染症を並行評価");
  if (!referrals.length) add("総合内科／関連専門科", "insufficient", "現時点では情報不足。原因候補と臓器障害を確認後に相談先を検討");
  return referrals;
}

function careSettingFor(input: DifferentialInput, redFlag: boolean): { careSetting: CareSettingLevel; careSettingReason: string } {
  if (!measured(input.totalCalcium) && !measured(input.ionizedCalcium)) return { careSetting: "insufficient", careSettingReason: "Ca、症状、全身状態が不足しており判断保留" };
  const corrected = measured(input.totalCalcium)
    ? Number(input.totalCalcium) + (measured(input.albumin) ? 0.8 * (4 - Number(input.albumin)) : 0)
    : undefined;
  if (redFlag || has(input, "unstable") || has(input, "consciousness")) return { careSetting: "emergency", careSettingReason: "症状・意識・心電図・循環・尿量を踏まえ、緊急評価を要する可能性" };
  if (!measured(input.albumin) && !measured(input.ionizedCalcium) && (corrected == null || corrected < 14)) return { careSetting: "insufficient", careSettingReason: "真のCa異常が未確認であり判断保留" };
  if (corrected != null && (corrected >= 14 || corrected < 7)) return { careSetting: "emergency", careSettingReason: "重症Ca異常のため、症状と変化速度を含む緊急評価を検討" };
  if (corrected != null && (corrected >= 12 || corrected < 8)) return { careSetting: "inpatient", careSettingReason: "入院管理または監視下での再評価を検討" };
  return { careSetting: "closeOutpatient", careSettingReason: "安定していれば外来での早期再検を検討。症状・経口摂取・腎機能・再検可能性を優先" };
}

function stepStatus(items: WorkflowChecklistItem[], attention = false, notApplicable = false): WorkflowStatus {
  if (notApplicable) return "notApplicable";
  if (attention) return "attention";
  if (!items.length || items.every((entry) => !entry.complete)) return "unconfirmed";
  if (items.every((entry) => entry.complete)) return "provisionalComplete";
  return "inProgress";
}

export function buildClinicalWorkflow(input: WorkflowInput): WorkflowResult {
  const assessment = assessDifferential(input.differential);
  const redFlag = assessment.redFlags.length > 0;
  const reviewItems = Object.entries(reviewLabels).map(([id, label]) => checklist(id, label, input.reviewed.includes(id), redFlag));
  const ionizedRequired = assessment.ionizedCalciumRecommendations.length > 0;
  const calciumTruthSummary = measured(input.differential.ionizedCalcium)
    ? `イオン化Ca ${input.differential.ionizedCalcium} mmol/Lを優先して解釈：${assessment.classification}`
    : assessment.classification;
  const truthItems = [
    checklist("total-ca", "総Ca", measured(input.differential.totalCalcium)),
    checklist("albumin", "Alb", measured(input.differential.albumin)),
    checklist("ionized-ca", "イオン化Ca", measured(input.differential.ionizedCalcium) || !ionizedRequired, ionizedRequired),
  ];
  const pthItems = [checklist("pth", "PTH", input.differential.pth !== "unmeasured", assessment.status !== "normal")];
  const diagnoses: WorkflowDiagnosis[] = assessment.ready ? assessment.priority.slice(0, 3).map((entry, index) => ({
    id: entry.name,
    name: entry.name,
    tier: index === 0 ? "primary" : index === 1 ? "secondary" : "needsData",
    ...candidateEvidence(input.differential, entry, assessment.missingInformation),
    urgency: assessment.urgency === "emergency" ? "emergency" : index === 0 ? "early" : "routine",
  })) : [];
  const causeItems = relevantCauseChecks(input.differential, diagnoses.map((entry) => entry.name));
  const treatmentRelevant = redFlag || input.treatmentStarted || input.treatmentIds.length > 0 || assessment.urgency === "early";
  const treatmentItems = treatmentRelevant ? [checklist("treatment", "治療方針を確認", input.treatmentStarted, redFlag)] : [];
  const monitoringRelevant = input.treatmentStarted || input.treatmentIds.length > 0 || redFlag;
  const monitorItems = monitoringRelevant ? [checklist("monitoring", "再検査計画", input.monitoringPlanned, redFlag)] : [];
  const referralItems = diagnoses.length || redFlag ? [checklist("referral", "相談先・診療場所を確認", input.referralReviewed, redFlag)] : [];
  const steps: WorkflowStep[] = [
    { number: 1, title: "初期評価", summary: "Ca・Alb・症状を整理", status: stepStatus(truthItems.slice(0, 2), false), items: truthItems.slice(0, 2) },
    { number: 2, title: "緊急性評価", summary: redFlag ? "緊急対応を優先" : "Red Flagを確認", status: stepStatus(reviewItems, redFlag), items: reviewItems },
    { number: 3, title: "真のCa異常か確認", summary: calciumTruthSummary, status: !measured(input.differential.totalCalcium) && !measured(input.differential.albumin) ? "unconfirmed" : stepStatus(truthItems, ionizedRequired && !measured(input.differential.ionizedCalcium)), items: truthItems },
    { number: 4, title: "PTHによる病態分類", summary: input.differential.pth === "unmeasured" ? "PTHによる病態分類は保留" : assessment.pathophysiology, status: stepStatus(pthItems), items: pthItems },
    { number: 5, title: "原因検索", summary: diagnoses[0]?.name ?? "追加情報が必要", status: assessment.ready ? stepStatus(causeItems.length ? causeItems : [checklist("cause", "原因候補を整理", diagnoses.length > 0)]) : "unconfirmed", items: causeItems },
    { number: 6, title: "初期治療・原因治療の検討", summary: redFlag ? "原因確定前でも安全な初期対応へ" : "重症度と原因に応じて検討", status: stepStatus(treatmentItems, redFlag && !input.treatmentStarted, !treatmentRelevant), items: treatmentItems },
    { number: 7, title: "モニタリング", summary: "再検項目・時期・調整条件", status: stepStatus(monitorItems, redFlag && !input.monitoringPlanned, !monitoringRelevant), items: monitorItems },
    { number: 8, title: "診療場所・専門科相談・フォロー", summary: "理由付きで検討", status: stepStatus(referralItems, redFlag && !input.referralReviewed, !referralItems.length), items: referralItems },
  ];
  const applicableItems = steps.filter((step) => step.status !== "notApplicable").flatMap((step) => step.items)
    .filter((entry) => entry.id !== "ionized-ca" || ionizedRequired || measured(input.differential.ionizedCalcium));
  const completedItems = applicableItems.filter((entry) => entry.complete).length;
  const progress = applicableItems.length ? Math.round(completedItems / applicableItems.length * 100) : 0;
  const missingInformation = [
    ...assessment.missingInformation,
    ...causeItems.filter((entry) => !entry.complete).map((entry) => entry.label),
    ...(!input.reviewed.length ? ["Red Flag確認"] : []),
  ];
  const careSetting = careSettingFor(input.differential, redFlag);
  return {
    steps,
    progress,
    diagnoses,
    monitoring: monitoringFor(input, redFlag),
    referrals: referralsFor(input.differential, diagnoses, redFlag),
    ...careSetting,
    missingInformation: [...new Set(missingInformation)],
    redFlag,
    redFlagReasons: assessment.redFlags,
  };
}

export function workflowBranchSummary(input: DifferentialInput) {
  if (["high", "inappropriatelyNormal"].includes(input.pth)) return { branch: "PTH依存性を示唆", causes: ["PHPT", "FHH", "Li", "CKD-MBD"] };
  if (["low", "suppressed"].includes(input.pth)) return { branch: "PTH非依存性を示唆", causes: ["PTHrP", "VitD", "MM", "肉芽腫性疾患"] };
  return { branch: "PTHによる病態分類は保留", causes: ["PTH結果を待ちながら、緊急性・Ca確認・P・Mg・腎機能・薬剤歴を評価"] };
}
