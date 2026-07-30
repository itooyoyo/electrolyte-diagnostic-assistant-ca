import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateCalciumInputs } from "../lib/calciumInputValidation.ts";
import { getSymptomPanelState, toggleCalciumSymptomSelection } from "../lib/calciumSymptomLogic.ts";
import { assessDifferential } from "../lib/differentialLogic.ts";
import { buildActionCenter, createEmptyActionCenterInput } from "../lib/action-center/actionCenterLogic.ts";
import { diagnostic } from "./fixtures/calciumCases.ts";

const fieldWarning = (
  field: "totalCalcium" | "albumin" | "ionizedCalcium" | "phosphorus" | "magnesium" | "creatinine" | "egfr" | "alp" | "totalProtein" | "urineCalcium" | "urineCreatinine",
  value: string,
) => {
  const input = diagnostic({ totalCalcium: "10", albumin: "4", [field]: value });
  return validateCalciumInputs(input).find((warning) => warning.field === field);
};

test("極端なイオン化Caは単位確認警告を出す", () => {
  const input = diagnostic({ totalCalcium: "13", albumin: "4", ionizedCalcium: "8" });
  const warnings = validateCalciumInputs(input);
  assert.ok(warnings.some((warning) => warning.field === "ionizedCalcium"));
  assert.ok(warnings.some((warning) => warning.field === "calciumConsistency"));
});

test("極端なイオン化Caがあっても使用可能な総Caで高Ca判定を継続する", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "13", albumin: "4", ionizedCalcium: "8" }));
  assert.equal(result.ready, true);
  assert.equal(result.status, "high");
  assert.equal(result.correctedCalcium, 13);
});

test("補正Ca高値と正常イオン化Caの不一致を警告する", () => {
  const warnings = validateCalciumInputs(diagnostic({ totalCalcium: "13", albumin: "4", ionizedCalcium: "1.2" }));
  assert.ok(warnings.some((warning) => warning.field === "calciumConsistency"));
});

test("負の総Caはエラーにする", () => assert.equal(fieldWarning("totalCalcium", "-1")?.severity, "error"));
test("ゼロのAlbはエラーにする", () => assert.equal(fieldWarning("albumin", "0")?.severity, "error"));
test("負のMgはエラーにする", () => assert.equal(fieldWarning("magnesium", "-0.2")?.severity, "error"));

test("負のPTH実測値はエラーにする", () => {
  const warnings = validateCalciumInputs(diagnostic({ totalCalcium: "10", albumin: "4" }), { pthValue: "-2" });
  assert.equal(warnings.find((warning) => warning.field === "pthValue")?.severity, "error");
});

test("非数値入力はエラーにする", () => assert.equal(fieldWarning("phosphorus", "abc")?.severity, "error"));
test("eGFR 2300は極端値警告を出す", () => assert.equal(fieldWarning("egfr", "2300")?.severity, "warning"));
test("Alb 40は単位違いを疑う警告を出す", () => assert.equal(fieldWarning("albumin", "40")?.severity, "warning"));
test("Mg 20は極端値警告を出す", () => assert.equal(fieldWarning("magnesium", "20")?.severity, "warning"));

test("CCCR 12は小数点・単位確認警告を出す", () => {
  const warnings = validateCalciumInputs(diagnostic({ totalCalcium: "11", albumin: "4" }), { cccr: "12" });
  assert.equal(warnings.find((warning) => warning.field === "cccr")?.severity, "warning");
});

test("非中核項目の極端値があってもCa評価を継続する", () => {
  const result = assessDifferential(diagnostic({ totalCalcium: "11", albumin: "4", egfr: "2300" }));
  assert.equal(result.ready, true);
  assert.equal(result.status, "high");
});

test("未分類時は高Caと低Caの症状群を両方開く", () => {
  assert.deepEqual(getSymptomPanelState("pending"), { hyperOpen: true, hypoOpen: true });
});

test("高Ca判定時は高Ca症状群を優先する", () => {
  assert.deepEqual(getSymptomPanelState("high"), { hyperOpen: true, hypoOpen: false });
});

test("低Ca判定時は低Ca症状群を優先する", () => {
  assert.deepEqual(getSymptomPanelState("low"), { hyperOpen: false, hypoOpen: true });
});

test("Ca指標不一致時は両方の症状群を開く", () => {
  assert.deepEqual(getSymptomPanelState("high", true), { hyperOpen: true, hypoOpen: true });
});

test("症状選択中の症状なしは確認なしに消去しない", () => {
  const result = toggleCalciumSymptomSelection(["tetany", "qtLong"], "noSymptoms");
  assert.equal(result.needsConfirmation, true);
  assert.deepEqual(result.symptoms, ["tetany", "qtLong"]);
});

test("確認後の症状なしは他症状をクリアする", () => {
  const result = toggleCalciumSymptomSelection(["tetany", "qtLong"], "noSymptoms", true);
  assert.equal(result.needsConfirmation, false);
  assert.deepEqual(result.symptoms, ["noSymptoms"]);
});

test("症状なし選択後に症状を選ぶと症状なしを解除する", () => {
  assert.deepEqual(toggleCalciumSymptomSelection(["noSymptoms"], "perioralNumbness").symptoms, ["perioralNumbness"]);
});

test("低Ca症状は初期対応へ反映される", () => {
  const input = createEmptyActionCenterInput();
  input.differential = diagnostic({ totalCalcium: "6.8", albumin: "4" });
  input.symptoms = ["perioralNumbness", "qtLong"];
  const result = buildActionCenter(input);
  assert.ok(result.actions.some((action) => action.id === "ecg-monitor"));
  assert.ok(result.diagnoses.some((card) => card.supports.some((support) => /QT|しびれ/.test(support))));
});

test("高Caの口渇・多尿・脱水は体液評価と補液計画へ反映される", () => {
  const input = createEmptyActionCenterInput();
  input.differential = diagnostic({ totalCalcium: "12.5", albumin: "4" });
  input.symptoms = ["thirst", "polyuria", "dehydration"];
  input.contexts = ["dehydration"];
  const result = buildActionCenter(input);
  assert.ok(result.actions.some((action) => /体液|補液|尿量/.test(`${action.label} ${action.detail ?? ""}`)));
});

test("意識障害はRed Flagとなりキャラクターの皮肉を止める", () => {
  const input = createEmptyActionCenterInput();
  input.differential = diagnostic({ totalCalcium: "15", albumin: "4" });
  input.symptoms = ["consciousness"];
  const result = buildActionCenter(input);
  assert.equal(result.redFlag, true);
  assert.doesNotMatch(result.characterMessage, /地図なし|せっかち|驚きます/);
});

test("症状UIにChvostek徴候とTrousseau徴候の補足がある", () => {
  const source = readFileSync(new URL("../components/action-center/ActionCenter.tsx", import.meta.url), "utf8");
  assert.match(source, /Chvostek/);
  assert.match(source, /Trousseau/);
});

test("Q-aTcは入力項目ではなくClinical Pearlだけにある", () => {
  const inputSource = readFileSync(new URL("../components/action-center/ActionCenter.tsx", import.meta.url), "utf8");
  const pearlSource = readFileSync(new URL("../components/ClinicalPearls.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(inputSource, /Q-aTc/);
  assert.match(pearlSource, /Q-aTc/);
});

test("補正Ca式と施設差の注意をUIに表示する", () => {
  const source = readFileSync(new URL("../components/action-center/ActionCenter.tsx", import.meta.url), "utf8");
  assert.match(source, /総Ca \+ 0\.8 × \(4 − Alb\)/);
  assert.match(source, /資料間・施設間で差異/);
});
