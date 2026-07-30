import { medications } from "../../data/treatment/treatmentData.ts";
import { advancedDetailsFor } from "../specialistTreatmentLogic.ts";
import { assessDifferential } from "../differentialLogic.ts";
import type { ActionCenterInput, ActionCenterResult, ActionCategory, ActionUrgency, CauseTreatmentPlan, ClinicalAction, DiagnosticCard, DiagnosticMissing } from "./types.ts";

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
    symptoms: [], contexts: [], completed: [], hemoglobin: "", agRatio: "", cccr: "", pthValue: "", postoperativeDay: "",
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
  if (!assessment.ready || !assessment.status) {
    if (!d.totalCalcium.trim() && !d.ionizedCalcium.trim()) return [];
    return [{
      id: "incomplete-data", name: "Ca異常：追加情報が必要", tier: "needsData", priority: "pending",
      reason: "総Caのみでは真のCa異常を判定できません。Albまたはイオン化Ca、症状、PTHなどを確認してから原因分類を行います。",
      supports: [d.totalCalcium.trim() ? `総Ca ${d.totalCalcium} mg/dL（未補正）` : "", d.ionizedCalcium.trim() ? `イオン化Ca ${d.ionizedCalcium} mmol/L` : ""].filter(Boolean),
      contradictions: ["Albまたはイオン化Caが未入力のため、補正Caや真の高Ca血症を確定できません。"],
      missing: missing({
        tests: [!d.albumin.trim() && !d.ionizedCalcium.trim() ? "Albまたはイオン化Ca" : "", d.pth === "unmeasured" ? "PTH" : "", !d.phosphorus.trim() && d.phosphorusPattern === "unmeasured" ? "P" : "", !d.magnesium.trim() && d.magnesiumPattern === "unmeasured" ? "Mg" : "", !d.creatinine.trim() && !d.egfr.trim() ? "Cr/eGFR" : ""],
        history: [input.symptoms.length === 0 ? "症状・Red Flag" : ""],
      }),
      nextChecks: ["Albまたはイオン化Ca", "症状・Red Flag", "PTH", "P・Mg・Cr/eGFR"],
      caution: "追加情報が揃うまで単一疾患や原因別治療を確定しません。",
    }];
  }
  if (assessment.status === "normal") return [];
  const ca = assessment.correctedCalcium;
  const caText = ca === undefined ? "" : `補正Ca ${ca.toFixed(1)} mg/dL（${assessment.status === "high" ? "高値" : "低値"}）`;
  const findings = new Set(d.findings);
  const contexts = new Set(input.contexts);
  const symptoms = new Set(input.symptoms);
  const cards: DiagnosticCard[] = [];
  const hyperRenalSymptoms = ["polyuria", "thirst", "dehydration"].filter((id) => symptoms.has(id));
  const lowNeuromuscularSymptoms = ["perioralNumbness", "distalNumbness", "tetany", "carpopedalSpasm"].filter((id) => symptoms.has(id));
  const symptomSupport = assessment.status === "high" && hyperRenalSymptoms.length
    ? "多尿・口渇・脱水（高Caによる尿濃縮障害を支持）"
    : assessment.status === "low" && lowNeuromuscularSymptoms.length
      ? "しびれ・テタニー等（症候性低Caを支持）" : "";
  const symptomReason = assessment.status === "high" && hyperRenalSymptoms.length >= 2
    ? " 多尿・口渇・脱水は高Caによる尿濃縮障害と整合します。"
    : assessment.status === "low" && lowNeuromuscularSymptoms.length
      ? " しびれ・テタニー等の神経筋症状は症候性低Caを支持します。" : "";
  const add = (card: DiagnosticCard) => {
    if (!cards.some((item) => item.id === card.id)) cards.push({
      ...card, reason: `${card.reason}${symptomReason}`, supports: uniqueText([...card.supports, symptomSupport]),
      contradictions: uniqueText(card.contradictions), nextChecks: uniqueText(card.nextChecks),
    });
  };
  const pthNonSuppressed = d.pth === "high" || d.pth === "inappropriatelyNormal";
  const pthLow = d.pth === "low" || d.pth === "suppressed" || d.pth === "inappropriatelyNormal";
  const lowMg = d.magnesiumPattern === "low" || Number(d.magnesium) > 0 && Number(d.magnesium) <= 1.2;
  const lowPhosphorus = d.phosphorusPattern === "low" || Number(d.phosphorus) > 0 && Number(d.phosphorus) < 2.5;
  const ckd = findings.has("ckd") || Number(d.egfr) > 0 && Number(d.egfr) < 30;
  const strongFhh = assessment.status === "high" && pthNonSuppressed && d.urineCalciumPattern === "low" && findings.has("familyHypercalcemia");

  if (assessment.status === "high" && pthNonSuppressed && !ckd) add({
    id: "phpt", name: "原発性副甲状腺機能亢進症", tier: "primary", priority: "high",
    reason: `高Ca血症に対してPTHが${d.pth === "high" ? "高値" : "抑制されていません"}${lowPhosphorus ? "。さらにPが低値である" : ""}ため、PTH依存性高Ca血症、特にPHPTを優先して考えます。`,
    supports: [caText, input.pthValue ? numericSupport("PTH", input.pthValue, "pg/mL", d.pth === "high" ? "高値" : "高Caに対して非抑制") : d.pth === "high" ? "PTH高値" : "高Caに対してPTHが不適切正常", numericSupport("P", d.phosphorus, "mg/dL", lowPhosphorus ? "低値" : ""), lowPhosphorus && !d.phosphorus ? "P低値" : "", Number(d.egfr) >= 60 ? numericSupport("eGFR", d.egfr, "mL/min/1.73m²", "腎機能保持") : ""],
    contradictions: d.urineCalciumPattern === "low" ? ["尿中Ca排泄低下は典型的PHPTと一致しにくく、FHHまたは尿中Caを低下させる条件の再評価が必要です。"] : d.urineCalciumPattern === "unmeasured" ? ["尿中Ca排泄が未評価で、FHHを除外できていません。"] : [],
    missing: missing({ tests: [d.urineCalciumPattern === "unmeasured" ? "尿Ca" : "", !d.urineCreatinine.trim() ? "尿Cr" : "", !input.cccr ? "CCCRまたは24時間尿Ca" : "", ...(d.vitaminD25 === "unmeasured" ? ["25(OH)D"] : [])], history: ["家族歴", "過去のCa推移", "腎結石歴"], medications: ["リチウム・サイアザイド"], examination: ["骨密度"], course: [] }),
    nextChecks: ["尿Ca・尿CrとCCCR", "25(OH)D", "家族歴・過去Ca", "腎結石・骨密度評価"],
    caution: "頸部US・シンチは診断検査ではなく、手術を検討する際の局在評価です。",
  });
  if (assessment.status === "high" && pthNonSuppressed && (d.urineCalciumPattern === "low" || findings.has("familyHypercalcemia"))) add({
    id: "fhh", name: "家族性低カルシウム尿性高カルシウム血症（FHH）疑い", tier: strongFhh ? "primary" : cards.length ? "exclude" : "primary", priority: "high",
    reason: `軽度高Ca血症、PTH非抑制${d.urineCalciumPattern === "low" ? "、尿中Ca排泄低下" : ""}${findings.has("familyHypercalcemia") ? "および家族歴" : ""}があるため、FHHを鑑別上重視します。`,
    supports: [caText, d.urineCalciumPattern === "low" ? "尿Ca低値" : "", input.cccr ? `CCCR ${input.cccr}（低値）` : "", findings.has("familyHypercalcemia") ? "家族に軽度高Ca血症" : "", "高Caに対してPTH非抑制"],
    contradictions: d.urineCalciumPattern === "high" ? ["尿中Ca排泄が保たれており、典型的FHHとは一致しにくい所見です。"] : [],
    missing: missing({ tests: [!input.cccr ? "CCCR" : "", d.vitaminD25 === "unmeasured" ? "25(OH)D" : ""], history: ["採尿条件", "家族のCa", "過去Ca"], medications: ["サイアザイド"], examination: [], course: [] }),
    nextChecks: ["採尿条件・Ca摂取量", "腎機能・25(OH)D", "家族のCa・過去Ca", "必要に応じ遺伝学的評価"],
    caution: "CCCR低値のみでFHHを確定せず、VitD欠乏、CKD、低Ca摂取、サイアザイド、採尿不十分による低値も評価します。PHPTも完全には除外しません。",
  });
  if (assessment.status === "high" && d.pth === "suppressed" && d.pthrp === "high") add({
    id: "pthrp", name: "PTHrP関連悪性腫瘍性高Ca血症", tier: "primary", priority: "high",
    reason: `PTHが抑制され、PTHrPが高値${findings.has("weightLoss") || symptoms.has("weightLoss") ? "で体重減少を伴う" : ""}ため、悪性腫瘍関連高Ca血症を優先して考えます。`,
    supports: [caText, input.pthValue ? numericSupport("PTH", input.pthValue, "pg/mL", "抑制") : "PTH抑制", "PTHrP高値", findings.has("weightLoss") || symptoms.has("weightLoss") ? "体重減少" : "", contexts.has("dehydration") || symptoms.has("dehydration") ? "脱水" : "", numericSupport("Cr", d.creatinine, "mg/dL", Number(d.creatinine) >= 1.5 ? "腎機能悪化" : "")],
    contradictions: [], missing: missing({ tests: ["CBC・LDH・ALP", "胸腹部画像"], history: ["悪性腫瘍歴・全身症状"], medications: [], examination: ["リンパ節・原発巣を示唆する所見"], course: ["Ca推移"] }),
    nextChecks: ["悪性腫瘍検索", "Ca・P・Mg・腎機能", "腫瘍関連診療科への早期相談"],
    caution: "PTHrP単独で原発癌を断定しません。",
  });
  const myeloma = assessment.status === "high" && d.pth === "suppressed" && (findings.has("anemia") || Number(input.hemoglobin) > 0 && Number(input.hemoglobin) < 10) && (findings.has("bonePain") || symptoms.has("bonePain") || contexts.has("proteinuria") || d.totalProteinPattern === "high" || d.agRatioPattern === "low");
  if (myeloma) add({
    id: "myeloma", name: "多発性骨髄腫", tier: cards.length ? "exclude" : "primary", priority: "high",
    reason: `高Ca${input.hemoglobin || findings.has("anemia") ? "、貧血" : ""}${Number(d.creatinine) >= 1.5 ? "、腎障害" : ""}${findings.has("bonePain") || symptoms.has("bonePain") ? "、骨痛" : ""}${d.totalProteinPattern === "high" || d.agRatioPattern === "low" ? "、異常蛋白所見" : ""}が組み合わさるため、多発性骨髄腫を早期に除外する必要があります。`,
    supports: [caText, numericSupport("Hb", input.hemoglobin, "g/dL", Number(input.hemoglobin) < 10 ? "低値" : ""), findings.has("anemia") && !input.hemoglobin ? "貧血" : "", numericSupport("Cr", d.creatinine, "mg/dL", Number(d.creatinine) >= 1.5 ? "腎障害" : ""), findings.has("bonePain") || symptoms.has("bonePain") ? "骨痛" : "", numericSupport("総蛋白", d.totalProtein, "g/dL", d.totalProteinPattern === "high" ? "高値" : ""), d.agRatioPattern === "low" ? `A/G比${input.agRatio ? ` ${input.agRatio}` : ""}（低値）` : "", contexts.has("proteinuria") ? "蛋白尿" : ""],
    contradictions: d.pth === "high" ? ["PTH高値は骨髄腫単独によるPTH非依存性高Caと整合せず、併存病態を再評価します。"] : [],
    missing: missing({ tests: ["血清免疫固定", "血清遊離軽鎖・κ/λ比", "定量免疫グロブリン", "尿蛋白電気泳動・尿免疫固定"], history: [], medications: [], examination: ["骨病変画像"], course: [] }),
    nextChecks: ["SPEP＋血清免疫固定＋血清遊離軽鎖", "尿蛋白電気泳動・尿免疫固定", "骨病変画像", "血液内科相談"],
    caution: "SPEP単独では軽鎖型を見逃す可能性があります。",
  });
  if (assessment.status === "high" && d.pth === "suppressed" && d.vitaminD25 === "high") add({
    id: "vitd-toxic", name: "ビタミンD過剰／中毒", tier: cards.length ? "exclude" : "primary", priority: "high",
    reason: `PTH抑制性高Ca血症に加えて25(OH)Dが高値${findings.has("vitaminD") ? "で、VitD製剤またはサプリメント使用がある" : ""}ため、VitD過剰による高Ca血症を考えます。`,
    supports: [caText, input.pthValue ? numericSupport("PTH", input.pthValue, "pg/mL", "抑制") : "PTH抑制", "25(OH)D高値", findings.has("vitaminD") ? "VitD製剤／サプリメント使用" : ""],
    contradictions: d.vitaminD125 === "normal" ? ["1,25(OH)₂Dは正常で、活性型VitD産生亢進を主体とする病態とは異なります。"] : [],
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
    supports: [caText, numericSupport("eGFR", d.egfr, "mL/min/1.73m²", "高度低下"), numericSupport("P", d.phosphorus, "mg/dL", "高値"), input.pthValue ? numericSupport("PTH", input.pthValue, "pg/mL", "高値") : "PTH高値", findings.has("ckd") ? "CKD既往" : "", findings.has("activeVitaminD") ? "活性型VitD使用" : "", numericSupport("ALP", d.alp, "U/L", d.alpPattern === "high" ? "高値" : "")],
    contradictions: ["単回PTH値だけでは診断できず、薬剤と経時変化を含めた評価が必要です。"], missing: missing({ tests: ["Ca・P・PTH・ALPの経時変化", "25(OH)D"], history: ["透析歴・CKD経過"], medications: [findings.has("activeVitaminD") ? "" : "活性型VitD", "リン吸着薬", "カルシミメティクス"], examination: ["異所性石灰化"], course: [] }),
    nextChecks: ["経時変化と既存治療", "透析条件", "腎臓内科相談"],
    caution: "単回PTHで一般的PHPTとして扱いません。",
  });
  if (assessment.status === "low" && lowMg) add({
    id: "low-mg", name: "低Mg血症関連低Ca血症", tier: "primary", priority: "high",
    reason: `低Ca血症に加えてMgが低く、PTH反応が低Caに対して不十分であるためです。低MgはPTH分泌低下とPTH抵抗性の双方を起こし得ます。`,
    supports: [caText, numericSupport("イオン化Ca", d.ionizedCalcium, "mmol/L", "低値"), numericSupport("Mg", d.magnesium, "mg/dL", "低値"), !d.magnesium && d.magnesiumPattern === "low" ? "Mg低値" : "", input.pthValue ? numericSupport("PTH", input.pthValue, "pg/mL", "低Caに対して反応不十分") : pthLow ? "低Caに対してPTH反応が不十分" : "", findings.has("persistentHypocalcemia") ? "Ca補充への反応不良" : ""],
    contradictions: [], missing: missing({ tests: ["Mg再検・K・P・Cr"], history: ["下痢・アルコール・栄養状態"], medications: ["PPI・利尿薬・シスプラチン"], examination: [], course: ["Ca補充への反応"] }),
    nextChecks: ["Mg再検", "K・P・Cr", "薬剤歴", "消化管喪失・栄養評価"],
    caution: "低Mg存在下では原発性副甲状腺機能低下症を確定できません。現時点では断定しません。Mg補正後にPTH反応を再評価してください。",
  });
  if (assessment.status === "low" && findings.has("parathyroidSurgery") && (d.alpPattern === "high" || Number(d.alp) > 500) && d.phosphorusPattern === "low") add({
    id: "hungry-bone", name: "Hungry bone syndrome", tier: "primary", priority: "high",
    reason: `副甲状腺手術後早期の低Caに加えて、低P、ALP高値${lowMg ? "、Mg低下" : ""}があるため、Hungry bone syndromeを優先して考えます。`,
    supports: [caText, input.postoperativeDay ? `副甲状腺手術後${input.postoperativeDay}日` : "副甲状腺手術後", numericSupport("P", d.phosphorus, "mg/dL", "低値"), numericSupport("ALP", d.alp, "U/L", "高値"), numericSupport("Mg", d.magnesium, "mg/dL", lowMg ? "低値" : ""), input.symptoms.includes("perioralNumbness") ? "口周囲しびれ" : ""],
    contradictions: ["術後副甲状腺機能低下症との鑑別が必要で、PTH・P・ALP・術後経過を合わせて判断します。"], missing: missing({ tests: ["イオン化Ca・PTH"], history: [input.postoperativeDay ? "" : "手術日・術後日数"], medications: ["Ca・活性型VitD補充内容"], examination: [input.symptoms.includes("perioralNumbness") ? "" : "しびれ・テタニー"], course: ["反復Ca・P・Mg"] }),
    nextChecks: ["術後経過・症状", "イオン化Ca", "Ca・P・Mg反復測定"],
    caution: "術後副甲状腺機能低下症も併せて評価します。",
  });
  if (assessment.status === "low" && pthLow && (!lowMg || findings.has("parathyroidSurgery"))) add({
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
  if (strongFhh) {
    const fhhIndex = cards.findIndex((card) => card.id === "fhh");
    const phptIndex = cards.findIndex((card) => card.id === "phpt");
    if (fhhIndex >= 0) {
      cards[fhhIndex].tier = "primary";
      const [fhhCard] = cards.splice(fhhIndex, 1);
      cards.unshift(fhhCard);
    }
    const currentPhptIndex = cards.findIndex((card) => card.id === "phpt");
    if (phptIndex >= 0 && currentPhptIndex >= 0) cards[currentPhptIndex].tier = "exclude";
  }
  if (assessment.status === "low" && findings.has("parathyroidSurgery")) {
    const hungryIndex = cards.findIndex((card) => card.id === "hungry-bone");
    if (hungryIndex >= 0) {
      const [hungryCard] = cards.splice(hungryIndex, 1);
      hungryCard.tier = "primary";
      cards.unshift(hungryCard);
      cards.forEach((card, index) => {
        if (index > 0 && card.id === "hypopara") card.tier = "exclude";
      });
    }
  }
  return cards;
}

type LegacyCausePlan = Pick<CauseTreatmentPlan, "treatment" | "additionalTests" | "consultation" | "followup" | "caution">;

export function buildCauseTreatmentPlans(diagnoses: DiagnosticCard[], input?: ActionCenterInput): CauseTreatmentPlan[] {
  const plans: Record<string, LegacyCausePlan> = {
    phpt: { treatment: ["脱水・Ca摂取・原因薬を評価し、病態に応じた管理を検討", "手術適応を評価"], additionalTests: ["FHH除外：尿Ca・尿Cr・CCCR", "腎結石評価・骨密度", "手術候補では局在診断"], consultation: ["内分泌内科・外科への相談を検討"], followup: ["Ca・腎機能・骨評価を経時確認"], caution: "頸部US・シンチはPHPTの確定診断ではなく局在評価です。" },
    fhh: { treatment: ["通常は緊急治療や副甲状腺手術を自動提案しない"], additionalTests: ["採尿条件を整えてCCCRを再評価", "家族のCa・過去Ca", "必要に応じ遺伝学的検査"], consultation: ["不確実例では内分泌専門医相談を検討"], followup: ["Caと症状の推移を確認"], caution: "CCCR低値のみでFHHを確定しません。" },
    pthrp: { treatment: ["高Caの重症度に応じた治療を並行して検討", "原発腫瘍に対する治療方針を検討"], additionalTests: ["原発巣検索・病期評価"], consultation: ["腫瘍関連診療科へ早期相談を検討"], followup: ["Ca再上昇・腎機能・尿量を監視"], caution: "PTHrP値だけで原発癌や治療を確定しません。" },
    myeloma: { treatment: ["高Ca対応と骨髄腫治療の必要性を並行評価"], additionalTests: ["SPEP・免疫固定・血清遊離軽鎖", "尿蛋白電気泳動・尿免疫固定", "骨病変画像"], consultation: ["血液内科へ早期相談を検討"], followup: ["Ca・腎機能・血算・治療反応を追跡"], caution: "SPEP単独では軽鎖型を見逃す可能性があります。" },
    "vitd-toxic": { treatment: ["原因となるVitD・Ca製剤の中止必要性を評価", "重症度に応じた高Ca対応を検討"], additionalTests: ["摂取製剤・用量・期間", "P・腎機能・尿Ca"], consultation: ["重症例では内分泌・腎臓内科相談を検討"], followup: ["Ca・25(OH)D・腎機能を経時確認"], caution: "製剤・摂取歴を確認せず治療を確定しません。" },
    calcitriol: { treatment: ["原因病態の治療を検討", "感染症評価後にステロイド適応を判断"], additionalTests: ["胸部画像・リンパ節評価", "IGRA・結核・真菌症評価", "必要に応じ生検"], consultation: ["血液内科・呼吸器・感染症科への相談を検討"], followup: ["Ca・1,25(OH)₂D・原疾患活動性を追跡"], caution: "感染症除外前にステロイドへ機械的に誘導しません。" },
    "ckd-mbd": { treatment: ["活性型VitD・リン吸着薬・カルシミメティクスを再評価", "透析条件を含め個別治療を検討"], additionalTests: ["Ca・P・PTH・ALPの経時変化", "25(OH)D"], consultation: ["腎臓内科相談を検討"], followup: ["単回値ではなく経時変化を追跡"], caution: "一般的PHPTの治療へ自動的に統合しません。" },
    "low-mg": { treatment: ["Mg補正を優先して検討", "低Mgの原因治療を検討"], additionalTests: ["Mg再検・K・P・腎機能", "薬剤・下痢・栄養評価"], consultation: ["遷延・重症例では内分泌・腎臓内科相談を検討"], followup: ["Mg補正後にCa・PTH反応を再評価"], caution: "Ca単独補充では改善しにくく、低Mg補正前に原発性副甲状腺機能低下症と確定しません。" },
    "hungry-bone": { treatment: ["Ca補充・活性型VitDを検討", "Mg補正を検討"], additionalTests: ["イオン化Ca・P・Mg・PTH", "術後経過"], consultation: ["術者・内分泌科への早期相談を検討"], followup: ["Ca・P・Mgを頻回再検し補充量を調整"], caution: "低Ca値だけでICUや単一投与法を自動決定しません。" },
    hypopara: { treatment: ["症状と重症度に応じCa・活性型VitDを検討"], additionalTests: ["Mg・P・尿Ca", "手術・自己免疫歴"], consultation: ["内分泌内科相談を検討"], followup: ["Ca・P・尿Ca・腎機能を追跡"], caution: "血清Ca正常化のみを目標にせず腎保護も考慮します。" },
    "low-ca-needs-data": { treatment: ["Red Flagがあれば原因確定前に緊急補正を検討"], additionalTests: ["PTH・Mg・P・腎機能・25(OH)D"], consultation: ["症候性・高度低Caでは救急／内分泌相談を検討"], followup: ["症状・心電図・イオン化Caを反復評価"], caution: "原因情報不足のため維持治療を確定しません。" },
    "incomplete-data": { treatment: ["原因病態の治療は断定せず、追加情報入力後に再評価"], additionalTests: ["Albまたはイオン化Ca・症状・PTH・P・Mg・Cr/eGFR"], consultation: ["Red Flag確認後、必要に応じ相談を検討"], followup: ["入力情報を補完してCa異常と原因を再評価"], caution: "補正Ca・診断・処方を推測で確定しません。" },
  };
  return diagnoses.slice(0, 3).map((diagnosis) => {
    const plan = plans[diagnosis.id] ?? { treatment: ["原因確定後の個別治療を検討"], additionalTests: diagnosis.nextChecks, consultation: ["必要に応じ専門科相談を検討"], followup: ["Caと症状の推移を確認"], caution: "処方を自動決定しません。" };
    return { diagnosisId: diagnosis.id, diagnosisName: diagnosis.name, ...advancedDetailsFor(diagnosis, input), ...plan };
  });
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
  const symptomaticHypo = symptoms.has("tetany") || symptoms.has("seizure") || symptoms.has("qtLong") || symptoms.has("laryngospasm") || symptoms.has("carpopedalSpasm");
  const redFlagReasons = [
    ...(ca !== undefined && ca >= 16 ? ["補正Ca 16 mg/dL以上"] : []),
    ...(severeHypo ? ["補正Ca 7 mg/dL未満"] : []),
    ...(symptoms.has("consciousness") ? ["意識障害"] : []),
    ...(symptoms.has("seizure") ? ["けいれん"] : []),
    ...(symptoms.has("qtLong") ? ["QT延長"] : []),
    ...(symptoms.has("tetany") ? ["テタニー"] : []),
    ...(symptoms.has("oliguria") ? ["乏尿"] : []),
    ...(symptoms.has("severeArrhythmia") ? ["重篤な不整脈"] : []),
    ...(symptoms.has("shock") ? ["循環不全"] : []),
    ...(symptoms.has("hypotension") ? ["低血圧"] : []),
    ...(symptoms.has("laryngospasm") ? ["喉頭痙攣"] : []),
    ...(symptoms.has("respiratoryDistress") ? ["呼吸障害"] : []),
    ...(symptoms.has("oliguriaAnuria") ? ["乏尿／無尿"] : []),
    ...(symptoms.has("rapidWorsening") ? ["急速な症状悪化"] : []),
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
  if (!assessment.ready && (d.totalCalcium.trim() || d.ionizedCalcium.trim())) add(
    action("red-flag-check", "症状・Red Flagを確認", "high", "assessment"),
    action("severity-pending", "Albまたはイオン化Caで真のCa異常と重症度を再評価", "high", "requiredTest"),
    action("symptoms-pending", "症状と重症度が未確認のため、緊急治療の要否は判定保留", "pending", "assessment"),
  );
  if (severeHyper) add(
    action("volume", "体液状態評価", urgency, "assessment"),
    action("saline", "病態に応じた補液を検討", urgency, "emergencyTreatment", "心不全・腎機能・尿量を確認し個別調整"),
    action("urine-output", "尿量監視", urgency, "monitoring"),
    action("ca-p-mg-cr", "Ca・P・Mg・Cr再確認", urgency, "requiredTest"),
    action("calcitonin", "カルシトニンを検討", urgency, "emergencyTreatment"),
    action("antiresorptive", "骨吸収抑制薬を検討", urgency, "emergencyTreatment", "腎機能・歯科所見・VitD・Ca/P/Mgを確認"),
  );
  const hyperVolumeSymptoms = symptoms.has("polyuria") || symptoms.has("thirst") || symptoms.has("dehydration");
  if (!severeHyper && ca !== undefined && ca >= 12 && hyperVolumeSymptoms) add(
    action("volume", "体液状態評価", "high", "assessment"),
    action("hydration-plan", "脱水・心腎機能に応じた補液または経口水分を検討", "high", "emergencyTreatment"),
    action("urine-output", "尿量監視", "medium", "monitoring"),
    action("ca-p-mg-cr", "Ca・P・Mg・Cr再確認", "medium", "requiredTest"),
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
  const lowMg = d.magnesiumPattern === "low" || Number(d.magnesium) > 0 && Number(d.magnesium) <= 1.2;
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
    ...(input.symptoms.length ? [] : ["症状・Red Flag"]),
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
  const initialCategories = new Set<ActionCategory>(["safety", "redFlag", "assessment", "emergencyTreatment", "requiredTest", "monitoring"]);
  const summaryCandidates = sorted.filter((item) => initialCategories.has(item.category));
  const summary = redFlag
    ? [...summaryCandidates.filter((item) => ["safety", "redFlag", "assessment"].includes(item.category)).slice(0, 4),
      ...summaryCandidates.filter((item) => item.category === "emergencyTreatment").slice(0, 1)]
    : summaryCandidates.slice(0, 5);
  const characterMessage = redFlag
    ? "ここは皮肉を言う場面ではありません。画面操作より患者評価を優先してください。"
    : lowMg ? "Caだけで戻らない。Mgを見ていないなら、まあ当然です。"
    : "確認は順番が大切です。診断名より、まず次の行動を整理しましょう。";
  const diagnosticCards = buildDiagnosticCards(input);
  return { urgency, redFlag, redFlagReasons, summary, actions: sorted, missing, pretreatment, monitoring, cautions, characterMessage, diagnoses: diagnosticCards, causePlans: buildCauseTreatmentPlans(diagnosticCards, input) };
}

export function formatDifferential(result: ActionCenterResult): string {
  return result.diagnoses.map((item) => [
    `【${item.name}｜優先度：${item.priority === "high" ? "高" : item.priority === "medium" ? "中" : item.priority === "low" ? "低" : "判定保留"}】`,
    `理由：${item.reason}`, `支持：${item.supports.join("、") || "入力情報不足"}`,
    `矛盾：${item.contradictions.join("、") || "現時点で明らかな矛盾所見なし"}`,
    `不足情報：${uniqueText(Object.values(item.missing).flat()).join("、") || "なし"}`,
    `次に確認：${item.nextChecks.join("、")}`,
  ].join("\n")).join("\n\n");
}

export function formatClinicalNote(result: ActionCenterResult): string {
  const first = result.diagnoses[0];
  if (!first) return "Ca、Albまたはイオン化Ca、症状、PTH等の入力後に鑑別を整理する。";
  return `${first.name}を${first.priority === "high" ? "優先して" : "鑑別として"}考える。${first.reason} 支持所見は${first.supports.slice(0, 4).join("、")}。${first.contradictions[0] ? `再評価点は${first.contradictions[0]}` : ""} 次に${first.nextChecks.slice(0, 4).join("、")}を確認・検討する。`;
}

export function formatInitialResponse(result: ActionCenterResult): string {
  const allowed = new Set(["safety", "redFlag", "assessment", "emergencyTreatment", "requiredTest", "monitoring"]);
  return ["【現在の重症度から考える初期対応】", ...result.actions.filter((item) => allowed.has(item.category)).map((item) => `□ [${actionUrgencyLabel(item.urgency)}] ${item.label}`)].join("\n");
}

export function formatCauseTreatment(result: ActionCenterResult): string {
  return result.causePlans.map((plan) => [
    `【${plan.diagnosisName}】`,
    `治療の位置づけ：${plan.treatmentPosition}`,
    `治療の軸：${plan.definitiveTreatment.join("／")}`,
    `根治治療：${plan.treatment.join("／")}`,
    `薬物候補：${plan.medications.map((item) => `${item.name}（${item.role}）`).join("／") || "routine提示なし"}`,
    `この症例で検討する理由：${plan.rationale.join("／")}`,
    `開始前確認：${plan.beforeTreatment.join("／")}`,
    `モニタリング：${plan.monitoring.join("／")}`,
    `治療目標：${plan.goals.join("／")}`,
    `変更・中止：${plan.changeOrStop.join("／")}`,
    `専門治療への移行：${plan.specialistTransition.join("／")}`,
    `追加検査：${plan.additionalTests.join("／")}`,
    `専門科：${plan.consultation.join("／")}`,
    `注意：${plan.caution}`,
    `出典区分：${plan.sources.join("／")}`,
  ].join("\n")).join("\n\n");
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
