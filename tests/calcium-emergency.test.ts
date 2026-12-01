import test from "node:test";
import assert from "node:assert/strict";
import { buildActionCenter, createEmptyActionCenterInput } from "../lib/action-center/actionCenterLogic.ts";
import { refactoredCalciumCases } from "./fixtures/refactoredCalciumCases.ts";

function assess(totalCalcium = "", albumin = "", ionizedCalcium = "", symptoms: string[] = []) {
  const input = createEmptyActionCenterInput();
  return buildActionCenter({ ...input, symptoms, differential: { ...input.differential, totalCalcium, albumin, ionizedCalcium } });
}
const has = (result: ReturnType<typeof assess>, id: string) => result.actions.some(action => action.id === id);

test("Ca 15.2 plus dehydration escalates independently of PTH or cause", () => {
  const entry = refactoredCalciumCases.pthrp;
  for (const input of [entry, { ...entry, differential: { ...entry.differential, pth: "unmeasured" as const, pthrp: "unmeasured" as const } }]) {
    const result = buildActionCenter(input);
    assert.equal(result.urgency, "emergency");
    assert.equal(result.redFlag, true);
    assert.equal(result.summary[0].id, "patient-first");
    assert.ok(has(result, "volume") && has(result, "urine-output"));
  }
});

test("total and adjusted Ca thresholds use mg/dL and do not depend on Alb being present", () => {
  assert.equal(assess("13.99", "4").redFlag, false);
  assert.match(assess("14", "4").redFlagReasons.join(), /総Ca 14/);
  assert.match(assess("14", "").redFlagReasons.join(), /総Ca 14/);
  assert.match(assess("13.2", "3").redFlagReasons.join(), /補正Ca 14/);
  assert.equal(assess("7.6", "4").redFlag, false);
  assert.ok(has(assess("7.59", "4"), "iv-calcium"));
  assert.equal(assess("7.59").redFlag, true);
  assert.equal(has(assess("7.59"), "iv-calcium"), false);
});

test("ionized Ca works alone and is not compared with total Ca thresholds", () => {
  assert.equal(assess("", "", "1.59").redFlag, false);
  assert.match(assess("", "", "1.6").redFlagReasons.join(), /1.60 mmol/);
  assert.equal(assess("", "", "0.91").redFlag, false);
  assert.ok(has(assess("", "", "0.90"), "iv-calcium"));
  const discordant = assess("15.2", "4", "1.20");
  assert.equal(discordant.urgency, "emergency");
  assert.equal(has(discordant, "calcitonin"), false);
  assert.equal(has(discordant, "iv-calcium"), false);
});

test("missing, invalid, and unit-suspect inputs do not cancel clinical Red Flags", () => {
  assert.equal(assess().urgency, "pending");
  for (const symptom of ["shock", "consciousness", "severeArrhythmia", "oliguriaAnuria", "seizure"]) {
    assert.equal(assess("", "", "", [symptom]).urgency, "emergency");
  }
  const wrongUnit = assess("", "", "4.8");
  assert.match(wrongUnit.redFlagReasons.join(), /単位/);
  assert.equal(has(wrongUnit, "calcitonin"), false);
  assert.equal(has(wrongUnit, "iv-calcium"), false);
  const input = createEmptyActionCenterInput();
  const renalRisk = buildActionCenter({ ...input, differential: { ...input.differential, totalCalcium: "12.2", albumin: "4", egfr: "20" } });
  assert.equal(renalRisk.urgency, "high");
  assert.ok(has(renalRisk, "ca-p-mg-cr"));
});
