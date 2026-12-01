import assert from "node:assert/strict";
import test from "node:test";
import { treatmentConflicts, medications } from "../data/treatment/treatmentData.ts";
import { assessCalcium } from "../lib/assessment.ts";
import { calculateCorrectedCalcium } from "../lib/calcium.ts";
import { selectCharacterMessage } from "../lib/characterMessageLogic.ts";
import { assessDifferential } from "../lib/differentialLogic.ts";
import { assessTreatment } from "../lib/treatment/treatmentLogic.ts";
import type { FormState } from "../lib/types.ts";
import { diagnostic, treatment } from "./fixtures/calciumCases.ts";

const names = (value: ReturnType<typeof assessDifferential>) => value.priority.map((item) => item.name).join("／");
const tests = (value: ReturnType<typeof assessDifferential>) => value.recommendedTests.join("／");

test("症例1 PHPT：PTH依存性、局在検査の位置づけ、軽症治療", () => {
  const input = diagnostic({ totalCalcium: "11.8", pth: "high", phosphorus: "2.2", phosphorusPattern: "low", vitaminD25: "normal" });
  const result = assessDifferential(input);
  assert.match(result.pathophysiology, /PTH依存性/);
  assert.match(names(result), /原発性副甲状腺機能亢進症/);
  assert.match(tests(result), /尿Ca.*尿Cr.*24時間尿Ca.*CCCR/);
  assert.match(result.priority[0].caution ?? "", /手術前の局在診断/);
  const care = assessTreatment(treatment("hyper", "11.8", { contexts: ["pthDependent"] }));
  assert.equal(care.severity, "mild");
  assert.deepEqual(care.medicationIds, []);
  assert.match(care.recommendations.join(""), /手術適応評価/);
});

test("症例2 FHH：CCCR単独で確定せずクリーゼ治療・手術を出さない", () => {
  const input = diagnostic({ totalCalcium: "11.3", pth: "inappropriatelyNormal", urineCalciumPattern: "low", findings: ["familyHypercalcemia"], serumCalciumForCccr: "11.3", serumCreatinineForCccr: "1", urineCalcium: "2", urineCreatinine: "100" });
  const result = assessDifferential(input);
  assert.match(names(result), /FHH.*原発性副甲状腺/);
  assert.match(result.priority[0].caution ?? "", /VitD欠乏.*腎機能低下.*低Ca摂取.*サイアザイド.*採尿不十分/);
  assert.match(result.interpretations.join(""), /固定値だけで断定せず/);
  assert.deepEqual(assessTreatment(treatment("hyper", "11.3")).medicationIds, []);
});

test("症例3 PTHrP悪性腫瘍：診断・原発巣検査・重症高Ca治療", () => {
  const input = diagnostic({ totalCalcium: "15.2", pth: "suppressed", pthrp: "high", findings: ["dehydration", "poorAppetite", "weightLoss"] });
  const result = assessDifferential(input);
  assert.match(result.pathophysiology, /PTH非依存性/);
  assert.match(names(result), /悪性腫瘍/);
  assert.match(result.interpretations.join(""), /液性悪性腫瘍関連/);
  assert.match(tests(result), /CBC.*Cr／eGFR.*ALP.*LDH.*胸部/);
  assert.ok(result.redFlags.length > 0);
  const care = assessTreatment(treatment("hyper", "15.2", { contexts: ["dehydration", "malignancy"] }));
  assert.ok(["saline", "calcitonin", "zoledronic"].every((id) => care.medicationIds.includes(id)));
  assert.match(care.monitoring.join(""), /P・Mg・腎機能/);
});

test("症例4 VitD過剰：原因薬中止と原因依存ステロイド", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "13.4", pth: "suppressed", pthrp: "normal", vitaminD25: "high", findings: ["vitaminD"] }));
  assert.match(names(result), /ビタミンD中毒/);
  assert.match(result.priority.find((item) => item.name.includes("ビタミンD"))?.rationale ?? "", /サプリメント/);
  const care = assessTreatment(treatment("hyper", "13.4", { contexts: ["vitaminDExcess"] }));
  assert.ok(care.medicationIds.includes("glucocorticoid"));
  assert.ok(!care.medicationIds.includes("calcitonin"));
  assert.match(care.recommendations.join(""), /中止/);
});

