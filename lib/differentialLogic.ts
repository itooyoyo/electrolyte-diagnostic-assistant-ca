import { diagnoses } from "../data/differentialDiagnoses.ts";
import { calculateCorrectedCalcium, classifyCalcium } from "./calcium.ts";
import type {
  DifferentialAssessment,
  DifferentialInput,
  DifferentialItem,
} from "./differentialTypes.ts";

const has = (input: DifferentialInput, id: string) => input.findings.includes(id);
const unique = <T,>(items: T[]) => [...new Set(items)];

export function calculateCccr(
  serumCalcium: number,
  serumCreatinine: number,
  urineCalcium: number,
  urineCreatinine: number,
) {
  if ([serumCalcium, serumCreatinine, urineCalcium, urineCreatinine].some((value) => !Number.isFinite(value) || value <= 0)) {
    return undefined;
  }
  return (urineCalcium * serumCreatinine) / (serumCalcium * urineCreatinine);
}

function number(value: string) {
  return value.trim() ? Number(value) : undefined;
}

function numericErrors(input: DifferentialInput) {
  const ranges: Partial<Record<keyof DifferentialInput, [number, number]>> = {
    totalCalcium: [2, 20], albumin: [0.5, 6], ionizedCalcium: [0.2, 3],
    phosphorus: [0.1, 20], magnesium: [0.1, 10], creatinine: [0.1, 30],
    egfr: [0, 200], alp: [1, 5000], totalProtein: [1, 15], glucose: [10, 1500], age: [18, 120],
  };
  return Object.entries(ranges).filter(([key, [min, max]]) => {
    const value = input[key as keyof DifferentialInput];
    if (typeof value !== "string" || !value.trim()) return false;
    const parsed = Number(value);
    return !Number.isFinite(parsed) || parsed < min || parsed > max;
  }).map(([key]) => key);
}

function pthDependentHyper(input: DifferentialInput, priority: DifferentialItem[], tests: string[], interpretations: string[]) {
  priority.push(diagnoses.primaryHyperparathyroidism);
  tests.push(...diagnoses.primaryHyperparathyroidism.tests, "家族歴", "過去のCa値", "リチウム使用歴");
  interpretations.push("高CaではPTHは本来抑制されるため、正常域でも抑制されていなければ不適切正常です。");
  if (input.urineCalciumPattern === "low" || has(input, "familyHypercalcemia")) priority.unshift(diagnoses.fhh);
  if (has(input, "lithium")) priority.push({
    name: "リチウム関連高Ca血症", group: "PTH依存性高Ca血症",
    rationale: "リチウム使用歴があり、PTH非抑制の高Caで鑑別へ挙がります。", tests: ["服用期間", "過去のCa・PTH", "腎機能"],
  });
  if (has(input, "ckd") || (number(input.egfr) ?? 200) < 30) priority.push({
    name: "三次性副甲状腺機能亢進症／腎機能関連", group: "PTH依存性高Ca血症",
    rationale: "高度腎機能低下や長期二次性副甲状腺機能亢進症の背景で検討します。", tests: ["腎機能推移", "P", "過去のPTH", "透析歴"],
  });
}

function pthIndependentHyper(input: DifferentialInput, priority: DifferentialItem[], mustNotMiss: DifferentialItem[], tests: string[], interpretations: string[]) {
  tests.push("PTHrP", "25(OH)D", "1,25(OH)2D", "CBC", "Cr／eGFR", "総蛋白・Alb・A／G比", "ALP", "LDH", "尿検査", "胸部画像");
  const malignancySignals = ["weightLoss", "poorAppetite", "bonePain", "anemia", "knownMalignancy", "pathologicFracture"].filter((id) => has(input, id)).length;
  if (input.pthrp === "high" || malignancySignals >= 2 || input.ldhPattern === "high" || input.alpPattern === "high") {
    priority.push(diagnoses.malignancy);
    mustNotMiss.push(diagnoses.malignancy);
    if (input.pthrp === "high") interpretations.push("PTHrP高値は液性悪性腫瘍関連高Ca血症を示唆しますが、原発癌は断定できません。");
  }
  const myelomaSignals = ["anemia", "bonePain", "pathologicFracture", "proteinuria", "weightLoss"].filter((id) => has(input, id)).length;
  if (myelomaSignals >= 2 || input.totalProteinPattern === "high" || input.agRatioPattern === "low") {
    priority.push(diagnoses.myeloma);
    mustNotMiss.push(diagnoses.myeloma);
  }
  if (input.vitaminD125 === "high") priority.push(diagnoses.calcitriol);
  if (input.vitaminD25 === "high") priority.push(diagnoses.vitaminDToxicity);
  if (has(input, "sle") && (has(input, "rash") || has(input, "cytopenia") || has(input, "proteinuria"))) {
    priority.push({
      name: "SLE関連背景の二次評価", group: "まれな関連／併存原因",
      rationale: "SLEそのものによる高Caはまれです。活動性、腎障害、薬剤、肉芽腫性炎症、リンパ腫などを評価します。",
      tests: ["尿定性・沈渣・尿蛋白／Cr", "CBC", "Cr／eGFR", "抗dsDNA", "C3・C4・CH50", "CRP・赤沈", "LDH"],
    });
  }
  if (!priority.length) priority.push(diagnoses.malignancy, diagnoses.myeloma, diagnoses.calcitriol, diagnoses.vitaminDToxicity);
}

