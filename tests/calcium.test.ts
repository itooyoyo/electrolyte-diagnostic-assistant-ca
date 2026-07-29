import assert from "node:assert/strict";
import test from "node:test";
import { assessCalcium } from "../lib/assessment.ts";
import { calculateCorrectedCalcium } from "../lib/calcium.ts";
import { assessDifferential, calculateCccr } from "../lib/differentialLogic.ts";
import type { DifferentialInput } from "../lib/differentialTypes.ts";
import type { FormState } from "../lib/types.ts";

function form(overrides: Partial<FormState> = {}): FormState {
  return {
    totalCalcium: "",
    albumin: "",
    ionizedCalcium: "",
    egfr: "",
    creatinine: "",
    findings: [],
    backgrounds: [],
    ...overrides,
  };
}

test("Alb低値では補正Caを算出する", () => {
  assert.equal(calculateCorrectedCalcium(8, 2), 9.6);
});

test("Alb 4.0では実測Caと一致する", () => {
  assert.equal(calculateCorrectedCalcium(7, 4), 7);
});

test("Ca 14.5は高値域かつ緊急評価", () => {
  const result = assessCalcium(form({ totalCalcium: "14.5", albumin: "4" }));
  assert.equal(result.status, "high");
  assert.equal(result.urgency, "emergency");
});

test("Ca 8.0は低値域", () => {
  assert.equal(assessCalcium(form({ totalCalcium: "8", albumin: "4" })).status, "low");
});

test("必須入力が空欄なら判定しない", () => {
  assert.equal(assessCalcium(form()).ready, false);
});

test("非現実的な値なら判定しない", () => {
  const result = assessCalcium(form({ totalCalcium: "21", albumin: "4" }));
  assert.equal(result.ready, false);
  assert.match(result.errors.totalCalcium ?? "", /入力値と単位/);
});

test("補正Caが正常でも痙攣があれば緊急評価", () => {
  const result = assessCalcium(form({ totalCalcium: "8", albumin: "2", findings: ["seizure"] }));
  assert.equal(result.status, "normal");
  assert.equal(result.urgency, "emergency");
});

function differential(overrides: Partial<DifferentialInput> = {}): DifferentialInput {
  return {
    totalCalcium: "12", albumin: "4", ionizedCalcium: "", phosphorus: "", magnesium: "",
    creatinine: "1", egfr: "80", alp: "", totalProtein: "", glucose: "", age: "60",
    pth: "unmeasured", pthrp: "unmeasured", vitaminD25: "unmeasured", vitaminD125: "unmeasured",
    phosphorusPattern: "unmeasured", magnesiumPattern: "unmeasured", alpPattern: "unmeasured",
    ldhPattern: "unmeasured", totalProteinPattern: "unmeasured", agRatioPattern: "unmeasured",
    urineCalciumPattern: "unmeasured", serumCalciumForCccr: "", serumCreatinineForCccr: "",
    urineCalcium: "", urineCreatinine: "", findings: [], ...overrides,
  };
}

function names(input: DifferentialInput) {
  return assessDifferential(input).priority.map((item) => item.name).join("／");
}

test("CCCRを純粋関数で計算する", () => {
  assert.equal(calculateCccr(12, 1, 4, 100), 4 / 1200);
  assert.equal(calculateCccr(12, 1, 0, 100), undefined);
});

test("原発性副甲状腺機能亢進症を優先鑑別に挙げる", () => {
  assert.match(names(differential({ pth: "inappropriatelyNormal", urineCalciumPattern: "high" })), /原発性副甲状腺/);
});

test("尿Ca低値ではFHHを優先する", () => {
  assert.match(names(differential({ pth: "inappropriatelyNormal", urineCalciumPattern: "low" })), /FHH/);
});

test("PTHrP高値では悪性腫瘍関連を示唆する", () => {
  const result = assessDifferential(differential({ pth: "suppressed", pthrp: "high" }));
  assert.match(names(differential({ pth: "suppressed", pthrp: "high" })), /悪性腫瘍/);
  assert.match(result.interpretations.join(""), /液性悪性腫瘍関連/);
});

