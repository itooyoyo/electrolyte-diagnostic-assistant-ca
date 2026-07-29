import test from "node:test";
import assert from "node:assert/strict";
import { diagnostic } from "./fixtures/calciumCases.ts";
import { buildClinicalWorkflow } from "../lib/workflow/workflowLogic.ts";
import type { WorkflowInput } from "../lib/workflow/types.ts";
import type { DifferentialInput } from "../lib/differentialTypes.ts";

function workflow(differential: DifferentialInput, overrides: Partial<WorkflowInput> = {}) {
  return buildClinicalWorkflow({
    differential,
    reviewed: ["ecg", "consciousness", "urineOutput", "qt"],
    treatmentIds: [],
    treatmentStarted: true,
    monitoringPlanned: true,
    referralReviewed: true,
    ...overrides,
  });
}

function names(result: ReturnType<typeof workflow>) {
  return result.diagnoses.map((entry) => entry.name).join("／");
}

function reachesEnd(result: ReturnType<typeof workflow>) {
  assert.equal(result.steps.length, 8);
  assert.equal(result.steps.at(-1)?.title, "診療場所・専門科相談・フォロー");
  assert.ok(result.monitoring.length > 0);
  assert.ok(result.referrals.length > 0);
}

test("Workflow PHPT：支持所見・内分泌紹介・外来候補まで進む", () => {
  const result = workflow(diagnostic({ totalCalcium: "11.2", pth: "high", phosphorusPattern: "low", magnesiumPattern: "normal", urineCalciumPattern: "intermediate" }));
  reachesEnd(result);
  assert.match(names(result), /原発性副甲状腺/);
  assert.match(result.diagnoses[0].supports.join(" "), /PTH|低P/);
  assert.ok(result.referrals.some((entry) => entry.specialty.includes("内分泌")));
  assert.equal(result.careSetting, "closeOutpatient");
});

test("Workflow FHH：低尿Caを支持しPHPTとの矛盾も表示する", () => {
  const result = workflow(diagnostic({ totalCalcium: "11.3", pth: "inappropriatelyNormal", urineCalciumPattern: "low", magnesiumPattern: "normal", phosphorusPattern: "normal", findings: ["familyHypercalcemia"] }));
  reachesEnd(result);
  assert.match(names(result), /FHH/);
  assert.match(result.diagnoses.flatMap((entry) => entry.contradictions).join(" "), /FHH/);
});

test("Workflow MM：骨髄腫の支持所見と血液紹介を表示する", () => {
  const result = workflow(diagnostic({ totalCalcium: "13.8", pth: "suppressed", pthrp: "normal", vitaminD25: "normal", vitaminD125: "normal", magnesiumPattern: "normal", phosphorusPattern: "normal", totalProteinPattern: "high", findings: ["anemia", "bonePain", "proteinuria"] }));
  reachesEnd(result);
  assert.match(names(result), /骨髄腫/);
  assert.ok(result.referrals.some((entry) => entry.specialty === "血液"));
});

test("Workflow PTHrP：悪性腫瘍関連高Caと入院以上を整理する", () => {
  const result = workflow(diagnostic({ totalCalcium: "14.5", pth: "suppressed", pthrp: "high", vitaminD25: "normal", vitaminD125: "normal", magnesiumPattern: "normal", phosphorusPattern: "normal" }));
  reachesEnd(result);
  assert.match(names(result), /悪性腫瘍/);
  assert.notEqual(result.careSetting, "closeOutpatient");
});

test("Workflow VitD：25(OH)D高値を原因候補に反映する", () => {
  const result = workflow(diagnostic({ totalCalcium: "13", pth: "suppressed", pthrp: "normal", vitaminD25: "high", vitaminD125: "normal", magnesiumPattern: "normal", phosphorusPattern: "normal", findings: ["vitaminD"] }));
  reachesEnd(result);
  assert.match(names(result), /ビタミンD/);
});

test("Workflow CKD-MBD：腎臓紹介理由を表示する", () => {
  const result = workflow(diagnostic({ totalCalcium: "7.5", pth: "high", egfr: "20", phosphorusPattern: "high", magnesiumPattern: "normal", vitaminD25: "normal", findings: ["ckd"] }));
  reachesEnd(result);
  assert.match(names(result), /CKD-MBD/);
  assert.ok(result.referrals.some((entry) => entry.specialty === "腎臓"));
});

test("Workflow Hungry bone：術後所見から最後まで進む", () => {
  const result = workflow(diagnostic({ totalCalcium: "6.8", pth: "low", phosphorusPattern: "low", magnesiumPattern: "low", alpPattern: "high", findings: ["parathyroidSurgery", "persistentHypocalcemia"] }), { treatmentIds: ["iv-calcium", "magnesium"] });
  reachesEnd(result);
  assert.match(names(result), /Hungry bone/);
  assert.ok(result.monitoring.some((entry) => entry.intervention === "静注Ca"));
});

test("Workflow 低Mg：Mg補正後の再検項目を表示する", () => {
  const result = workflow(diagnostic({ totalCalcium: "7.2", pth: "inappropriatelyNormal", phosphorusPattern: "normal", magnesium: "0.8", magnesiumPattern: "low" }), { treatmentIds: ["magnesium"] });
  reachesEnd(result);
  assert.match(names(result), /低Mg/);
  assert.ok(result.monitoring.some((entry) => entry.tests.includes("Mg")));
});

test("Workflow 症候性低Ca：入院と緊急評価を表示する", () => {
  const result = workflow(diagnostic({ totalCalcium: "6.8", pth: "high", phosphorusPattern: "low", magnesiumPattern: "normal", vitaminD25: "low", findings: ["tetany"] }), { treatmentIds: ["iv-calcium"] });
  reachesEnd(result);
  assert.equal(result.redFlag, true);
  assert.equal(result.careSetting, "emergency");
  assert.ok(result.referrals.some((entry) => entry.specialty.includes("救急")));
});

