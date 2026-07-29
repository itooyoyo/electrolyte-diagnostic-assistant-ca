import { medications } from "../../data/treatment/treatmentData.ts";
import { assessDifferential } from "../differentialLogic.ts";
import type { ActionCenterInput, ActionCenterResult, ActionCategory, ActionUrgency, ClinicalAction, DiagnosticCard, DiagnosticMissing } from "./types.ts";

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
    symptoms: [], contexts: [], completed: [], hemoglobin: "", agRatio: "", cccr: "",
  };
}

const missing = (values: Partial<DiagnosticMissing>): DiagnosticMissing => ({
  tests: uniqueText(values.tests ?? []), history: uniqueText(values.history ?? []), medications: uniqueText(values.medications ?? []),
  examination: uniqueText(values.examination ?? []), course: uniqueText(values.course ?? []),
});
const uniqueText = (values: string[]) => [...new Set(values.filter(Boolean))];
const numericSupport = (label: string, value: string, unit: string, interpretation: string) =>
  value.trim() ? `${label} ${value} ${unit}${interpretation ? `（${interpretation}）` : ""}` : "";

export function buildDiagnosticCards(input: ActionCenterInput): DiagnosticCard[] {
  const d = input.differential;
  const assessment = assessDifferential(d);
  if (!assessment.ready || !assessment.status || assessment.status === "normal") return [];
  const ca = assessment.correctedCalcium;
  const caText = ca === undefined ? "" : `補正Ca ${ca.toFixed(1)} mg/dL（${assessment.status === "high" ? "高値" : "低値"}）`;
  const findings = new Set(d.findings);
  const contexts = new Set(input.contexts);
  const cards: DiagnosticCard[] = [];
  const add = (card: DiagnosticCard) => { if (!cards.some((item) => item.id === card.id)) cards.push({ ...card, supports: uniqueText(card.supports), contradictions: uniqueText(card.contradictions), nextChecks: uniqueText(card.nextChecks) }); };
  const pthNonSuppressed = d.pth === "high" || d.pth === "inappropriatelyNormal";
  const pthLow = d.pth === "low" || d.pth === "suppressed" || d.pth === "inappropriatelyNormal";
  const lowMg = d.magnesiumPattern === "low" || Number(d.magnesium) > 0 && Number(d.magnesium) < 1.2;
  const ckd = findings.has("ckd") || Number(d.egfr) > 0 && Number(d.egfr) < 30;

  if (assessment.status === "high" && pthNonSuppressed && !ckd) add({
    id: "phpt", name: "原発性副甲状腺機能亢進症", tier: "primary", priority: "high",
    reason: `高Ca血症${d.pth === "high" ? "でPTHが高値" : "に対してPTHが抑制されておらず"}${d.phosphorusPattern === "low" ? "、Pが低値" : ""}であるため、PTH依存性高Ca血症、特にPHPTを優先して考えます。`,
    supports: [caText, d.pth === "high" ? "PTH高値" : "高Caに対してPTHが不適切正常", numericSupport("P", d.phosphorus, "mg/dL", d.phosphorusPattern === "low" ? "低値" : ""), d.phosphorusPattern === "low" && !d.phosphorus ? "P低値" : ""],
    contradictions: d.urineCalciumPattern === "low" ? ["尿中Ca排泄低下は典型的PHPTと一致しにくく、FHHまたは尿中Caを低下させる条件の再評価が必要です。"] : [],
    missing: missing({ tests: ["尿Ca・尿Cr", "CCCRまたは24時間尿Ca", ...(d.vitaminD25 === "unmeasured" ? ["25(OH)D"] : [])], history: ["家族歴", "過去のCa推移"], medications: ["リチウム・サイアザイド"], examination: ["腎結石・骨密度"], course: [] }),
    nextChecks: ["尿Ca・尿CrとCCCR", "25(OH)D", "家族歴・過去Ca", "腎結石・骨密度評価"],
    caution: "頸部US・シンチは診断検査ではなく、手術を検討する際の局在評価です。",
  });
  if (assessment.status === "high" && pthNonSuppressed && (d.urineCalciumPattern === "low" || findings.has("familyHypercalcemia"))) add({
    id: "fhh", name: "家族性低カルシウム尿性高カルシウム血症（FHH）", tier: cards.length ? "exclude" : "primary", priority: "high",
    reason: `軽度高Ca血症、PTH非抑制${d.urineCalciumPattern === "low" ? "、尿中Ca排泄低下" : ""}${findings.has("familyHypercalcemia") ? "および家族歴" : ""}があるため、FHHを鑑別上重視します。`,
    supports: [caText, d.urineCalciumPattern === "low" ? "尿Ca低値" : "", input.cccr ? `CCCR ${input.cccr}（低値）` : "", findings.has("familyHypercalcemia") ? "家族に軽度高Ca血症" : "", "高Caに対してPTH非抑制"],
    contradictions: d.urineCalciumPattern === "high" ? ["尿中Ca排泄が保たれており、典型的FHHとは一致しにくい所見です。"] : [],
    missing: missing({ tests: [!input.cccr ? "CCCR" : "", d.vitaminD25 === "unmeasured" ? "25(OH)D" : ""], history: ["採尿条件", "家族のCa", "過去Ca"], medications: ["サイアザイド"], examination: [], course: [] }),
    nextChecks: ["採尿条件・Ca摂取量", "腎機能・25(OH)D", "家族のCa・過去Ca", "必要に応じ遺伝学的評価"],
    caution: "CCCR低値のみでFHHを確定せず、PHPTを完全には除外しません。",
  });
  if (assessment.status === "high" && d.pth === "suppressed" && d.pthrp === "high") add({
    id: "pthrp", name: "PTHrP関連悪性腫瘍性高Ca血症", tier: "primary", priority: "high",
    reason: `PTHが抑制され、PTHrPが高値${findings.has("weightLoss") ? "で体重減少を伴う" : ""}ため、悪性腫瘍関連高Ca血症を優先して考えます。`,
    supports: [caText, "PTH抑制", "PTHrP高値", findings.has("weightLoss") ? "体重減少" : "", contexts.has("dehydration") ? "脱水" : ""],
    contradictions: [], missing: missing({ tests: ["CBC・LDH・ALP", "胸腹部画像"], history: ["悪性腫瘍歴・全身症状"], medications: [], examination: ["リンパ節・原発巣を示唆する所見"], course: ["Ca推移"] }),
    nextChecks: ["悪性腫瘍検索", "Ca・P・Mg・腎機能", "腫瘍関連診療科への早期相談"],
    caution: "PTHrP単独で原発癌を断定しません。",
  });
  const myeloma = assessment.status === "high" && d.pth === "suppressed" && (findings.has("anemia") || Number(input.hemoglobin) > 0 && Number(input.hemoglobin) < 10) && (findings.has("bonePain") || contexts.has("proteinuria") || d.totalProteinPattern === "high" || d.agRatioPattern === "low");
  if (myeloma) add({
    id: "myeloma", name: "多発性骨髄腫", tier: cards.length ? "exclude" : "primary", priority: "high",
    reason: `高Ca${input.hemoglobin || findings.has("anemia") ? "、貧血" : ""}${Number(d.creatinine) >= 1.5 ? "、腎障害" : ""}${findings.has("bonePain") ? "、骨痛" : ""}${d.totalProteinPattern === "high" || d.agRatioPattern === "low" ? "、異常蛋白所見" : ""}が組み合わさるため、多発性骨髄腫を早期に除外する必要があります。`,
    supports: [caText, numericSupport("Hb", input.hemoglobin, "g/dL", Number(input.hemoglobin) < 10 ? "低値" : ""), findings.has("anemia") && !input.hemoglobin ? "貧血" : "", numericSupport("Cr", d.creatinine, "mg/dL", Number(d.creatinine) >= 1.5 ? "腎障害" : ""), findings.has("bonePain") ? "骨痛" : "", numericSupport("総蛋白", d.totalProtein, "g/dL", d.totalProteinPattern === "high" ? "高値" : ""), d.agRatioPattern === "low" ? `A/G比${input.agRatio ? ` ${input.agRatio}` : ""}（低値）` : "", contexts.has("proteinuria") ? "蛋白尿" : ""],
    contradictions: d.pth === "high" ? ["PTH高値は骨髄腫単独によるPTH非依存性高Caと整合せず、併存病態を再評価します。"] : [],
    missing: missing({ tests: ["血清免疫固定", "血清遊離軽鎖・κ/λ比", "定量免疫グロブリン", "尿蛋白電気泳動・尿免疫固定"], history: [], medications: [], examination: ["骨病変画像"], course: [] }),
    nextChecks: ["SPEP＋血清免疫固定＋血清遊離軽鎖", "尿蛋白電気泳動・尿免疫固定", "骨病変画像", "血液内科相談"],
    caution: "SPEP単独では軽鎖型を見逃す可能性があります。",
  });
  if (assessment.status === "high" && d.pth === "suppressed" && d.vitaminD25 === "high") add({
    id: "vitd-toxic", name: "ビタミンD過剰／中毒", tier: cards.length ? "exclude" : "primary", priority: "high",
    reason: "PTH抑制性高Ca血症に加えて25(OH)Dが高値であるため、ビタミンD過剰による高Ca血症を考えます。",
    supports: [caText, "PTH抑制", "25(OH)D高値"], contradictions: [],
    missing: missing({ tests: ["P・腎機能・尿Ca"], history: ["サプリメント摂取量・期間"], medications: ["VitD・Ca製剤"], examination: [], course: ["服用開始後のCa推移"] }),
    nextChecks: ["VitD・Ca摂取量", "P・腎機能・尿Ca"], caution: "原因製剤の確認なしに単一治療を確定しません。",
  });
  if (assessment.status === "high" && d.pth === "suppressed" && d.vitaminD125 === "high") add({
    id: "calcitriol", name: "リンパ腫／肉芽腫性疾患", tier: cards.length ? "exclude" : "primary", priority: "high",
    reason: "PTH抑制性高Ca血症で1,25(OH)₂Dが高値であるため、リンパ腫や肉芽腫性疾患による活性型VitD産生を考えます。",
    supports: [caText, "PTH抑制", "1,25(OH)₂D高値", d.ldhPattern === "high" ? "LDH高値" : ""],
    contradictions: [], missing: missing({ tests: ["CBC・LDH・sIL-2R", "胸部画像", "IGRA・真菌症評価"], history: ["発熱・感染曝露"], medications: [], examination: ["リンパ節・脾腫"], course: [] }),
    nextChecks: ["胸部画像・リンパ節評価", "感染症・結核・真菌症評価", "必要に応じ生検"],
    caution: "ACE・sIL-2R単独で確定せず、感染症除外前にステロイドへ機械的に誘導しません。",
  });
  if (assessment.status === "high" && pthNonSuppressed && ckd && d.phosphorusPattern === "high") add({
    id: "ckd-mbd", name: "CKD-MBD／三次性副甲状腺機能亢進症", tier: "primary", priority: "high",
    reason: `高度腎機能低下${d.phosphorusPattern === "high" ? "、高P" : ""}、PTH高値、高Caがあり、一般的なPHPTよりもCKD-MBDまたは三次性副甲状腺機能亢進症を優先して評価します。`,
    supports: [caText, numericSupport("eGFR", d.egfr, "mL/min/1.73m²", "高度低下"), numericSupport("P", d.phosphorus, "mg/dL", "高値"), "PTH高値", findings.has("ckd") ? "CKD既往" : ""],
    contradictions: [], missing: missing({ tests: ["Ca・P・PTH・ALPの経時変化", "25(OH)D"], history: ["透析条件・CKD経過"], medications: ["活性型VitD・リン吸着薬・カルシミメティクス"], examination: ["異所性石灰化"], course: [] }),
    nextChecks: ["経時変化と既存治療", "透析条件", "腎臓内科相談"],
    caution: "単回PTHで一般的PHPTとして扱いません。",
  });
  if (assessment.status === "low" && lowMg) add({
    id: "low-mg", name: "低Mg血症関連低Ca血症", tier: "primary", priority: "high",
    reason: `低Ca血症に加えてMgが低く、PTH反応が低Caに対して不十分であるためです。低MgはPTH分泌低下とPTH抵抗性の双方を起こし得ます。`,
    supports: [caText, numericSupport("Mg", d.magnesium, "mg/dL", "低値"), !d.magnesium && d.magnesiumPattern === "low" ? "Mg低値" : "", pthLow ? "低Caに対してPTH反応が不十分" : "", findings.has("persistentHypocalcemia") ? "Ca補充への反応不良" : ""],
    contradictions: [], missing: missing({ tests: ["Mg再検・K・P・Cr"], history: ["下痢・アルコール・栄養状態"], medications: ["PPI・利尿薬・シスプラチン"], examination: [], course: ["Ca補充への反応"] }),
    nextChecks: ["Mg再検", "K・P・Cr", "薬剤歴", "消化管喪失・栄養評価"],
    caution: "低Mg補正前に原発性副甲状腺機能低下症と断定しません。",
  });
  if (assessment.status === "low" && findings.has("parathyroidSurgery") && (d.alpPattern === "high" || Number(d.alp) > 500) && d.phosphorusPattern === "low") add({
    id: "hungry-bone", name: "Hungry bone syndrome", tier: "primary", priority: "high",
    reason: `副甲状腺手術後早期の低Caに加えて、低P、ALP高値${lowMg ? "、Mg低下" : ""}があるため、Hungry bone syndromeを優先して考えます。`,
    supports: [caText, "副甲状腺手術後", numericSupport("P", d.phosphorus, "mg/dL", "低値"), numericSupport("ALP", d.alp, "U/L", "高値"), numericSupport("Mg", d.magnesium, "mg/dL", lowMg ? "低値" : "")],
    contradictions: [], missing: missing({ tests: ["イオン化Ca・PTH"], history: ["手術日・術後日数"], medications: ["Ca・活性型VitD補充内容"], examination: ["しびれ・テタニー"], course: ["反復Ca・P・Mg"] }),
    nextChecks: ["術後経過・症状", "イオン化Ca", "Ca・P・Mg反復測定"],
    caution: "術後副甲状腺機能低下症も併せて評価します。",
  });
  if (assessment.status === "low" && pthLow && !lowMg) add({
    id: "hypopara", name: "副甲状腺機能低下症", tier: cards.length ? "exclude" : "primary", priority: "medium",
    reason: `低Ca${d.phosphorusPattern === "high" ? "、高P" : ""}に対してPTHが低値または不適切正常であるため、副甲状腺機能低下症を考えます。`,
    supports: [caText, d.phosphorusPattern === "high" ? "P高値" : "", "低Caに対してPTH低値／不適切正常"],
    contradictions: [], missing: missing({ tests: ["尿Ca"], history: ["頸部手術・放射線歴", "自己免疫・家族歴"], medications: [], examination: [], course: [] }),
    nextChecks: ["Mg・P・尿Ca", "手術歴・自己免疫歴"],
  });
  if (assessment.status === "low" && d.pth === "unmeasured" && !cards.length) add({
    id: "low-ca-needs-data", name: "低Ca血症：原因分類に追加情報が必要", tier: "needsData", priority: "pending",
    reason: "低Ca血症を認めますが、PTH反応が未測定のため、副甲状腺機能・VitD・腎機能・Mg関連の原因分類は保留します。",
    supports: [caText, ...input.symptoms.map((item) => ({ tetany: "テタニー", qtLong: "QT延長", seizure: "けいれん", consciousness: "意識障害" }[item] ?? "")).filter(Boolean)],
    contradictions: [], missing: missing({ tests: ["PTH", "P・Mg・Cr/eGFR", "25(OH)D"], history: ["手術歴・薬剤歴"], medications: [], examination: [], course: ["Ca推移"] }),
    nextChecks: ["PTH", "イオン化Ca", "P・Mg・腎機能", "25(OH)D"],
    caution: "原因確定を待たず、Red Flagがあれば緊急対応を優先します。",
  });
  if (!cards.length && assessment.priority.length) {
    assessment.priority.slice(0, 3).forEach((item, index) => add({
      id: `assessment-${index}`, name: item.name, tier: index === 0 ? "primary" : index === 1 ? "exclude" : "needsData",
      priority: index === 0 ? "medium" : "low", reason: item.rationale, supports: [caText],
      contradictions: [], missing: missing({ tests: item.tests }), nextChecks: item.tests, caution: item.caution,
    }));
  }
  return cards;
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
  const summaryCandidates = sorted.filter((item) => item.category !== "pretreatment" && item.category !== "monitoring");
  const summary = redFlag
    ? [...summaryCandidates.filter((item) => ["safety", "redFlag", "assessment"].includes(item.category)).slice(0, 4),
      ...summaryCandidates.filter((item) => item.category === "emergencyTreatment").slice(0, 1)]
    : summaryCandidates.slice(0, 5);
  const characterMessage = redFlag
    ? "ここは皮肉を言う場面ではありません。画面操作より患者評価を優先してください。"
    : lowMg ? "Caだけで戻らない。Mgを見ていないなら、まあ当然です。"
    : "確認は順番が大切です。診断名より、まず次の行動を整理しましょう。";
  return { urgency, redFlag, redFlagReasons, summary, actions: sorted, missing, pretreatment, monitoring, cautions, characterMessage, diagnoses: buildDiagnosticCards(input) };
}

export function formatDifferential(result: ActionCenterResult): string {
  return result.diagnoses.map((item) => [
    `【${item.name}｜優先度：${item.priority === "high" ? "高" : item.priority === "medium" ? "中" : item.priority === "low" ? "低" : "判定保留"}】`,
    `理由：${item.reason}`, `支持：${item.supports.join("、") || "入力情報不足"}`,
    `矛盾：${item.contradictions.join("、") || "現時点で明らかな矛盾所見なし"}`,
    `次に確認：${item.nextChecks.join("、")}`,
  ].join("\n")).join("\n\n");
}

export function formatClinicalNote(result: ActionCenterResult): string {
  const first = result.diagnoses[0];
  if (!first) return "Ca、Albまたはイオン化Ca、症状、PTH等の入力後に鑑別を整理する。";
  return `${first.name}を${first.priority === "high" ? "優先して" : "鑑別として"}考える。${first.reason} 支持所見は${first.supports.slice(0, 4).join("、")}。${first.contradictions[0] ? `再評価点は${first.contradictions[0]}` : ""} 次に${first.nextChecks.slice(0, 4).join("、")}を確認・検討する。`;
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
