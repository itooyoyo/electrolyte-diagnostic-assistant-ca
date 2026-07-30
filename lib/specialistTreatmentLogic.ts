import { causeMedicationCandidates, causeSpecificAdvanced, evocalcetCandidate, phptPreoperativeChecks, specialistSources } from "../data/specialistTreatmentPathways.ts";
import type { ActionCenterInput, CauseTreatmentPlan, DiagnosticCard } from "./action-center/types.ts";

const n = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && value.trim() ? parsed : undefined;
};

const emptyDetailed = (diagnosis: DiagnosticCard): Pick<CauseTreatmentPlan,
  "treatmentPosition" | "definitiveTreatment" | "medications" | "rationale" | "beforeTreatment" |
  "monitoring" | "goals" | "changeOrStop" | "specialistTransition" | "sources"> => ({
  treatmentPosition: "原因病態を確認し、重症度・臓器障害・患者背景に応じて個別治療を組み立てます。",
  definitiveTreatment: ["原因確定後の根治治療または原因介入を検討"],
  medications: [],
  rationale: [diagnosis.reason],
  beforeTreatment: diagnosis.nextChecks,
  monitoring: ["Ca、症状、腎機能と治療反応"],
  goals: ["症状と臓器障害を避け、安全なCa域を維持"],
  changeOrStop: ["治療反応、有害事象、診断の再評価に応じて変更"],
  specialistTransition: ["診断・治療判断に必要な専門科へ、判断目的を明示して相談"],
  sources: [specialistSources.provided],
});

export function buildPhptAdvancedPlan(input?: ActionCenterInput) {
  const d = input?.differential;
  const findings = new Set(d?.findings ?? []);
  const contexts = new Set(input?.contexts ?? []);
  const ca = d ? n(d.totalCalcium) !== undefined && n(d.albumin) !== undefined
    ? n(d.totalCalcium)! + 0.8 * (4 - n(d.albumin)!)
    : n(d.ionizedCalcium)
  : undefined;
  const egfr = n(d?.egfr ?? "");
  const age = n(d?.age ?? "");
  const symptomatic = [
    ["kidneyStone", "腎結石"], ["nephrocalcinosis", "腎石灰化"], ["fragilityFracture", "脆弱性骨折"],
    ["vertebralFracture", "椎体骨折"], ["hypercalcemiaSymptoms", "高Caによる明確な症状"],
  ].filter(([id]) => findings.has(id)).map(([, label]) => label);
  const criteria = [
    ...(ca !== undefined && ca > 11.5 ? [`補正Ca ${ca.toFixed(1)} mg/dL：基準上限を1 mg/dL超過する参考基準に該当`] : []),
    ...(egfr !== undefined && egfr < 60 ? [`eGFR ${egfr} mL/min/1.73m²：腎機能基準に該当`] : []),
    ...(findings.has("kidneyStone") ? ["腎結石"] : []),
    ...(findings.has("nephrocalcinosis") ? ["腎石灰化"] : []),
    ...(d?.urineCalciumPattern === "high" ? ["尿中Ca排泄増加（性別別の24時間尿Ca基準を確認）"] : []),
    ...(findings.has("osteoporosis") ? ["DXA T-score −2.5以下相当の骨密度低下"] : []),
    ...(findings.has("vertebralFracture") ? ["椎体骨折"] : []),
    ...(age !== undefined && age < 50 ? [`年齢 ${age}歳（50歳未満）`] : []),
    ...(findings.has("difficultFollowup") ? ["安全な長期フォローが困難"] : []),
    ...(findings.has("wantsSurgery") ? ["患者が根治手術を希望"] : []),
  ];
  const carcinomaSignals = [
    ["neckMassRapidGrowth", "急速増大する頸部腫瘤"], ["invasiveNeckFinding", "周囲組織浸潤を疑う所見"],
    ["recurrentLaryngealPalsy", "反回神経麻痺"], ["markedPthElevation", "著明なPTH高値"],
  ].filter(([id]) => findings.has(id)).map(([, label]) => label);
  const surgeryLimited = findings.has("surgeryInfeasible") || contexts.has("surgeryInfeasible");
  const recurrent = findings.has("postoperativeRecurrence");
  const evocalcetIndicated = surgeryLimited || recurrent || carcinomaSignals.length > 0;

  return {
    treatmentPosition: "副甲状腺摘出術がPHPTの根治治療です。まず手術可能性と手術適応を評価し、通常の手術可能な未治療PHPTへカルシミメティクスをroutineに先行表示しません。",
    definitiveTreatment: [
      "副甲状腺摘出術の適応と実施可能性を評価",
      symptomatic.length ? `症候性所見：${symptomatic.join("、")}。手術を積極的に評価` : "無症候性でも国際ワークショップの手術基準を評価",
      criteria.length ? `今回該当する手術評価項目：${criteria.join("／")}` : "今回の入力だけでは明確な手術基準該当を確認できません。必要項目を追加評価",
      carcinomaSignals.length ? `副甲状腺癌を疑う所見：${carcinomaSignals.join("、")}。画像だけで確定せず、外科・内分泌へ迅速に相談` : "副甲状腺癌を疑う頸部所見・著明な生化学異常がないか確認",
    ],
    medications: evocalcetIndicated ? [evocalcetCandidate] : [],
    rationale: [
      "手術は根治を目指す治療で、薬物治療は手術不能・術後再発・手術までの橋渡し・特定の管理目標で位置づけます。",
      ...(evocalcetIndicated
        ? [`${recurrent ? "術後再発" : surgeryLimited ? "手術不能" : "副甲状腺癌疑い"}のため、承認適応を確認したうえでエボカルセト候補を表示します。`]
        : ["手術不能・術後再発・副甲状腺癌の入力がないため、エボカルセトをroutine候補として表示しません。"]),
    ],
    beforeTreatment: phptPreoperativeChecks,
    monitoring: [
      "手術前後：Ca／イオン化Ca、P、Mg、PTH、腎機能、症状、心電図",
      "術後：Hungry bone syndromeと反回神経障害、再発／遺残を評価",
      "非手術管理：Ca・Cr/eGFRを定期確認し、DXA・腎画像・尿Caを病態に応じて追跡",
    ],
    goals: ["症候性高Caと腎・骨合併症を防ぐ", "根治可能例を適切な手術評価へつなぐ", "非手術管理ではCa低下だけでなく腎・骨アウトカムを追跡"],
    changeOrStop: [
      "経過中のCa上昇、骨折、骨密度低下、腎結石、腎機能低下で手術適応を再評価",
      "薬物治療中の低Ca、QT延長、不整脈、妊娠、忍容性不良では減量・休薬・変更を検討",
      "高Caクリーゼでは原因別治療よりABCDE、補液、カルシトニン、骨吸収抑制薬、透析適応評価を優先",
    ],
    specialistTransition: [
      "内分泌内科：生化学診断、FHH除外、手術適応、非手術管理の設計",
      "内分泌外科／頭頸部外科：手術適応・術式・再手術可能性の評価",
      ...(carcinomaSignals.length ? ["副甲状腺癌疑い：経験ある外科へ迅速に相談し、被膜破綻を避けた治療計画を検討"] : []),
    ],
    sources: [specialistSources.workshop, specialistSources.pmdaEvocalcet],
  };
}

