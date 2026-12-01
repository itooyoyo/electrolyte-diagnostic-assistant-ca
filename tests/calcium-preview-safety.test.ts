import test from "node:test";
import assert from "node:assert/strict";
import { buildActionCenter, createEmptyActionCenterInput } from "../lib/action-center/actionCenterLogic.ts";
import type { ActionUrgency } from "../lib/action-center/types.ts";

type Scenario = [name: string, total: string, alb: string, ionized: string, symptoms: string[], mg: string, egfr: string, urgency: ActionUrgency, red: boolean, iv: boolean, recheck: boolean];
const cases: Scenario[] = [
  ["A 高Albで推定値だけが低い", "8.8", "6", "", [], "", "", "high", false, false, true],
  ["A 高AlbでもiCaが明らかに低い", "8.8", "6", "0.89", [], "", "", "emergency", true, true, true],
  ["B 口周囲しびれ", "8.1", "4", "", ["perioralNumbness"], "", "", "high", false, false, true],
  ["B 正常iCaとしびれの不一致", "8.1", "4", "1.20", ["perioralNumbness"], "", "", "high", false, false, true],
  ["低Albと低い総Ca", "7.0", "2", "", ["noSymptoms"], "", "", "emergency", true, false, true],
  ["Alb欠損と低い総Ca", "7.0", "", "", [], "", "", "emergency", true, false, true],
  ["低Ca境界と正常Alb", "7.59", "4", "", ["noSymptoms"], "", "", "emergency", true, true, true],
  ["低Ca境界の上側", "7.60", "4", "", ["noSymptoms"], "", "", "medium", false, false, false],
  ["矛盾する正常iCaと重症総Ca", "7.1", "4", "1.20", [], "", "", "emergency", true, false, true],
  ["CKD、低Mg、テタニー、低iCa", "8.1", "4", "1.00", ["tetany"], "0.7", "19", "emergency", true, true, true],
  ["けいれん、Ca未評価", "", "", "", ["seizure"], "", "", "emergency", true, false, true],
  ["QT延長、iCa単位違い", "7.1", "4", "4.8", ["qtLong"], "", "", "emergency", true, false, true],
  ["重篤な不整脈、Ca未評価", "", "", "", ["severeArrhythmia"], "", "", "emergency", true, false, false],
  ["全項目未評価", "", "", "", [], "", "", "pending", false, false, false],
];

for (const [name, totalCalcium, albumin, ionizedCalcium, symptoms, magnesium, egfr, urgency, red, iv, recheck] of cases) {
  test(name, () => {
    const input = createEmptyActionCenterInput();
    const result = buildActionCenter({ ...input, symptoms,
      differential: { ...input.differential, totalCalcium, albumin, ionizedCalcium, magnesium, egfr } });
    assert.equal(result.urgency, urgency);
    assert.equal(result.redFlag, red);
    assert.equal(result.actions.some(item => item.id === "iv-calcium"), iv);
    assert.equal(result.actions.some(item => item.id === "low-ca-recheck"), recheck);
    if (red) assert.equal(result.summary[0].id, "patient-first");
    if (red && !iv) assert.ok(result.actions.some(item => item.id === "ionized-ca"));
    if (symptoms.includes("perioralNumbness")) assert.ok(result.actions.some(item => item.id === "possible-symptomatic-hypocalcemia"));
    if (magnesium) assert.ok(result.actions.some(item => item.id === "magnesium"));
  });
}
