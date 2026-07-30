import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildActionCenter, createEmptyActionCenterInput } from "../lib/action-center/actionCenterLogic.ts";
import { buildTodaysPlan } from "../lib/todaysPlanLogic.ts";
import { refactoredCalciumCases as cases } from "./fixtures/refactoredCalciumCases.ts";
import { actionCenterCases } from "./fixtures/actionCenterCases.ts";
import { diagnostic } from "./fixtures/calciumCases.ts";

const hypopara = createEmptyActionCenterInput();
hypopara.differential = diagnostic({
  totalCalcium: "7.4", albumin: "4", pth: "low", phosphorus: "5.8",
  phosphorusPattern: "high", magnesium: "1.9", magnesiumPattern: "normal",
});
hypopara.symptoms = ["perioralNumbness"];

const supportedCases = {
  phpt: cases.phpt,
  fhh: cases.fhh,
  pthrp: cases.pthrp,
  myeloma: cases.myeloma,
  vitaminDExcess: cases.vitaminDExcess,
  calcitriol: actionCenterCases.calcitriol,
  ckdMbd: cases.ckdMbd,
  hypopara,
  lowMagnesium: cases.lowMagnesium,
  hungryBone: cases.hungryBone,
} as const;

test("代表10症例でToday's Planを生成する", () => {
  for (const [name, input] of Object.entries(supportedCases)) {
    const result = buildActionCenter(input);
    const plan = buildTodaysPlan(result);
    assert.ok(plan, `${name}: plan missing`);
    assert.equal(plan.diagnosisName, result.diagnoses[0].name);
    assert.ok(plan.priorities.length >= 4 && plan.priorities.length <= 8, `${name}: ${plan.priorities.length}`);
    assert.ok(plan.avoid.length >= 2 && plan.avoid.length <= 4, `${name}: avoid ${plan.avoid.length}`);
    assert.ok(plan.nextStep.length > 0);
  }
});

test("対象10病態の簡潔な次の一手を返す", () => {
  const expected = new Map([
    ["phpt", /手術/], ["fhh", /FHH/], ["pthrp", /原発巣/], ["myeloma", /血液内科/],
    ["vitd-toxic", /原因曝露/], ["calcitriol", /感染症/], ["ckd-mbd", /CKD-MBD/],
    ["low-mg", /Mg補正後/], ["hungry-bone", /術後推移/],
  ]);
  for (const input of Object.values(supportedCases)) {
    const result = buildActionCenter(input);
    const plan = buildTodaysPlan(result);
    if (plan && result.redFlag) assert.match(plan.nextStep, /緊急対応/);
    else if (plan && expected.has(plan.diagnosisId)) assert.match(plan.nextStep, expected.get(plan.diagnosisId)!);
  }
});

test("Today's Planは鑑別理由を表示せず原因別治療を丸写ししない", () => {
  for (const input of Object.values(supportedCases)) {
    const result = buildActionCenter(input);
    const plan = buildTodaysPlan(result)!;
    const text = [...plan.priorities, ...plan.avoid, plan.nextStep].join(" ");
    assert.notEqual(text, result.diagnoses[0].reason);
    assert.notEqual(text, result.causePlans[0].definitiveTreatment.join(" "));
    assert.doesNotMatch(text, /この病態を考える理由|支持所見|矛盾所見/);
  }
});

test("緊急症例では初期対応をToday's Planの先頭に保持する", () => {
  for (const input of [cases.pthrp, cases.symptomaticSevereHypocalcemia]) {
    const result = buildActionCenter(input);
    const plan = buildTodaysPlan(result)!;
    if (!result.redFlag) continue;
    assert.deepEqual(plan.priorities.slice(0, 3), result.summary.slice(0, 3).map((item) => item.label));
    assert.match(plan.nextStep, /緊急対応/);
  }
});

test("UIではToday's Planを原因別治療方針の直前に表示する", () => {
  const source = readFileSync(new URL("../components/action-center/ActionCenter.tsx", import.meta.url), "utf8");
  const today = source.lastIndexOf("<TodaysPlan");
  const cause = source.lastIndexOf('<section id="cause-treatment"');
  assert.ok(today > 0 && today < cause);
  assert.match(source, /buildTodaysPlan\(result\)/);
});

test("Today's Planカードは4要素だけを表示する", () => {
  const source = readFileSync(new URL("../components/TodaysPlan.tsx", import.meta.url), "utf8");
  assert.match(source, /最も疑う病態/);
  assert.match(source, /今日やること/);
  assert.match(source, /今日やらないこと/);
  assert.match(source, /次の一手/);
  assert.doesNotMatch(source, /reason|rationale|支持所見|矛盾所見/);
});