export function advancedDetailsFor(diagnosis: DiagnosticCard, input?: ActionCenterInput) {
  if (diagnosis.id === "phpt") return buildPhptAdvancedPlan(input);
  const base = emptyDetailed(diagnosis);
  const details = causeSpecificAdvanced[diagnosis.id as keyof typeof causeSpecificAdvanced];
  if (!details) return base;
  return {
    ...base,
    treatmentPosition: details.position,
    definitiveTreatment: [...details.definitive],
    monitoring: [...details.monitoring],
    goals: [...details.goals],
    changeOrStop: [...details.changes],
    medications: causeMedicationCandidates[diagnosis.id] ?? [],
    specialistTransition: diagnosis.id === "ckd-mbd"
      ? ["腎臓内科：CKD-MBD治療と透析条件を含む統合判断", "難治性・結節性病変では外科的治療の目的を明示して相談"]
      : diagnosis.id === "myeloma" ? ["血液内科：確定診断と原疾患治療"]
      : diagnosis.id === "pthrp" ? ["腫瘍関連診療科：原発巣・病期・治療計画", "腎臓／救急：重症高Ca・腎不全時"]
      : diagnosis.id === "calcitriol" ? ["血液内科・呼吸器・感染症科：リンパ腫、肉芽腫、感染症の鑑別"]
      : diagnosis.id === "hungry-bone" ? ["術者・内分泌科：術後補充と遷延低Caの共同管理"]
      : ["内分泌内科：診断再評価と治療調整"],
    sources: [diagnosis.id === "ckd-mbd" ? specialistSources.ckd : specialistSources.provided],
  };
}
