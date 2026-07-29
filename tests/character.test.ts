import assert from "node:assert/strict";
import test from "node:test";
import { selectCharacterMessage } from "../lib/characterMessageLogic.ts";
import { assessDifferential } from "../lib/differentialLogic.ts";
import type { DifferentialInput } from "../lib/differentialTypes.ts";

function input(overrides: Partial<DifferentialInput> = {}): DifferentialInput {
  return {
    totalCalcium: "12", albumin: "4", ionizedCalcium: "", phosphorus: "", magnesium: "",
    creatinine: "1", egfr: "80", alp: "", totalProtein: "", glucose: "", age: "",
    pth: "unmeasured", pthrp: "unmeasured", vitaminD25: "unmeasured", vitaminD125: "unmeasured",
    phosphorusPattern: "unmeasured", magnesiumPattern: "unmeasured", alpPattern: "unmeasured",
    ldhPattern: "unmeasured", totalProteinPattern: "unmeasured", agRatioPattern: "unmeasured",
    urineCalciumPattern: "unmeasured", serumCalciumForCccr: "", serumCreatinineForCccr: "",
    urineCalcium: "", urineCreatinine: "", findings: [], ...overrides,
  };
}

function message(overrides: Partial<DifferentialInput>) {
  const value = input(overrides);
  return selectCharacterMessage(value, assessDifferential(value));
}

test("Alb未入力では補正Ca確認を促す", () => {
  assert.match(message({ albumin: "" }), /アルブミン/);
});

test("高Caの不適切正常PTHを指摘する", () => {
  assert.match(message({ pth: "inappropriatelyNormal" }), /抑制されていない/);
});

test("尿Ca低値だけでFHHを断定しない", () => {
  assert.match(message({ pth: "high", urineCalciumPattern: "low" }), /CCCR/);
});

test("骨髄腫パターンでは軽鎖型に言及する", () => {
  assert.match(message({ pth: "suppressed", totalProteinPattern: "high", findings: ["anemia"], egfr: "40" }), /軽鎖型/);
});

test("低Caと低MgではMgを優先する", () => {
  assert.match(message({ totalCalcium: "7.2", magnesiumPattern: "low", pth: "high" }), /Mg/);
});

test("片方だけのVitD測定では両者の違いを示す", () => {
  assert.match(message({ vitaminD25: "low", pth: "suppressed" }), /別物/);
});

test("Red Flag時は皮肉を停止する", () => {
  const text = message({ findings: ["seizure"] });
  assert.match(text, /緊急対応/);
  assert.doesNotMatch(text, /タイプ|せっかち|驚きます/);
});

