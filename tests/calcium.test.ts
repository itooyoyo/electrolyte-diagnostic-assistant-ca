import assert from "node:assert/strict";
import test from "node:test";
import { assessCalcium } from "../lib/assessment.ts";
import { calculateCorrectedCalcium } from "../lib/calcium.ts";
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
  assert.equal(calculateCorrectedCalcium(8, 2), 10);
});

test("Alb 4.0以上では実測Caを用いる", () => {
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