test("Workflow 高Caクリーゼ：ICU候補・救急紹介・緊急監視まで進む", () => {
  const result = workflow(diagnostic({ totalCalcium: "16.8", pth: "suppressed", pthrp: "high", vitaminD25: "normal", vitaminD125: "normal", phosphorusPattern: "normal", magnesiumPattern: "normal", findings: ["consciousness", "dehydration"] }), { treatmentIds: ["calcitonin", "bisphosphonate"] });
  reachesEnd(result);
  assert.equal(result.redFlag, true);
  assert.equal(result.careSetting, "emergency");
  assert.ok(result.monitoring.some((entry) => entry.timing.includes("4〜6時間")));
  assert.match(result.referrals[0].specialty, /救急/);
});

test("確認項目をすべて入力するとProgressは100%になっても診断確定を意味しない", () => {
  const result = workflow(diagnostic({ totalCalcium: "11.2", albumin: "4", pth: "high", phosphorusPattern: "low", magnesiumPattern: "normal", urineCalciumPattern: "intermediate" }));
  assert.equal(result.progress, 100);
  assert.ok(result.steps.every((step) => ["provisionalComplete", "notApplicable"].includes(step.status)));
});

test("未入力ではProgress 0、病態候補なし、診療場所は判断保留", () => {
  const result = buildClinicalWorkflow({
    differential: diagnostic({ totalCalcium: "", albumin: "", pth: "unmeasured" }),
    reviewed: [], treatmentIds: [], treatmentStarted: false, monitoringPlanned: false, referralReviewed: false,
  });
  assert.equal(result.progress, 0);
  assert.equal(result.diagnoses.length, 0);
  assert.equal(result.careSetting, "insufficient");
  assert.match(result.missingInformation.join(" "), /Red Flag/);
});

test("Red FlagではPTH未測定でも初期対応Stepを要対応にする", () => {
  const result = buildClinicalWorkflow({
    differential: diagnostic({ totalCalcium: "16.8", pth: "unmeasured", findings: ["consciousness"] }),
    reviewed: [], treatmentIds: [], treatmentStarted: false, monitoringPlanned: false, referralReviewed: false,
  });
  assert.equal(result.redFlag, true);
  assert.equal(result.steps[3].status, "unconfirmed");
  assert.equal(result.steps[5].status, "attention");
  assert.equal(result.steps[6].status, "attention");
  assert.equal(result.careSetting, "emergency");
});

test("PTH未測定ではPTH依存性・非依存性を確定表示しない", () => {
  const result = workflow(diagnostic({ totalCalcium: "12", pth: "unmeasured" }));
  assert.doesNotMatch(result.steps[3].summary, /PTH依存性高Ca|PTH非依存性高Ca/);
  assert.equal(result.steps[3].status, "unconfirmed");
});

test("病態候補は数値確率や星ではなく階層と根拠を返す", () => {
  const result = workflow(diagnostic({ pth: "high", phosphorusPattern: "low", magnesiumPattern: "normal" }));
  assert.equal(result.diagnoses[0].tier, "primary");
  assert.ok(result.diagnoses[0].supports.length > 0);
  assert.equal("rank" in result.diagnoses[0], false);
});

test("専門科相談は星ではなく相談タイミングと理由を返す", () => {
  const result = workflow(diagnostic({ pth: "suppressed", totalProteinPattern: "high", findings: ["anemia", "bonePain"] }));
  assert.ok(result.referrals.every((entry) => Boolean(entry.timing) && Boolean(entry.reason)));
  assert.equal(result.referrals.some((entry) => "level" in entry), false);
});

test("低Mgでは副甲状腺機能低下症の確定を避ける矛盾説明を返す", () => {
  const result = workflow(diagnostic({ totalCalcium: "7.1", magnesiumPattern: "low", pth: "inappropriatelyNormal" }));
  assert.match(result.diagnoses.flatMap((entry) => entry.contradictions).join(" "), /確定できません|再評価/);
});

test("1,25(OH)2D高値では感染症除外前の機械的ステロイド開始を警告", () => {
  const result = workflow(diagnostic({ totalCalcium: "14", pth: "suppressed", pthrp: "normal", vitaminD25: "normal", vitaminD125: "high" }));
  assert.match(result.diagnoses.flatMap((entry) => entry.contradictions).join(" "), /感染症除外前|ステロイド/);
});

test("Alb異常でイオン化Ca正常なら真の高Caを確定せず再評価を残す", () => {
  const result = workflow(diagnostic({ totalCalcium: "11.5", albumin: "5.5", ionizedCalcium: "1.20", pth: "unmeasured", findings: ["discordantClinicalPicture"] }));
  assert.match(result.steps[2].summary, /イオン化Ca|総Ca|補正Ca/);
  assert.equal(result.steps[3].status, "unconfirmed");
});

test("総CaのみでAlb・PTH・症状確認が不足する場合は候補を断定しない", () => {
  const result = buildClinicalWorkflow({
    differential: diagnostic({ totalCalcium: "12", albumin: "", ionizedCalcium: "", pth: "unmeasured", creatinine: "", egfr: "", age: "" }),
    reviewed: [], treatmentIds: [], treatmentStarted: false, monitoringPlanned: false, referralReviewed: false,
  });
  assert.equal(result.diagnoses.length, 0);
  assert.equal(result.steps[0].status, "inProgress");
  assert.equal(result.steps[3].status, "unconfirmed");
  assert.ok(result.progress < 50);
  assert.equal(result.careSetting, "insufficient");
});
