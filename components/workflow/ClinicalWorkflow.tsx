"use client";

import { useMemo, useState } from "react";
import { emptyDifferentialInput } from "@/components/DifferentialNavigator";
import { buildClinicalWorkflow, workflowBranchSummary } from "@/lib/workflow/workflowLogic";
import type { DifferentialInput, LabPattern, PthInterpretation, UrineCalciumPattern } from "@/lib/differentialTypes";
import type { WorkflowInput, WorkflowStatus } from "@/lib/workflow/types";

const statusLabel: Record<WorkflowStatus, string> = {
  complete: "✓ 完了",
  pending: "○ 未実施",
  attention: "！要確認",
};
const dispositionLabel = {
  outpatient: "外来",
  observation: "経過観察",
  admission: "入院",
  icu: "ICU候補",
};
const stars = (level: number) => `${"★".repeat(level)}${"☆".repeat(5 - level)}`;
const patterns: [LabPattern, string][] = [["unmeasured", "未測定"], ["low", "低値"], ["normal", "正常域"], ["high", "高値"]];

function initialWorkflow(): WorkflowInput {
  return {
    differential: { ...emptyDifferentialInput, findings: [] },
    reviewed: [],
    treatmentIds: [],
    treatmentStarted: false,
    monitoringPlanned: false,
    referralReviewed: false,
  };
}

function CheckButton({ checked, label, urgent, onClick }: { checked: boolean; label: string; urgent?: boolean; onClick: () => void }) {
  return <button type="button" className={`workflow-check ${checked ? "done" : "missing"} ${urgent && !checked ? "urgent" : ""}`} onClick={onClick}>
    <span>{checked ? "✓" : "□"}</span>{label}<small>{checked ? "測定・確認済み" : "未測定・未確認"}</small>
  </button>;
}

