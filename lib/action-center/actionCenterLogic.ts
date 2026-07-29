import { medications } from "../../data/treatment/treatmentData.ts";
import { assessDifferential } from "../differentialLogic.ts";
import type { ActionCenterInput, ActionCenterResult, ActionCategory, ActionUrgency, ClinicalAction } from "./types.ts";

const categoryOrder: Record<ActionCategory, number> = {
  safety: 1, redFlag: 2, assessment: 3, emergencyTreatment: 4, pretreatment: 5,
  requiredTest: 6, cause: 7, monitoring: 8, consultation: 9, followup: 10,
};
const urgencyOrder: Record<ActionUrgency, number> = { emergency: 0, high: 1, medium: 2, low: 3, pending: 4 };
const labels: Record<ActionUrgency, string> = { emergency: "緊急", high: "高", medium: "中", low: "低", pending: "判定保留" };

export const actionUrgencyLabel = (urgency: ActionUrgency) => labels[urgency];
export const sortActions = (actions: ClinicalAction[]) => [...actions].sort((a, b) =>
  categoryOrder[a.category] - categoryOrder[b.category] || urgencyOrder[a.urgency] - urgencyOrder[b.urgency]);

const action = (id: string, label: string, urgency: ActionUrgency, category: ActionCategory, detail?: string): ClinicalAction =>
  ({ id, label, urgency, category, detail });

export function createEmptyActionCenterInput(): ActionCenterInput {
  return {
    differential: {
      totalCalcium: "", albumin: "", ionizedCalcium: "", phosphorus: "", magnesium: "", creatinine: "", egfr: "",
      alp: "", totalProtein: "", glucose: "", age: "", pth: "unmeasured", pthrp: "unmeasured", vitaminD25: "unmeasured",
      vitaminD125: "unmeasured", phosphorusPattern: "unmeasured", magnesiumPattern: "unmeasured", alpPattern: "unmeasured",
      ldhPattern: "unmeasured", totalProteinPattern: "unmeasured", agRatioPattern: "unmeasured", urineCalciumPattern: "unmeasured",
      serumCalciumForCccr: "", serumCreatinineForCccr: "", urineCalcium: "", urineCreatinine: "", findings: [],
    },
    symptoms: [], contexts: [], completed: [],
  };
}

