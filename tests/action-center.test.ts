import test from "node:test";
import assert from "node:assert/strict";
import { buildActionCenter, createEmptyActionCenterInput, formatActions, treatmentSafetyFor } from "../lib/action-center/actionCenterLogic.ts";
import { actionCenterCases as cases } from "./fixtures/actionCenterCases.ts";

const ids = (key: keyof typeof cases) => buildActionCenter(cases[key]).actions.map((item) => item.id);

test("PHPTで緊急高Ca治療を表示せずFHH鑑別を残す", () => {
  const result = buildActionCenter(cases.phpt);
  assert.equal(result.redFlag, false);
  assert.ok(ids("phpt").includes("cccr"));
  assert.ok(!ids("phpt").includes("calcitonin"));
  assert.ok(!ids("phpt").includes("iv-calcium"));
});

test("FHHで手術を自動推奨せずCCCR単独確定を警告する", () => {
  const result = buildActionCenter(cases.fhh);
  assert.ok(result.cautions.some((item) => item.includes("CCCR低値のみ")));
  assert.ok(!result.actions.some((item) => item.label.includes("手術")));
  assert.ok(ids("fhh").includes("fhh-conditions"));
});

test("PTHrP高Caで原因検索と治療を並行表示する", () => {
  const result = buildActionCenter(cases.pthrp);
  assert.ok(ids("pthrp").includes("saline"));
  assert.ok(ids("pthrp").includes("malignancy-search"));
  assert.ok(result.pretreatment.some((item) => item.includes("腎機能")));
});

test("骨髄腫ではSPEP単独にせず軽鎖・免疫固定を表示する", () => {
  assert.ok(ids("myeloma").includes("spep"));
  assert.ok(ids("myeloma").includes("free-light-chain"));
  assert.ok(ids("myeloma").includes("immunofixation"));
  assert.match(buildActionCenter(cases.myeloma).cautions.join(" "), /SPEP単独/);
});

test("1,25(OH)2D高値では感染症評価とステロイド注意を表示する", () => {
  const result = buildActionCenter(cases.calcitriol);
  assert.ok(ids("calcitriol").includes("infection"));
  assert.match(result.cautions.join(" "), /感染症除外前/);
  assert.match(result.cautions.join(" "), /ACE・sIL-2R単独/);
});

test("CKD-MBDで一般PHPT扱いを避け腎臓相談を表示する", () => {
  const result = buildActionCenter(cases.ckdMbd);
  assert.ok(ids("ckdMbd").includes("ckd-trend"));
  assert.ok(ids("ckdMbd").includes("nephrology"));
  assert.ok(!ids("ckdMbd").includes("renal-bone"));
  assert.match(result.cautions.join(" "), /一般的PHPT/);
});

test("低Mg低CaではMg補正を高優先度にする", () => {
  const result = buildActionCenter(cases.lowMg);
  assert.equal(result.actions.find((item) => item.id === "magnesium")?.urgency, "high");
  assert.match(result.characterMessage, /Mg/);
  assert.match(result.cautions.join(" "), /原発性副甲状腺機能低下症と断定せず/);
});

test("Hungry boneで術後情報・ALP・反復測定を反映する", () => {
  const result = buildActionCenter(cases.hungryBone);
  assert.ok(ids("hungryBone").includes("postop-course"));
  assert.ok(ids("hungryBone").includes("repeat-ca"));
  assert.ok(result.monitoring.some((item) => item.includes("術後")));
});

test("高CaクリーゼではPTH未測定でも緊急Actionを最優先表示する", () => {
  const result = buildActionCenter(cases.hyperCrisis);
  assert.equal(result.urgency, "emergency");
  assert.equal(result.actions[0].id, "patient-first");
  assert.ok(ids("hyperCrisis").includes("pth-parallel"));
  assert.ok(ids("hyperCrisis").includes("calcitonin"));
  assert.ok(!result.actions.some((item) => item.label.includes("ループ利尿")));
  assert.match(result.characterMessage, /皮肉を言う場面ではありません/);
});

test("症候性低CaではECGと静注Ca候補を最優先表示する", () => {
  const result = buildActionCenter(cases.symptomaticHypo);
  assert.equal(result.urgency, "emergency");
  assert.ok(ids("symptomaticHypo").includes("ecg-monitor"));
  assert.ok(ids("symptomaticHypo").includes("iv-calcium"));
  assert.match(result.pretreatment.join(" "), /施設プロトコル/);
  assert.match(result.monitoring.join(" "), /血管外漏出/);
});

test("Red Flag時は皮肉を停止しAction Summaryを6件以内にする", () => {
  const result = buildActionCenter(cases.hyperCrisis);
  assert.ok(result.summary.length >= 3 && result.summary.length <= 6);
  assert.doesNotMatch(result.characterMessage, /趣味|当然です/);
});

test("測定済み項目を不足情報へ重複表示しない", () => {
  const result = buildActionCenter(cases.pthrp);
  assert.ok(!result.missing.includes("PTH"));
  assert.ok(!result.missing.includes("Cr／eGFR"));
});

test("コピーはSummary・全件・未完了を分離し開始前後も含める", () => {
  const result = buildActionCenter(cases.symptomaticHypo);
  const summary = formatActions(result, "summary");
  const all = formatActions(result, "all");
  const incomplete = formatActions(result, "incomplete", ["patient-first"]);
  assert.ok(summary.split("\n").length < all.split("\n").length);
  assert.match(all, /開始前確認/);
  assert.match(all, /開始後モニタリング/);
  assert.doesNotMatch(incomplete, /アプリ入力より患者評価を優先/);
});

test("新しい症例の初期値はチェック状態と患者情報を保持しない", () => {
  const empty = createEmptyActionCenterInput();
  assert.deepEqual(empty.completed, []);
  assert.equal(empty.differential.totalCalcium, "");
  assert.deepEqual(empty.symptoms, []);
});

test("Treatment Guideの薬剤注意事項を共通参照する", () => {
  assert.ok(treatmentSafetyFor("iv-calcium").some((item) => item.includes("単一の標準自動処方")));
  assert.ok(treatmentSafetyFor("antiresorptive").some((item) => item.includes("腎機能")));
});