test("症例5 1,25(OH)2D高値：リンパ腫・感染性肉芽腫とステロイド注意", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "14", pth: "suppressed", pthrp: "normal", vitaminD25: "normal", vitaminD125: "high", ldhPattern: "high" }));
  const item = result.priority.find((value) => value.name.includes("リンパ腫"));
  assert.match(item?.rationale ?? "", /サルコイドーシス.*結核・真菌症/);
  assert.match(item?.caution ?? "", /感染症除外前/);
  assert.match(tests(result), /sIL-2R.*胸部X線.*胸部CT.*ACE.*IGRA.*生検/);
});

test("症例6 骨髄腫：CRABと軽鎖型検査・セリフ", () => {
  const input = diagnostic({ totalCalcium: "13.8", pth: "suppressed", creatinine: "2", egfr: "35", totalProtein: "9.8", totalProteinPattern: "high", agRatioPattern: "low", findings: ["anemia", "bonePain", "proteinuria"] });
  const result = assessDifferential(input);
  assert.match(names(result), /多発性骨髄腫/);
  for (const expected of ["SPEP", "血清免疫固定", "血清遊離軽鎖", "定量免疫グロブリン", "尿免疫固定", "LDH"]) assert.match(tests(result), new RegExp(expected));
  assert.match(selectCharacterMessage(input, result), /軽鎖型/);
  assert.match(result.specialistConsultation.join(""), /血液内科/);
});

test("症例7 CKD-MBD：PHPT単独にせず三次性と専用治療評価", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "11.5", phosphorus: "6", phosphorusPattern: "high", pth: "high", egfr: "18", findings: ["ckd"] }));
  assert.match(names(result), /三次性副甲状腺機能亢進症/);
  const care = assessTreatment(treatment("hyper", "11.5", { contexts: ["ckdMbd"] }));
  assert.match(care.recommendations.join(""), /CKD-MBD専用.*経時変化.*透析歴/);
  assert.deepEqual(care.medicationIds, []);
});

test("症例8 副甲状腺機能低下症：経口Ca・活性型VitD・尿Ca", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "7.3", phosphorus: "5.8", phosphorusPattern: "high", pth: "low", magnesiumPattern: "normal" }));
  assert.match(names(result), /副甲状腺機能低下症/);
  const care = assessTreatment(treatment("hypo", "7.3", { contexts: ["hypoparathyroidism"] }));
  assert.ok(care.medicationIds.includes("oral-calcium") && care.medicationIds.includes("active-vitamin-d"));
  assert.match(care.monitoring.join(""), /尿Ca/);
  assert.match(care.recommendations.join(""), /血清Ca正常化だけを目標にせず/);
});

test("症例9 偽性副甲状腺機能低下症：CKDを除外して優先", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "7.6", phosphorus: "5.5", phosphorusPattern: "high", pth: "high", egfr: "85" }));
  assert.match(names(result), /偽性副甲状腺機能低下症/);
  assert.doesNotMatch(names(result), /CKD-MBD/);
  const care = assessTreatment(treatment("hypo", "7.6"));
  assert.ok(care.medicationIds.includes("oral-calcium") && care.medicationIds.includes("active-vitamin-d"));
});

test("症例10 低Mg：最上位鑑別・Mg補正・原因検索", () => {
  const input = diagnostic({ totalCalcium: "7.1", magnesium: "0.8", magnesiumPattern: "low", pth: "inappropriatelyNormal" });
  const result = assessDifferential(input);
  assert.match(result.priority[0].name, /低Mg/);
  assert.match(result.priority[0].rationale, /PTH分泌低下・PTH抵抗性/);
  assert.match(tests(result), /下痢.*PPI.*腎性Mg喪失/);
  const care = assessTreatment(treatment("hypo", "7.1", { contexts: ["lowMagnesium"] }));
  assert.match(care.recommendations[0], /低Mg補正を優先/);
  assert.match(care.message, /患者評価を優先/);
  assert.ok(care.redFlags.length);
});