function lowCalcium(input: DifferentialInput, priority: DifferentialItem[], mustNotMiss: DifferentialItem[], tests: string[], interpretations: string[]) {
  tests.push("PTH", "Mg", "P", "Cr／eGFR", "25(OH)D", "1,25(OH)2D", "ALP", "尿Ca・尿Cr", "ECG");
  if (input.magnesiumPattern === "low") priority.unshift(diagnoses.hypomagnesemia);
  if (input.pth === "low" || input.pth === "inappropriatelyNormal") {
    priority.push(diagnoses.hypoparathyroidism);
    interpretations.push("低Caでは本来PTHが上昇するため、正常域でも上昇していなければ不適切正常です。");
    if (input.magnesiumPattern === "low") interpretations.push("低MgによりPTH分泌および作用が障害され得るため、原発性副甲状腺機能低下症と断定しません。");
    if (has(input, "neckSurgery") || has(input, "parathyroidSurgery")) priority.unshift({
      ...diagnoses.hypoparathyroidism,
      name: "術後副甲状腺機能低下症",
      rationale: "頸部・甲状腺・副甲状腺手術後の低CaとPTH低値／不適切正常から疑います。",
    });
  } else if (input.pth === "high") {
    if (input.vitaminD25 === "low" || input.phosphorusPattern === "low" || input.alpPattern === "high") priority.push(diagnoses.vitaminDDeficiency);
    if (has(input, "ckd") || (number(input.egfr) ?? 200) < 45) priority.push(diagnoses.ckdMbd);
    if (input.phosphorusPattern === "high" && !has(input, "ckd") && (number(input.egfr) ?? 200) >= 45) priority.push(diagnoses.pseudohypoparathyroidism);
    if (!priority.length) priority.push(diagnoses.vitaminDDeficiency, diagnoses.ckdMbd, diagnoses.pseudohypoparathyroidism);
  }
  if (has(input, "parathyroidSurgery") && (input.alpPattern === "high" || has(input, "persistentHypocalcemia"))) priority.unshift(diagnoses.hungryBone);
  const acute = ["pancreatitis", "sepsis", "criticalIllness", "rhabdomyolysis", "tumorLysis", "massiveTransfusion", "respiratoryAlkalosis"].some((id) => has(input, id));
  if (acute) {
    priority.push(diagnoses.acuteIllness);
    mustNotMiss.push(diagnoses.acuteIllness);
  }
  if (has(input, "denosumab")) priority.unshift({
    ...diagnoses.drugHypocalcemia,
    name: "デノスマブ関連低Ca血症",
    rationale: "デノスマブ投与後の低Caで、CKD、VitD欠乏、低Mg・低Pがあると遷延・重症化に注意します。",
  });
  if (["bisphosphonate", "calcimimetic"].some((id) => has(input, id))) priority.push(diagnoses.drugHypocalcemia);
  if (!priority.length) priority.push(diagnoses.hypomagnesemia, diagnoses.hypoparathyroidism, diagnoses.vitaminDDeficiency);
}

