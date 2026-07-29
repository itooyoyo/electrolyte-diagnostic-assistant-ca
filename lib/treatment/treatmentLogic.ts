import type { TreatmentAssessment, TreatmentInput, TreatmentSeverity } from "./types.ts";

const symptomLabels: Record<string, string> = {
  tetany: "テタニー", numbness: "しびれ", spasm: "筋痙攣", laryngospasm: "喉頭痙攣",
  seizure: "けいれん", consciousness: "意識障害", qtLong: "QT延長", arrhythmia: "不整脈",
  heartFailure: "心不全", vomiting: "嘔吐", oliguria: "乏尿", anuria: "無尿",
};

const emergencySymptoms = new Set(["tetany", "laryngospasm", "seizure", "consciousness", "qtLong", "arrhythmia"]);

export function assessTreatment(input: TreatmentInput): TreatmentAssessment {
  const ca = Number(input.correctedCalcium);
  const hasCa = Number.isFinite(ca) && input.correctedCalcium.trim() !== "";
  const symptoms = new Set(input.symptoms);
  const contexts = new Set(input.contexts);
  const redFlags = input.symptoms.filter((id) => emergencySymptoms.has(id)).map((id) => symptomLabels[id]);
  if (hasCa && input.mode === "hyper" && ca >= 16) redFlags.push("補正Ca 16 mg/dL以上");
  if (hasCa && input.mode === "hypo" && ca < 7) redFlags.push("補正Ca 7 mg/dL未満");
  if (input.mode === "hyper" && (symptoms.has("oliguria") || symptoms.has("anuria"))) redFlags.push(symptoms.has("anuria") ? "無尿" : "乏尿");
  if (contexts.has("renalFailure") && input.mode === "hyper") redFlags.push("腎不全");

  let severity: TreatmentSeverity = "moderate";
  let severityLabel = "数値と症状を合わせて評価";
  const recommendations: string[] = [];
  const medicationIds: string[] = [];
  const monitoring = ["補正Ca・イオン化Ca", "P・Mg・腎機能", "症状・心電図"];
  const consultation: string[] = [];

  if (!hasCa && redFlags.length === 0) {
    return {
      severity: "moderate",
      severityLabel: "評価情報を入力",
      redFlags: [],
      recommendations: ["補正Ca、症状、腎機能、脱水・心機能を入力して治療候補を整理してください"],
      medicationIds: [],
      monitoring,
      consultation: [],
      message: "まず数値と症状を確認しましょう。薬剤名を急ぐのは、その後です。",
    };
  }

  if (input.mode === "hyper") {
    if (hasCa && ca < 12 && redFlags.length === 0) {
      severity = "mild"; severityLabel = "軽度高Ca";
      recommendations.push("飲水、Ca／VitD／原因薬剤の確認、脱水評価、原疾患治療、Ca再検を検討");
    } else if (hasCa && ca < 14 && redFlags.length === 0) {
      severity = "moderate"; severityLabel = "中等度高Ca";
      recommendations.push("脱水と症状を評価し、必要なら個別化した生理食塩水補液を検討");
      if (contexts.has("dehydration")) medicationIds.push("saline", "furosemide");
    } else {
      severity = hasCa && ca >= 16 || contexts.has("renalFailure") ? "critical" : "severe";
      severityLabel = severity === "critical" ? "高Caクリーゼ／緊急対応" : "重症高Ca";
      recommendations.push("緊急評価、脱水補正、速効性治療と骨吸収抑制治療を病態に応じて検討");
      medicationIds.push("saline", "calcitonin");
      if (contexts.has("malignancy")) medicationIds.push("zoledronic", "pamidronate", "denosumab");
    }
    if (contexts.has("dehydration") && !medicationIds.includes("saline")) medicationIds.push("saline");
    if (contexts.has("vitaminD125High") || contexts.has("lymphoma") || contexts.has("vitaminDExcess")) medicationIds.push("glucocorticoid");
    if (contexts.has("vitaminDExcess")) recommendations.push("原因となるVitD・Ca製剤の中止と摂取量確認を検討");
    if (contexts.has("pthDependent")) recommendations.push("原発性副甲状腺機能亢進症などの原因評価と手術適応評価へ誘導");
    if (contexts.has("ckdMbd")) recommendations.push("CKD-MBD専用セクションでCa・P・PTH・経時変化・透析歴・石灰化・既存治療を総合評価");
    if (hasCa && ca >= 16 || contexts.has("renalFailure") && (symptoms.has("oliguria") || symptoms.has("anuria"))) {
      consultation.push("腎臓内科へ緊急相談し、透析適応・条件を個別検討");
    }
    if (contexts.has("heartFailure")) consultation.push("十分な補液が困難な可能性があり、循環器・腎臓内科と補液量を個別調整");
    monitoring.push("血圧・脈拍・SpO₂・肺音・体重・入出量", "Na・K・尿量");
  } else {
    if (hasCa && ca > 8 && redFlags.length === 0) {
      severity = "mild"; severityLabel = "軽度低Ca";
      recommendations.push("食事評価、経口Ca、Mg・25(OH)D確認、原因治療と再検を検討");
      medicationIds.push("oral-calcium");
    } else if (hasCa && ca >= 7 && redFlags.length === 0) {
      severity = "moderate"; severityLabel = "無症候性中等度低Ca";
      recommendations.push("経口Ca、活性型VitD、Mg補正、原因治療、尿Ca監視を検討");
      medicationIds.push("oral-calcium", "active-vitamin-d");
    } else {
      severity = "severe"; severityLabel = redFlags.length ? "症候性高度低Ca／緊急対応" : "高度低Ca";
      recommendations.push("心電図監視下で静注Ca適応を評価し、Ca・Mg・Pを反復確認");
      medicationIds.push("iv-calcium", "oral-calcium", "active-vitamin-d");
    }
    if (contexts.has("lowMagnesium")) recommendations.unshift("低Mg補正を優先評価。Ca投与のみでは改善しないことがあります");
    if (contexts.has("postNeckSurgery")) recommendations.push("術後副甲状腺機能低下症とHungry bone syndromeを評価");
    if (contexts.has("denosumab")) recommendations.push("デノスマブ関連の遷延性低Caを警戒");
    if (contexts.has("ppi")) recommendations.push("PPI併用による炭酸Ca吸収低下を考慮し、服薬・食事・VitD・Mgと製剤変更を再評価");
    if (contexts.has("hypoparathyroidism")) recommendations.push("血清Ca正常化だけを目標にせず、腎保護と高Ca尿・尿路結石・腎石灰化回避を重視");
    if (contexts.has("hypercalciuria")) medicationIds.push("thiazide");
    monitoring.push("尿Caまたは尿Ca/Cr", "Ca×P積・腎結石・腎石灰化");
  }

  const uniqueMedicationIds = [...new Set(medicationIds)];
  const serious = redFlags.length > 0 || severity === "critical";
  const message = serious
    ? input.mode === "hyper"
      ? "高度高Caまたは重症所見があります。画面操作より緊急評価と専門科相談を優先してください。"
      : "症候性低Caです。心電図監視下での治療を検討し、患者評価を優先してください。"
    : input.mode === "hyper"
      ? "脱水補正前のフロセミド。腎臓に試練を与える趣味がおありで？"
      : contexts.has("lowMagnesium")
        ? "低Caが治らない。Mgを測っていないなら、まあ当然です。"
        : "カルシウム3 g。元素Caですか、製剤量ですか。そこは大事です。";

  return { severity, severityLabel, redFlags, recommendations, medicationIds: uniqueMedicationIds, monitoring, consultation, message };
}