test("症例11 Hungry bone：術後経過・静注Ca・Ca/P/Mg監視", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "6.8", phosphorus: "2", phosphorusPattern: "low", magnesiumPattern: "low", alp: "900", alpPattern: "high", pth: "low", findings: ["parathyroidSurgery", "persistentHypocalcemia"] }));
  assert.match(names(result), /Hungry bone.*術後副甲状腺/);
  for (const expected of ["術後日数・経過", "P", "Mg", "ALP"]) assert.match(tests(result), new RegExp(expected));
  const care = assessTreatment(treatment("hypo", "6.8", { contexts: ["postNeckSurgery", "lowMagnesium"] }));
  assert.ok(care.medicationIds.includes("iv-calcium"));
  assert.match(care.recommendations.join(""), /Hungry bone/);
});

test("症例12 デノスマブ低Ca：CKD・VitD・Mgと遷延リスク", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "6.9", pth: "high", egfr: "20", vitaminD25: "low", phosphorusPattern: "low", magnesiumPattern: "low", findings: ["denosumab", "ckd"] }));
  assert.match(result.priority[0].name, /デノスマブ関連|低Mg/);
  assert.match(names(result), /デノスマブ関連低Ca/);
  const care = assessTreatment(treatment("hypo", "6.9", { contexts: ["denosumab", "renalFailure", "lowMagnesium"] }));
  assert.ok(care.medicationIds.includes("iv-calcium"));
  assert.match(care.recommendations.join(""), /遷延性低Ca/);
});

test("症例13 高Caクリーゼ：最上位Red Flag・透析相談・皮肉停止", () => {
  const input = diagnostic({ totalCalcium: "16.8", pth: "suppressed", creatinine: "3.5", egfr: "12", findings: ["consciousness", "dehydration"] });
  const result = assessDifferential(input);
  assert.ok(result.redFlags.includes("高Caクリーゼ域"));
  assert.doesNotMatch(selectCharacterMessage(input, result), /趣味|タイプ|せっかち/);
  const care = assessTreatment(treatment("hyper", "16.8", { symptoms: ["consciousness", "oliguria"], contexts: ["dehydration", "renalFailure", "malignancy"] }));
  assert.equal(care.severityLabel, "高Caクリーゼ／緊急対応");
  assert.ok(care.medicationIds.includes("saline") && care.medicationIds.includes("calcitonin"));
  assert.ok(!care.medicationIds.includes("furosemide"));
  assert.match(care.consultation.join(""), /透析/);
  assert.doesNotMatch(care.message, /趣味/);
});

test("症例14 低Alb：共通式で補正Ca 13.0、イオン化Ca再評価", () => {
  assert.equal(calculateCorrectedCalcium(11.4, 2), 13);
  const result = assessDifferential(diagnostic({ totalCalcium: "11.4", albumin: "2", findings: ["discordantClinicalPicture"] }));
  assert.equal(result.correctedCalcium, 13);
  assert.ok(result.ionizedCalciumRecommendations.length > 0);
});

test("症例15 高Alb：補正Caは総Caより低くなり真の低Caを評価", () => {
  assert.ok(Math.abs(calculateCorrectedCalcium(8.2, 5.2) - 7.24) < 1e-9);
  const result = assessDifferential(diagnostic({ totalCalcium: "8.2", albumin: "5.2", findings: ["discordantClinicalPicture"] }));
  assert.equal(result.status, "low");
  assert.ok(result.ionizedCalciumRecommendations.length > 0);
});