export function ClinicalWorkflow() {
  const [input, setInput] = useState<WorkflowInput>(initialWorkflow);
  const [activeStep, setActiveStep] = useState(1);
  const result = useMemo(() => buildClinicalWorkflow(input), [input]);
  const branch = useMemo(() => workflowBranchSummary(input.differential), [input.differential]);
  const updateDifferential = <K extends keyof DifferentialInput>(key: K, value: DifferentialInput[K]) => {
    setInput((current) => ({ ...current, differential: { ...current.differential, [key]: value } }));
  };
  const toggleList = (key: "reviewed" | "treatmentIds", id: string) => setInput((current) => ({
    ...current,
    [key]: current[key].includes(id) ? current[key].filter((entry) => entry !== id) : [...current[key], id],
  }));
  const toggleFinding = (id: string) => updateDifferential(
    "findings",
    input.differential.findings.includes(id)
      ? input.differential.findings.filter((entry) => entry !== id)
      : [...input.differential.findings, id],
  );
  const printWorkflow = () => window.print();

  return (
    <section id="clinical-workflow" className="clinical-workflow" aria-labelledby="workflow-title">
      <header className="workflow-hero">
        <div><p className="eyebrow">CLINICAL WORKFLOW</p><h2 id="workflow-title">カルシウム診療フロー</h2><p>上から順に、評価・原因検索・治療・フォローを1本につなげます。</p></div>
        <div className="workflow-actions">
          <button type="button" onClick={printWorkflow}>ワークフローを印刷</button>
          <button type="button" onClick={printWorkflow}>PDF保存</button>
        </div>
      </header>

      <div className="workflow-progress" aria-label={`進捗 ${result.progress}%`}>
        <div><strong>Workflow Progress</strong><span>{result.progress}%</span></div>
        <progress max="100" value={result.progress}>{result.progress}%</progress>
        <div className="workflow-blocks" aria-hidden="true">{result.steps.map((step) => <i key={step.number} className={step.status} />)}</div>
      </div>

      {result.redFlag && <div className="workflow-emergency"><strong>緊急対応を優先</strong><span>画面操作より患者評価・心電図監視・初期対応を優先してください。</span></div>}

      <div className="workflow-timeline">
        {result.steps.map((step) => <article key={step.number} className={`workflow-step ${step.status} ${activeStep === step.number ? "active" : ""}`}>
          <button type="button" className="workflow-step-head" onClick={() => setActiveStep(activeStep === step.number ? 0 : step.number)} aria-expanded={activeStep === step.number}>
            <span className="workflow-number">{step.number}</span>
            <span><small>STEP {step.number}</small><strong>{step.title}</strong><em>{step.summary}</em></span>
            <b>{statusLabel[step.status]}</b>
          </button>
          {activeStep === step.number && <div className="workflow-step-body">
            {step.number === 1 && <div className="workflow-fields">
              <label>総Ca <small>mg/dL</small><input type="number" inputMode="decimal" value={input.differential.totalCalcium} onChange={(event) => updateDifferential("totalCalcium", event.target.value)} /></label>
              <label>Alb <small>g/dL</small><input type="number" inputMode="decimal" value={input.differential.albumin} onChange={(event) => updateDifferential("albumin", event.target.value)} /></label>
              <label>eGFR <small>mL/min/1.73m²</small><input type="number" inputMode="decimal" value={input.differential.egfr} onChange={(event) => updateDifferential("egfr", event.target.value)} /></label>
            </div>}
            {step.number === 2 && <div className="workflow-check-grid">
              {step.items.map((entry) => <CheckButton key={entry.id} {...entry} checked={input.reviewed.includes(entry.id)} onClick={() => toggleList("reviewed", entry.id)} />)}
              {[["consciousness", "意識障害あり"], ["seizure", "けいれんあり"], ["arrhythmia", "不整脈あり"], ["tetany", "テタニーあり"]].map(([id, label]) =>
                <CheckButton key={id} label={label} checked={input.differential.findings.includes(id)} urgent onClick={() => toggleFinding(id)} />)}
            </div>}
            {step.number === 3 && <div className="workflow-fields">
              <label>イオン化Ca <small>mmol/L</small><input type="number" inputMode="decimal" value={input.differential.ionizedCalcium} onChange={(event) => updateDifferential("ionizedCalcium", event.target.value)} /></label>
              <div className="workflow-note"><strong>補正と再確認</strong><p>Alb異常、酸塩基異常、臨床像との不一致ではイオン化Caを優先してください。</p></div>
            </div>}
            {step.number === 4 && <div className="workflow-branch">
              <label>PTH<select value={input.differential.pth} onChange={(event) => updateDifferential("pth", event.target.value as PthInterpretation)}>
                <option value="unmeasured">未測定</option><option value="suppressed">抑制</option><option value="low">低値</option><option value="inappropriatelyNormal">不適切正常</option><option value="high">高値</option>
              </select></label>
              <div><strong>{branch.branch}</strong><p>{branch.causes.join("　／　")}</p></div>
            </div>}
            {step.number === 5 && <div className="workflow-cause-panel">
              <div className="workflow-selects">
                <label>PTHrP<select value={input.differential.pthrp} onChange={(event) => updateDifferential("pthrp", event.target.value as LabPattern)}>{patterns.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
                <label>25(OH)D<select value={input.differential.vitaminD25} onChange={(event) => updateDifferential("vitaminD25", event.target.value as LabPattern)}>{patterns.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
                <label>1,25(OH)₂D<select value={input.differential.vitaminD125} onChange={(event) => updateDifferential("vitaminD125", event.target.value as LabPattern)}>{patterns.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
                <label>P<select value={input.differential.phosphorusPattern} onChange={(event) => updateDifferential("phosphorusPattern", event.target.value as LabPattern)}>{patterns.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
                <label>Mg<select value={input.differential.magnesiumPattern} onChange={(event) => updateDifferential("magnesiumPattern", event.target.value as LabPattern)}>{patterns.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
                <label>尿Ca<select value={input.differential.urineCalciumPattern} onChange={(event) => updateDifferential("urineCalciumPattern", event.target.value as UrineCalciumPattern)}>
                  <option value="unmeasured">未測定</option><option value="low">低値</option><option value="intermediate">中間域</option><option value="high">高値</option>
                </select></label>
              </div>
              <div className="workflow-check-grid compact">
                {[["anemia", "貧血"], ["bonePain", "骨痛"], ["familyHypercalcemia", "家族性高Ca"], ["ckd", "CKD"], ["parathyroidSurgery", "副甲状腺術後"], ["persistentHypocalcemia", "低Ca遷延"]].map(([id, label]) =>
                  <CheckButton key={id} label={label} checked={input.differential.findings.includes(id)} onClick={() => toggleFinding(id)} />)}
              </div>
            </div>}
            {step.number === 6 && <div className="workflow-check-grid">
              {[["calcitonin", "カルシトニン"], ["bisphosphonate", "ビスホスホネート"], ["iv-calcium", "低Ca静注"], ["magnesium", "Mg補正"]].map(([id, label]) =>
                <CheckButton key={id} label={label} checked={input.treatmentIds.includes(id)} onClick={() => toggleList("treatmentIds", id)} />)}
              <CheckButton label="治療開始を確認" checked={input.treatmentStarted} urgent={result.redFlag} onClick={() => setInput((current) => ({ ...current, treatmentStarted: !current.treatmentStarted }))} />
            </div>}
            {step.number === 7 && <><div className="workflow-monitor-list">{result.monitoring.map((entry) => <article key={entry.intervention}><strong>{entry.intervention}</strong><span>↓ {entry.timing}</span><p>{entry.tests.join("・")} を再検</p></article>)}</div>
              <CheckButton label="再検査計画を設定" checked={input.monitoringPlanned} onClick={() => setInput((current) => ({ ...current, monitoringPlanned: !current.monitoringPlanned }))} />
              <p className="workflow-safety">時間は参考目安です。患者状態、製剤、最新添付文書、施設運用に従ってください。</p></>}
            {step.number === 8 && <><div className="workflow-referrals">{result.referrals.map((entry) => <article key={entry.specialty}><strong>{entry.specialty}</strong><span>{stars(entry.level)}</span><p>{entry.reason}</p></article>)}</div>
              <CheckButton label="紹介先・診療場所を確認" checked={input.referralReviewed} onClick={() => setInput((current) => ({ ...current, referralReviewed: !current.referralReviewed }))} /></>}
          </div>}
        </article>)}
      </div>

      <section className="workflow-conclusion">
        <p className="eyebrow">CURRENT ASSESSMENT</p><h3>現時点で最も考えられる病態</h3>
        {result.diagnoses.length ? <div className="workflow-diagnoses">{result.diagnoses.map((diagnosis) => <article key={diagnosis.name}>
          <div><span>{stars(6 - diagnosis.rank)}</span><small>{diagnosis.rank === 1 ? "最も考えられる診断" : diagnosis.rank === 2 ? "次点" : "鑑別候補"}</small><h4>{diagnosis.name}</h4></div>
          <section><strong>支持所見</strong>{diagnosis.supports.map((entry) => <p key={entry}>✓ {entry}</p>)}</section>
          <section className={diagnosis.contradictions.length ? "contradiction" : ""}><strong>矛盾所見</strong>{diagnosis.contradictions.length ? diagnosis.contradictions.map((entry) => <p key={entry}>！{entry}</p>) : <p>明らかな矛盾所見は未抽出</p>}</section>
        </article>)}</div> : <p className="workflow-empty">総CaとAlbを入力すると、支持所見・矛盾所見付きで候補を表示します。</p>}
      </section>

      <section className={`workflow-disposition ${result.disposition}`}>
        <div><small>推奨診療場所</small><strong>{dispositionLabel[result.disposition]}</strong></div><p>{result.dispositionReason}</p>
      </section>
      <p className="workflow-print-note">PDF保存はブラウザの印刷画面で「PDFに保存」を選択してください。A4縦1枚用の印刷レイアウトに切り替わります。</p>
    </section>
  );
}
