import test from "node:test";
import assert from "node:assert/strict";
import { atlases } from "../data/atlas.ts";
import { linksForDiagnosis, diagnosisAtlasLinks, showPolyuriaExplanation } from "../data/diagnosisAtlasLinks.ts";
import { buildActionCenter } from "../lib/action-center/actionCenterLogic.ts";
import { refactoredCalciumCases } from "./fixtures/refactoredCalciumCases.ts";

test("all diagnosis explanation links resolve to preserved atlas topics", () => {
  const paths = new Set(atlases.flatMap(a => a.topics.map(t => `${a.id}/${t.id}`)));
  for (const links of Object.values(diagnosisAtlasLinks)) for (const link of links) {
    assert.ok(paths.has(link.path));
    assert.ok(!link.path.includes("?") && !link.path.includes("#"));
  }
  assert.deepEqual(linksForDiagnosis("unknown"), []);
  assert.deepEqual(linksForDiagnosis("constructor"), []);
});

test("fictional diagnostic candidates link to their explanatory topic without altering result", () => {
  for (const [input, id, path] of [
    [refactoredCalciumCases.phpt, "phpt", "ca/phpt"],
    [refactoredCalciumCases.fhh, "fhh", "ca/fhh"],
    [refactoredCalciumCases.lowMagnesium, "low-mg", "combined/magnesium"],
    [refactoredCalciumCases.hungryBone, "hungry-bone", "ca/hungry-bone"],
  ] as const) {
    const result = buildActionCenter(input);
    const snapshot = structuredClone(result);
    assert.equal(result.diagnoses[0].id, id);
    assert.ok(linksForDiagnosis(result.diagnoses[0].id).some(link => link.path === path));
    assert.deepEqual(result, snapshot);
  }
});

test("polyuria explanation requires established high Ca pattern and the symptom", () => {
  assert.equal(showPolyuriaExplanation("high", ["polyuria"]), true);
  for (const state of ["low", "normal", "pending", "discordant"]) assert.equal(showPolyuriaExplanation(state, ["polyuria"]), false);
  assert.equal(showPolyuriaExplanation("high", []), false);
});