test("症例16 低Mg＋不適切正常PTH：原発性副甲状腺低下と断定しない", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "7.4", magnesium: "0.6", magnesiumPattern: "low", pth: "inappropriatelyNormal" }));
  assert.match(result.interpretations.join(""), /低Caでは本来PTHが上昇/);
  assert.match(result.interpretations.join(""), /原発性副甲状腺機能低下症と断定しません/);
});

test("症例17 症候性低Ca：緊急表示・静注Ca・複数投与法警告", () => {
  const care = assessTreatment(treatment("hypo", "6.5", { symptoms: ["tetany", "qtLong"] }));
  assert.equal(care.severityLabel, "症候性高度低Ca／緊急対応");
  assert.ok(care.medicationIds.includes("iv-calcium"));
  assert.doesNotMatch(care.message, /当然|大事/);
  const iv = medications.find((item) => item.id === "iv-calcium");
  assert.equal(iv?.referenceDose, undefined);
  assert.match(iv?.conflict ?? "", /施設プロトコル/);
});

test("症例18 PPI＋炭酸Ca：吸収低下・再評価・専用セリフ", () => {
  const input = diagnostic({ totalCalcium: "8.1", pth: "high", findings: ["ppi", "calcium"] });
  const result = assessDifferential(input);
  assert.match(selectCharacterMessage(input, result), /PPI併用中の炭酸Ca/);
  const care = assessTreatment(treatment("hypo", "8.1", { contexts: ["ppi"] }));
  assert.match(care.recommendations.join(""), /吸収低下.*製剤変更/);
});

test("症例19 高Ca尿症：腎保護と低Ca側のみサイアザイド", () => {
  const low = assessTreatment(treatment("hypo", "8.6", { contexts: ["hypoparathyroidism", "hypercalciuria"] }));
  assert.ok(low.medicationIds.includes("thiazide"));
  assert.match(low.recommendations.join(""), /腎保護.*高Ca尿/);
  const high = assessTreatment(treatment("hyper", "11.2", { contexts: ["hypercalciuria"] }));
  assert.ok(!high.medicationIds.includes("thiazide"));
});

test("症例20 資料相違：4群を保持し単一処方へ統合しない", () => {
  assert.equal(treatmentConflicts.length, 4);
  assert.doesNotMatch(treatmentConflicts.map((item) => item.detail).join(""), /\d+\s*(?:mg|mL|μg)/);
  for (const id of ["pamidronate", "glucocorticoid", "iv-calcium", "active-vitamin-d"]) {
    assert.match(medications.find((item) => item.id === id)?.conflict ?? "", /相違|複数|用量差/);
  }
});

test("補正Ca共通関数と入力検証：正常・低・高Alb、小数、未入力・不正値", () => {
  assert.equal(calculateCorrectedCalcium(9, 4), 9);
  assert.equal(calculateCorrectedCalcium(8, 2), 9.6);
  assert.equal(calculateCorrectedCalcium(8.2, 5.2), 7.239999999999999);
  assert.equal(calculateCorrectedCalcium(8.75, 3.25), 9.35);
  const form = (totalCalcium: string, albumin: string): FormState => ({ totalCalcium, albumin, ionizedCalcium: "", egfr: "", creatinine: "", findings: [], backgrounds: [] });
  for (const [ca, alb] of [["", "4"], ["9", ""], ["-1", "4"], ["99", "4"], ["abc", "4"]] as const) assert.equal(assessCalcium(form(ca, alb)).ready, false);
});

test("イオン化Ca入力時は総Ca／補正Caより優先解釈を表示", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "9", albumin: "4", ionizedCalcium: "0.8" }));
  assert.match(result.interpretations.join(""), /総Ca／補正Caより優先/);
});

test("Red Flag群ではキャラクターの皮肉を停止", () => {
  for (const finding of ["consciousness", "seizure", "arrhythmia", "laryngospasm", "unstable"]) {
    const input = diagnostic({ findings: [finding] });
    const result = assessDifferential(input);
    assert.match(selectCharacterMessage(input, result), /緊急対応/);
  }
});