export function assessDifferential(input: DifferentialInput): DifferentialAssessment {
  const invalid = numericErrors(input);
  if (!input.totalCalcium.trim() || !input.albumin.trim() || invalid.length) {
    return {
      ready: false, classification: invalid.length ? "入力値と単位を確認してください" : "総CaとAlbを入力してください",
      pathophysiology: "未評価", urgency: "routine", redFlags: [], priority: [], mustNotMiss: [],
      recommendedTests: [], interpretations: [], missingInformation: ["総Ca", "Alb"], ionizedCalciumRecommendations: [],
      cautions: invalid.length ? [`範囲外または不正な入力：${invalid.join("、")}`] : [], specialistConsultation: [],
    };
  }
  const correctedCalcium = calculateCorrectedCalcium(Number(input.totalCalcium), Number(input.albumin));
  const status = classifyCalcium(correctedCalcium);
  const priority: DifferentialItem[] = [];
  const mustNotMiss: DifferentialItem[] = [];
  const tests: string[] = [];
  const interpretations: string[] = [];
  const redFlags: string[] = [];
  const cautions: string[] = [];
  const missing: string[] = [];
  const ionized: string[] = [];
  const emergencyIds: Record<string, string> = {
    seizure: "痙攣", consciousness: "意識障害", arrhythmia: "不整脈", unstable: "循環不安定",
    qtLong: "著明なQT延長", laryngospasm: "喉頭痙攣",
  };
  Object.entries(emergencyIds).forEach(([id, label]) => has(input, id) && redFlags.push(label));
  if (correctedCalcium < 7) redFlags.push("補正Ca 7 mg/dL未満");
  if (correctedCalcium >= 14) redFlags.push("補正Ca 14 mg/dL以上");
  if (correctedCalcium >= 16) redFlags.push("高Caクリーゼ域");
  if (Number(input.albumin) < 3.5) ionized.push("Alb異常");
  if (input.totalProteinPattern === "high") ionized.push("総蛋白高値／骨髄腫疑い");
  if (["criticalIllness", "acidBaseDisorder", "respiratoryAlkalosis", "discordantClinicalPicture", "massiveTransfusion"].some((id) => has(input, id))) ionized.push("重症・酸塩基異常・臨床像との不一致");
  if (input.ionizedCalcium.trim()) interpretations.push("イオン化Caが入力されています。施設基準値・単位を確認し、総Ca／補正Caより優先して解釈してください。");
  if (number(input.creatinine) && number(input.egfr) && Number(input.creatinine) < 0.7 && Number(input.egfr) < 30) cautions.push("CrとeGFRの組合せが整合しない可能性があります。入力・単位・算出条件を確認してください。");

  let pathophysiology = status === "high" ? "高Ca血症" : status === "low" ? "低Ca血症" : "一般的な基準範囲内";
  if (status === "high") {
    if (input.pth === "high" || input.pth === "inappropriatelyNormal") {
      pathophysiology = "PTH依存性高Ca血症が疑われます";
      pthDependentHyper(input, priority, tests, interpretations);
    } else if (input.pth === "suppressed" || input.pth === "low") {
      pathophysiology = "PTH非依存性高Ca血症が疑われます";
      pthIndependentHyper(input, priority, mustNotMiss, tests, interpretations);
    } else {
      pathophysiology = "高Ca血症：PTH分岐が未評価です";
      missing.push("PTH（高Caに対して抑制されているか）");
      tests.push("intact PTH", "P", "Mg", "Cr／eGFR", "ECG");
    }
  } else if (status === "low") {
    pathophysiology = input.pth === "unmeasured" ? "低Ca血症：PTH分岐が未評価です" : "PTH反応に基づく低Ca血症";
    lowCalcium(input, priority, mustNotMiss, tests, interpretations);
    if (input.pth === "unmeasured") missing.push("PTH（低Caに対して上昇しているか）");
  } else {
    tests.push("症状がある場合はイオン化Ca", "Mg", "P", "施設基準値の確認");
    interpretations.push("補正Caが基準範囲内でも、酸塩基異常や臨床像との不一致ではイオン化Caを確認します。");
  }

  const cccrValues = [input.serumCalciumForCccr, input.serumCreatinineForCccr, input.urineCalcium, input.urineCreatinine].map(number);
  const cccr = cccrValues.every((value) => value != null)
    ? calculateCccr(cccrValues[0]!, cccrValues[1]!, cccrValues[2]!, cccrValues[3]!)
    : undefined;
  if (cccr != null) interpretations.push(`CCCR計算値：${cccr.toFixed(4)}。固定値だけで断定せず、施設基準とVitD・腎機能・摂取量・薬剤・採尿条件を合わせて解釈してください。`);
  if (status !== "normal" && input.pth === "unmeasured") missing.push("PTH");
  ["phosphorus", "magnesium", "creatinine", "egfr"].forEach((key) => !input[key as keyof DifferentialInput] && missing.push(key));
  const urgency = redFlags.length ? "emergency" : status === "normal" ? "routine" : "early";
  return {
    ready: true, status, correctedCalcium, classification: status === "high" ? "補正Caは高値域です" : status === "low" ? "補正Caは低値域です" : "一般的な基準範囲内です",
    pathophysiology, urgency, redFlags: unique(redFlags), priority: unique(priority), mustNotMiss: unique(mustNotMiss),
    recommendedTests: unique([...tests, ...priority.flatMap((item) => item.tests)]),
    interpretations: unique(interpretations), missingInformation: unique(missing),
    ionizedCalciumRecommendations: unique(ionized), cautions: unique(cautions),
    specialistConsultation: status === "high"
      ? ["高度・急速進行・症候性では救急／内分泌・腎臓内科へ相談", ...(mustNotMiss.some((item) => item.name.includes("腫瘍") || item.name.includes("骨髄腫")) ? ["悪性腫瘍疑いでは血液内科／腫瘍診療科へ相談"] : [])]
      : status === "low" ? ["症候性・高度低Ca、心電図異常では救急／内分泌・腎臓内科へ相談"] : [],
    cccr,
  };
}
