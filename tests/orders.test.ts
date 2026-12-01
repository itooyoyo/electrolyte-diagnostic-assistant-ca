import test from "node:test";
import assert from "node:assert/strict";
import { assessDifferential } from "../lib/differentialLogic.ts";
import { buildOrderGuidance } from "../lib/orders/orderLogic.ts";
import { diagnostic } from "./fixtures/calciumCases.ts";

function guidance(overrides: Parameters<typeof diagnostic>[0]) {
  const input = diagnostic(overrides);
  return buildOrderGuidance(input, assessDifferential(input));
}

function ids(result: ReturnType<typeof guidance>) {
  return new Set(result.orders.map((order) => order.id));
}

test("PHPTでは尿Ca評価と術前局在検査の注意を提示する", () => {
  const result = guidance({ pth: "high", phosphorusPattern: "low", vitaminD25: "normal" });
  const orderIds = ids(result);
  ["urine-ca", "urine-cr", "urine-ca-24h", "cccr", "bone-density", "renal-imaging", "localization"].forEach((id) => assert.ok(orderIds.has(id)));
  assert.match(result.orders.find((order) => order.id === "localization")?.caution ?? "", /診断|術前/);
});

test("FHH疑いではCCCRだけでなく家族歴・過去Ca・交絡因子を確認する", () => {
  const result = guidance({ pth: "inappropriatelyNormal", urineCalciumPattern: "low", findings: ["familyHypercalcemia"] });
  const orderIds = ids(result);
  ["cccr", "family-history", "history-ca", "vitamin-d-25", "renal", "medication-history"].forEach((id) => assert.ok(orderIds.has(id)));
  const cccr = result.orders.find((order) => order.id === "cccr");
  assert.match(`${cccr?.explanation} ${cccr?.caution ?? ""}`, /単独|確定/);
});

test("PTHrP高値では悪性腫瘍検索を優先する", () => {
  const result = guidance({ pth: "suppressed", pthrp: "high", findings: ["weightLoss"] });
  const orderIds = ids(result);
  ["cbc", "ldh", "protein", "urinalysis", "chest-imaging"].forEach((id) => assert.ok(orderIds.has(id)));
});

test("骨髄腫パターンでは軽鎖型を含む一式を提示する", () => {
  const result = guidance({ pth: "suppressed", totalProteinPattern: "high", agRatioPattern: "low", findings: ["anemia", "bonePain", "proteinuria"] });
  const orderIds = ids(result);
  ["spep", "immunofix", "free-light-chain", "immunoglobulin", "urine-electrophoresis", "whole-body-imaging"].forEach((id) => assert.ok(orderIds.has(id)));
});

test("1,25(OH)2D高値ではリンパ腫・肉芽腫性疾患を検索し感染除外を注意する", () => {
  const result = guidance({ pth: "suppressed", vitaminD125: "high", ldhPattern: "high" });
  const orderIds = ids(result);
  ["sil2r", "ace", "igra", "node-spleen", "chest-imaging"].forEach((id) => assert.ok(orderIds.has(id)));
  assert.match(result.pearls.join(" "), /感染|ステロイド/);
});

test("低Caかつ低MgではMgを最優先にし再検を表示する", () => {
  const result = guidance({ totalCalcium: "7.1", magnesium: "0.8", magnesiumPattern: "low", pth: "inappropriatelyNormal" });
  const magnesium = result.orders.find((order) => order.id === "magnesium");
  assert.equal(magnesium?.priority, "urgent");
  assert.equal(magnesium?.measured, true);
  assert.equal(magnesium?.repeatRecommended, true);
  assert.match(result.pearls.join(" "), /Mg/);
});

test("CKD-MBDでは単回値でなく経時推移を確認する", () => {
  const result = guidance({ totalCalcium: "7.5", pth: "high", phosphorusPattern: "high", egfr: "20", findings: ["ckd"] });
  assert.ok(ids(result).has("ckd-trend"));
  assert.match(result.pearls.join(" "), /経時/);
});

test("Hungry boneではCa・P・Mg・ALP・PTHをまとめて追跡する", () => {
  const result = guidance({ totalCalcium: "6.8", pth: "low", phosphorusPattern: "low", magnesiumPattern: "low", alpPattern: "high", findings: ["parathyroidSurgery", "persistentHypocalcemia"] });
  const orderIds = ids(result);
  ["ionized-ca", "phosphorus", "magnesium", "alp", "pth", "ecg"].forEach((id) => assert.ok(orderIds.has(id)));
});

test("入力済み検査には測定済みフラグを付ける", () => {
  const result = guidance({ pth: "suppressed", vitaminD25: "normal", vitaminD125: "high", magnesium: "2.0" });
  assert.equal(result.orders.find((order) => order.id === "vitamin-d-25")?.measured, true);
  assert.equal(result.orders.find((order) => order.id === "vitamin-d-125")?.measured, true);
  assert.equal(result.orders.find((order) => order.id === "magnesium")?.measured, true);
});

test("検査名を個別に表示できる", () => {
  const result = guidance({ pth: "high" });
  assert.ok(result.orders.length > 0);
  assert.ok(result.orders.every(item => item.label && !item.label.includes("\n")));
});

test("検査結果は3種類の優先度を維持する", () => {
  const result = guidance({ pth: "high", phosphorusPattern: "low" });
  assert.deepEqual(new Set(result.orders.map(item => item.priority)), new Set(["urgent", "next", "conditional"]));
});

test("Red Flagでは緊急評価項目をA群に上げ、通常オーダーより先に扱う", () => {
  const result = guidance({ totalCalcium: "16.8", pth: "suppressed", egfr: "12", findings: ["consciousness", "dehydration"] });
  assert.equal(result.redFlag, true);
  ["ionized-ca", "ecg", "renal", "phosphorus", "magnesium"].forEach((id) => {
    assert.equal(result.orders.find((order) => order.id === id)?.priority, "urgent");
  });
});

test("症例データを含む保存用オブジェクトを生成しない", () => {
  const result = guidance({ totalCalcium: "13.7", albumin: "2.1", pth: "suppressed" });
  const clientPreference = { checked: result.orders.slice(0, 2).map((order) => order.id), unmeasuredOnly: true };
  const serialized = JSON.stringify(clientPreference);
  assert.doesNotMatch(serialized, /13\.7|2\.1|suppressed/);
});