test("骨髄腫所見では除外警告を出す", () => {
  const result = assessDifferential(differential({
    pth: "suppressed", totalProteinPattern: "high", agRatioPattern: "low",
    findings: ["anemia", "bonePain", "proteinuria"],
  }));
  assert.match(result.mustNotMiss.map((item) => item.name).join(""), /多発性骨髄腫/);
});

test("1,25(OH)2D高値ではリンパ腫・肉芽腫性疾患を挙げる", () => {
  assert.match(names(differential({ pth: "suppressed", vitaminD125: "high" })), /リンパ腫／肉芽腫/);
});

test("25(OH)D高値ではビタミンD中毒を挙げる", () => {
  assert.match(names(differential({ pth: "suppressed", vitaminD25: "high", findings: ["vitaminD"] })), /ビタミンD中毒/);
});

test("サイアザイド・リチウム歴を反映する", () => {
  assert.match(names(differential({ pth: "high", findings: ["lithium", "thiazide"] })), /リチウム/);
});

test("SLEは二次的鑑別として提示する", () => {
  assert.match(names(differential({ pth: "suppressed", findings: ["sle", "rash", "cytopenia"] })), /SLE関連背景/);
});

test("術後副甲状腺機能低下症を疑う", () => {
  assert.match(names(differential({ totalCalcium: "7.5", pth: "low", phosphorusPattern: "high", findings: ["neckSurgery"] })), /術後副甲状腺/);
});

test("ビタミンD欠乏パターンを認識する", () => {
  assert.match(names(differential({ totalCalcium: "7.5", pth: "high", vitaminD25: "low", phosphorusPattern: "low", alpPattern: "high" })), /ビタミンD欠乏/);
});

test("CKD-MBDを鑑別に挙げる", () => {
  assert.match(names(differential({ totalCalcium: "7.5", pth: "high", egfr: "20", findings: ["ckd"] })), /CKD-MBD/);
});

test("偽性副甲状腺機能低下症の組合せを認識する", () => {
  assert.match(names(differential({ totalCalcium: "7.5", pth: "high", phosphorusPattern: "high", egfr: "80" })), /偽性副甲状腺/);
});

test("低Mgを低Ca全例の重要鑑別として扱う", () => {
  assert.match(names(differential({ totalCalcium: "7.5", pth: "inappropriatelyNormal", magnesiumPattern: "low" })), /低Mg/);
});

test("Hungry bone syndromeを術後経過から挙げる", () => {
  assert.match(names(differential({ totalCalcium: "7.5", pth: "high", alpPattern: "high", findings: ["parathyroidSurgery", "persistentHypocalcemia"] })), /Hungry bone/);
});

test("急性膵炎では急性疾患関連低Caを見逃し注意にする", () => {
  const result = assessDifferential(differential({ totalCalcium: "7.5", pth: "high", findings: ["pancreatitis"] }));
  assert.match(result.mustNotMiss.map((item) => item.name).join(""), /急性疾患/);
});

test("大量輸血では急性疾患関連とイオン化Ca推奨を表示する", () => {
  const result = assessDifferential(differential({ totalCalcium: "7.5", pth: "unmeasured", findings: ["massiveTransfusion"] }));
  assert.match(names(differential({ totalCalcium: "7.5", findings: ["massiveTransfusion"] })), /急性疾患/);
  assert.ok(result.ionizedCalciumRecommendations.length > 0);
});

test("デノスマブ関連低Caを鑑別に挙げる", () => {
  assert.match(names(differential({ totalCalcium: "7.5", pth: "high", findings: ["denosumab"] })), /デノスマブ関連低Ca|薬剤性低Ca/);
});

test("呼吸性アルカローシスではイオン化Caを推奨する", () => {
  const result = assessDifferential(differential({ totalCalcium: "7.5", findings: ["respiratoryAlkalosis"] }));
  assert.ok(result.ionizedCalciumRecommendations.length > 0);
});

test("痙攣をRed Flagとして緊急評価にする", () => {
  const result = assessDifferential(differential({ totalCalcium: "9", findings: ["seizure"] }));
  assert.equal(result.urgency, "emergency");
  assert.ok(result.redFlags.includes("痙攣"));
});
