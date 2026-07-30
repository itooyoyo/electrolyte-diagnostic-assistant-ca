import type { ActionCenterResult, TodaysPlan } from "./action-center/types.ts";

const unique = (items: string[]) => [...new Set(items.filter(Boolean))];

const avoidByDiagnosis: Record<string, string[]> = {
  phpt: [
    "局在診断だけでPHPTを確定しない",
    "FHH除外前に手術を決定しない",
    "手術可能例でエボカルセトをroutineの第一選択にしない",
  ],
  fhh: ["CCCR低値だけでFHHを確定しない", "FHH疑いだけで副甲状腺手術を決定しない"],
  pthrp: ["PTHrP値だけで原発癌を確定しない", "原因検索のために重症高Ca対応を遅らせない"],
  myeloma: ["SPEP単独で骨髄腫を除外しない", "原疾患評価のために高Ca・腎障害対応を遅らせない"],
  "vitd-toxic": ["製剤・摂取歴を確認せず原因を確定しない", "1,25(OH)₂D関連病態と混同しない"],
  calcitriol: ["感染症除外前にステロイドを機械的に開始しない", "ACE・sIL-2R単独で原因を確定しない"],
  "ckd-mbd": ["単回PTH値だけで治療を開始しない", "一般的PHPTの治療へ自動的に統合しない"],
  hypopara: ["血清Caの正常化だけを治療目標にしない", "尿Ca・腎リスクを確認せず補充を固定しない"],
  "low-mg": ["Mg未補正のままCa単独補充を続けない", "低Mg補正前に原発性副甲状腺機能低下症と確定しない"],
  "hungry-bone": ["低Ca値だけで単一の補充法を決定しない", "術後副甲状腺機能低下症との再評価を省略しない"],
};

const nextStepByDiagnosis: Record<string, string> = {
  phpt: "FHHを除外し、根治手術の適応と実施可能性を判定する",
  fhh: "採尿条件と家族歴を確認し、FHHらしさを再評価する",
  pthrp: "高Ca管理と並行して原発巣・病期評価へ進む",
  myeloma: "必要検査を揃えて血液内科の確定診断・原疾患治療へつなぐ",
  "vitd-toxic": "原因曝露を整理し、Ca・腎機能の改善を再評価する",
  calcitriol: "感染症を除外し、原因病態に応じた治療を選ぶ",
  "ckd-mbd": "Ca・P・PTH・ALPの経時変化を揃え、CKD-MBD治療を再設計する",
  hypopara: "症状を抑えつつ低正常域付近のCaと腎保護を両立する",
  "low-mg": "Mg補正後にCaとPTH反応を再評価する",
  "hungry-bone": "術後推移に合わせて補充量と監視頻度を再調整する",
};

const preferredActionIds: Record<string, string[]> = {
  phpt: ["volume", "urine-ca-cr", "cccr", "vitd25", "renal-bone"],
  fhh: ["cccr", "family-history", "past-ca", "fhh-conditions", "genetics"],
  pthrp: ["volume", "saline", "calcitonin", "antiresorptive", "malignancy-search"],
  myeloma: ["volume", "saline", "spep", "immunofixation", "free-light-chain", "hematology"],
  "vitd-toxic": ["volume", "saline", "ca-p-mg-cr"],
  calcitriol: ["volume", "saline", "chest-imaging", "infection", "biopsy"],
  "ckd-mbd": ["ckd-trend", "ckd-meds", "dialysis", "nephrology"],
  hypopara: ["ecg-monitor", "iv-calcium", "ionized-ca", "mg-p-renal"],
  "low-mg": ["ecg-monitor", "magnesium", "low-mg-cause", "potassium"],
  "hungry-bone": ["ecg-monitor", "iv-calcium", "postop-course", "active-vitd", "repeat-ca"],
};

export function buildTodaysPlan(result: ActionCenterResult): TodaysPlan | null {
  const diagnosis = result.diagnoses[0];
  const causePlan = result.causePlans.find((plan) => plan.diagnosisId === diagnosis?.id) ?? result.causePlans[0];
  if (!diagnosis || !causePlan || diagnosis.id === "incomplete-data") return null;

  const actionMap = new Map(result.actions.map((item) => [item.id, item.label]));
  const emergencyFirst = result.redFlag
    ? result.summary.slice(0, 3).map((item) => item.label)
    : [];
  const selectedActions = (preferredActionIds[diagnosis.id] ?? [])
    .map((id) => actionMap.get(id) ?? "")
    .filter(Boolean);
  const causeTasks = [
    causePlan.additionalTests[0] ?? "",
    causePlan.definitiveTreatment[0] ?? "",
    causePlan.consultation[0] ?? "",
  ];
  const priorities = unique([...emergencyFirst, ...selectedActions, ...causeTasks]).slice(0, 8);

  return {
    diagnosisId: diagnosis.id,
    diagnosisName: diagnosis.name,
    priorities: priorities.length >= 4
      ? priorities
      : unique([...priorities, ...causePlan.beforeTreatment, ...causePlan.monitoring]).slice(0, 8),
    avoid: (avoidByDiagnosis[diagnosis.id] ?? [causePlan.caution, "原因確定前に治療を固定しない"]).slice(0, 4),
    nextStep: result.redFlag
      ? "緊急対応への反応を再評価し、安定化と並行して原因別評価へ進む"
      : nextStepByDiagnosis[diagnosis.id] ?? causePlan.specialistTransition[0] ?? "追加情報を確認して再評価する",
  };
}