export function buildActionCenter(input: ActionCenterInput): ActionCenterResult {
  const d = input.differential;
  const assessment = assessDifferential(d);
  const ca = assessment.correctedCalcium;
  const symptoms = new Set(input.symptoms);
  const contexts = new Set(input.contexts);
  const findings = new Set(d.findings);
  const severeHyper = ca !== undefined && ca >= 14;
  const severeHypo = ca !== undefined && ca < 7;
  const symptomaticHypo = symptoms.has("tetany") || symptoms.has("seizure") || symptoms.has("qtLong") || symptoms.has("laryngospasm");
  const redFlagReasons = [
    ...(ca !== undefined && ca >= 16 ? ["補正Ca 16 mg/dL以上"] : []),
    ...(severeHypo ? ["補正Ca 7 mg/dL未満"] : []),
    ...(symptoms.has("consciousness") ? ["意識障害"] : []),
    ...(symptoms.has("seizure") ? ["けいれん"] : []),
    ...(symptoms.has("qtLong") ? ["QT延長"] : []),
    ...(symptoms.has("tetany") ? ["テタニー"] : []),
    ...(symptoms.has("oliguria") ? ["乏尿"] : []),
  ];
  const redFlag = redFlagReasons.length > 0;
  const urgency: ActionUrgency = redFlag ? "emergency" : severeHyper || (ca !== undefined && ca <= 7.5) ? "high" : ca === undefined ? "pending" : "medium";
  const actions: ClinicalAction[] = [];
  const add = (...items: ClinicalAction[]) => actions.push(...items.filter((item) => !actions.some((existing) => existing.id === item.id)));

  if (redFlag) add(
    action("patient-first", "アプリ入力より患者評価を優先", "emergency", "safety"),
    action("abcde", "ABCDE評価", "emergency", "safety"),
    action("vitals-ecg", "バイタル・意識・心電図", "emergency", "assessment"),
    action("iv-access", "静脈路確保", "emergency", "assessment"),
  );
  if (severeHyper) add(
    action("volume", "体液状態評価", urgency, "assessment"),
    action("saline", "病態に応じた補液を検討", urgency, "emergencyTreatment", "心不全・腎機能・尿量を確認し個別調整"),
    action("urine-output", "尿量監視", urgency, "monitoring"),
    action("ca-p-mg-cr", "Ca・P・Mg・Cr再確認", urgency, "requiredTest"),
    action("calcitonin", "カルシトニンを検討", urgency, "emergencyTreatment"),
    action("antiresorptive", "骨吸収抑制薬を検討", urgency, "emergencyTreatment", "腎機能・歯科所見・VitD・Ca/P/Mgを確認"),
  );
  if (symptomaticHypo || severeHypo) add(
    action("ecg-monitor", "心電図モニター", urgency, "safety"),
    action("iv-calcium", "静注Caの適応を検討", urgency, "emergencyTreatment", "単一の投与法・用量へ自動統合しない"),
    action("ionized-ca", "イオン化Ca確認", urgency, "requiredTest"),
    action("mg-p-renal", "Mg・P・Cr/eGFR確認", urgency, "requiredTest"),
  );

  const pthDependent = d.pth === "high" || d.pth === "inappropriatelyNormal";
  const fhh = pthDependent && d.urineCalciumPattern === "low";
  const myeloma = d.pth === "suppressed" && (findings.has("anemia") || findings.has("bonePain")) && (d.totalProteinPattern === "high" || contexts.has("proteinuria"));
  const calcitriol = d.pth === "suppressed" && d.vitaminD125 === "high";
  const ckdMbd = pthDependent && (findings.has("ckd") || Number(d.egfr) > 0 && Number(d.egfr) < 30) && d.phosphorusPattern === "high";
  const lowMg = d.magnesiumPattern === "low" || Number(d.magnesium) > 0 && Number(d.magnesium) < 1.2;
  const hungry = findings.has("parathyroidSurgery") && (d.alpPattern === "high" || Number(d.alp) > 500) && d.phosphorusPattern === "low";

  if (pthDependent && !ckdMbd) add(
    action("urine-ca-cr", "尿Ca・尿Cr", fhh ? "high" : "medium", "cause"),
    action("cccr", "CCCRまたは24時間尿Ca", fhh ? "high" : "medium", "cause"),
    action("vitd25", "25(OH)D", "medium", "cause"),
    action("family-history", "家族歴・家族のCa", "medium", "cause"),
    action("past-ca", "過去のCa推移", "medium", "cause"),
    action("drug-history", "Ca摂取量・サイアザイド・リチウム等の薬剤歴", "medium", "cause"),
    action("renal-bone", "腎結石・骨密度評価", "medium", "followup"),
  );
  if (fhh) add(action("fhh-conditions", "採尿条件・腎機能・VitD状態を確認", "high", "pretreatment"),
    action("genetics", "必要に応じ遺伝学的評価を検討", "low", "consultation"));
  if (d.pth === "suppressed" && d.pthrp === "high") add(
    action("malignancy-search", "悪性腫瘍検索", "high", "cause"),
    action("oncology", "腫瘍関連診療科へ早期相談を検討", "high", "consultation"));
  if (myeloma) add(
    action("cbc", "CBC", "high", "requiredTest"), action("spep", "SPEP", "high", "cause"),
    action("immunofixation", "血清免疫固定", "high", "cause"), action("free-light-chain", "血清遊離軽鎖・κ/λ比", "high", "cause"),
    action("immunoglobulin", "定量免疫グロブリン", "high", "cause"), action("urine-mm", "尿蛋白電気泳動・尿免疫固定", "high", "cause"),
    action("myeloma-imaging", "骨病変の画像評価", "high", "cause"), action("hematology", "血液内科へ早期相談を検討", "high", "consultation"));
  if (calcitriol) add(
    action("chest-imaging", "胸部画像・リンパ節評価", "high", "cause"), action("cbc-ldh", "CBC・LDH", "high", "cause"),
    action("sil2r-ace", "sIL-2R・ACE（単独で確定しない）", "medium", "cause"),
    action("infection", "IGRA・結核・真菌症など感染症評価", "high", "pretreatment"),
    action("biopsy", "必要に応じ生検・関連診療科相談を検討", "medium", "consultation"));
  if (ckdMbd) add(
    action("ckd-trend", "Ca・P・PTH・ALPの経時変化", "high", "cause"),
    action("ckd-meds", "活性型VitD・リン吸着薬・カルシミメティクス確認", "high", "pretreatment"),
    action("dialysis", "透析条件・CKDステージ確認", "medium", "cause"),
    action("nephrology", "腎臓内科相談を検討", "high", "consultation"));
  if (lowMg) add(
    action("magnesium", "Mg補正を優先して検討", "high", "emergencyTreatment", "低MgによるPTH分泌低下またはPTH抵抗性"),
    action("low-mg-cause", "低Mg原因（薬剤・下痢・栄養状態）を検索", "medium", "cause"),
    action("potassium", "K・腎機能を確認", "medium", "requiredTest"));
  if (hungry) add(
    action("postop-course", "術後日数・PTH・ALP・症状を確認", "high", "cause"),
    action("active-vitd", "活性型VitDを検討", "high", "emergencyTreatment"),
    action("repeat-ca", "Ca・イオン化Ca・P・Mgを反復確認", "high", "monitoring"));

  if (redFlag && severeHyper) add(action("emergency-consult", "腎臓・救急・集中治療へ緊急相談を検討", "emergency", "consultation"),
    action("dialysis-assessment", "透析適応を評価", "emergency", "consultation"),
    action("pth-parallel", "PTHを原因検索として並行確認", "high", "cause"));
  if (redFlag && symptomaticHypo) add(action("inpatient-eval", "入院管理または緊急評価を検討", "emergency", "consultation"));

  const missing = [
    ...(d.totalCalcium.trim() ? [] : ["総Ca"]),
    ...(d.albumin.trim() || d.ionizedCalcium.trim() ? [] : ["Albまたはイオン化Ca"]),
    ...(d.pth === "unmeasured" ? ["PTH"] : []),
    ...(d.magnesiumPattern !== "unmeasured" || d.magnesium.trim() ? [] : ["Mg"]),
    ...(d.phosphorusPattern !== "unmeasured" || d.phosphorus.trim() ? [] : ["P"]),
    ...(d.creatinine.trim() || d.egfr.trim() ? [] : ["Cr／eGFR"]),
  ];
  const pretreatment = [
    ...(severeHyper ? ["体液状態・心不全／体液過剰リスク", "腎機能・尿量", "Ca・P・Mg・VitD状態", "薬剤禁忌・最新添付文書"] : []),
    ...(symptomaticHypo || severeHypo ? ["心電図・静脈路", "ジギタリス使用", "投与経路・Ca製剤・施設プロトコル"] : []),
    ...(calcitriol ? ["感染症を評価してからステロイド適応を判断"] : []),
  ];
  const monitoring = [
    ...(severeHyper ? ["Ca・P・Mg・Cr", "尿量・体液状態・心電図", "治療反応と有害事象"] : []),
    ...(symptomaticHypo || severeHypo ? ["イオン化Ca・症状", "心電図・血管外漏出", "Mg・P・腎機能"] : []),
    ...(lowMg ? ["Mg補正後のCa・Mg・K再評価"] : []),
    ...(hungry ? ["術後Ca・P・Mgの反復測定"] : []),
  ];
  const cautions = [
    ...(fhh ? ["CCCR低値のみでFHHを確定しない。PHPTを完全除外せず、交絡因子を確認します。"] : []),
    ...(myeloma ? ["SPEP単独では軽鎖型を見逃す可能性があります。PTHrP関連高Caも完全には除外しません。"] : []),
    ...(calcitriol ? ["感染症除外前にステロイドへ機械的に誘導しません。ACE・sIL-2R単独で確定しません。"] : []),
    ...(ckdMbd ? ["単回PTHで一般的PHPTと診断せず、腎機能と経時変化を評価します。"] : []),
    ...(lowMg ? ["原発性副甲状腺機能低下症と断定せず、Ca単独補充への反応不良を再評価します。"] : []),
  ];
  const sorted = sortActions(actions);
  const summary = sorted.filter((item) => item.category !== "pretreatment" && item.category !== "monitoring").slice(0, 6);
  const characterMessage = redFlag
    ? "ここは皮肉を言う場面ではありません。画面操作より患者評価を優先してください。"
    : lowMg ? "Caだけで戻らない。Mgを見ていないなら、まあ当然です。"
    : "確認は順番が大切です。診断名より、まず次の行動を整理しましょう。";
  return { urgency, redFlag, redFlagReasons, summary, actions: sorted, missing, pretreatment, monitoring, cautions, characterMessage };
}

export function formatActions(result: ActionCenterResult, scope: "summary" | "all" | "incomplete", completed: string[] = []): string {
  const source = scope === "summary" ? result.summary : scope === "incomplete" ? result.actions.filter((item) => !completed.includes(item.id)) : result.actions;
  return [
    "【Action Center】",
    ...source.map((item) => `□ [${actionUrgencyLabel(item.urgency)}] ${item.label}`),
    ...(result.pretreatment.length ? ["", "【開始前確認】", ...result.pretreatment.map((item) => `□ ${item}`)] : []),
    ...(result.monitoring.length ? ["", "【開始後モニタリング】", ...result.monitoring.map((item) => `□ ${item}`)] : []),
  ].join("\n");
}

export function treatmentSafetyFor(actionId: string): string[] {
  const medicationId = actionId === "antiresorptive" ? "zoledronic" : actionId === "iv-calcium" ? "iv-calcium" : actionId;
  return medications.find((entry) => entry.id === medicationId)?.cautions ?? [];
}
