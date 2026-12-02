import test from "node:test";
import assert from "node:assert/strict";
import { atlases, sources } from "../data/atlas.ts";
import { mechanisms, relatedMechanisms } from "../data/atlasMechanisms.ts";
import { specialistNotes } from "../data/atlasSpecialist.ts";
import { atlasSupplement, atlasWarnings } from "../data/atlasSupplement.ts";
import { atlasKeyPoints } from "../data/atlasKeyPoints.ts";
import { buildActionCenter } from "../lib/action-center/actionCenterLogic.ts";
import { actionCenterCases } from "./fixtures/actionCenterCases.ts";
import { refactoredCalciumCases } from "./fixtures/refactoredCalciumCases.ts";

const entry = (group: string, id: string) => {
  const topic = atlases.find(atlas => atlas.id === group)?.topics.find(topic => topic.id === id);
  assert.ok(topic, `Missing ${group}/${id}`);
  return topic;
};

test("three atlases contain 30 unique routes with referenced sources", () => {
  assert.deepEqual(atlases.map(atlas => atlas.topics.length), [14, 10, 6]);
  const paths = atlases.flatMap(atlas => atlas.topics.map(topic => `${atlas.id}/${topic.id}`));
  assert.equal(new Set(paths).size, 30);
  for (const atlas of atlases) for (const topic of atlas.topics) {
    assert.ok(topic.refs.length);
    for (const ref of topic.refs) assert.equal(new URL(sources[ref][1]).protocol, "https:");
  }
});

test("fictional PHPT/FHH overlap does not turn a low CCCR into a diagnosis", () => {
  assert.match(entry("ca", "fhh").detail, /CCCR低値のみで確定しない/);
});

test("fictional hypercalcemia with dehydration does not get routine loop diuresis", () => {
  assert.match(entry("ca", "treatment").detail, /ループ利尿薬をルーチン使用しない/);
});

test("fictional combined low P and low Ca retains the IV phosphate precaution", () => {
  assert.match(entry("p", "treatment").detail, /低Ca併存時は避け/);
});

test("fictional advanced CKD with high PTH does not imply low P", () => {
  assert.match(entry("combined", "pth").detail, /PTH高値から低Pと決めつけない/);
});

test("all ten theater chapters have staged comparisons and reciprocal topic links", () => {
  assert.equal(Object.keys(mechanisms).length, 10);
  for (const [id, [, path, stages]] of Object.entries(mechanisms)) {
    const [group, topic] = path.split("/");
    entry(group, topic);
    assert.ok(relatedMechanisms[path].includes(id));
    assert.ok(stages.length >= 2);
    assert.ok(stages.every(stage => stage.every(Boolean) && stage[1].split("｜").length === 4));
  }
  assert.equal(mechanisms.hormones[2].length, 4);
  assert.equal(mechanisms.cancer[2].length, 5);
  for (const ids of Object.values(relatedMechanisms)) assert.ok(ids.every(id => Object.hasOwn(mechanisms, id)));
});

test("rendered atlas copy preserves critical qualifications", () => {
  assert.match(atlasWarnings["ca/treatment"], /ルーチン使用しない/);
  assert.match(atlasWarnings["p/treatment"], /低Ca併存時は静注Pを避け/);
  assert.match(atlasSupplement["ca/fhh"][2], /重複する/);
  assert.match(atlasSupplement["p/transport"][2], /TRP\(分率\)＝1−FEPO₄÷100/);
});

test("every theme retains concise points and adds its own mechanism and pitfall", () => {
  const keys = atlases.flatMap(group => group.topics.map(topic => `${group.id}/${topic.id}`));
  assert.deepEqual(Object.keys(atlasKeyPoints).sort(), keys.sort());
  assert.ok(Object.values(atlasKeyPoints).every(points => points.length === 3 && points.every(Boolean)));
  assert.deepEqual(Object.keys(specialistNotes).sort(), keys.sort());
  assert.ok(Object.values(specialistNotes).every(points => points.every(Boolean)));
});

test("fictional inputs still reach the expected differential and emergency branches", () => {
  const { phpt, fhh, lowMagnesium, hungryBone } = refactoredCalciumCases;
  for (const [input, expected] of [[phpt, "phpt"], [fhh, "fhh"], [lowMagnesium, "low-mg"], [hungryBone, "hungry-bone"]] as const) {
    const actual = buildActionCenter(input);
    assert.equal(actual.diagnoses[0]?.id, expected, JSON.stringify(input.differential));
  }
  for (const [input, expected] of [[actionCenterCases.hyperCrisis, "patient-first"], [actionCenterCases.symptomaticHypo, "iv-calcium"]] as const) {
    const actual = buildActionCenter(input);
    assert.equal(actual.urgency, "emergency", JSON.stringify(input.differential));
    assert.ok(actual.actions.some(item => item.id === expected), expected);
  }
});
