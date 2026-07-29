"use client";

import { useEffect, useMemo, useState } from "react";
import { emptyDifferentialInput } from "@/components/DifferentialNavigator";
import { buildClinicalWorkflow, workflowBranchSummary } from "@/lib/workflow/workflowLogic";
import type { DifferentialInput, LabPattern, PthInterpretation, UrineCalciumPattern } from "@/lib/differentialTypes";
import type { WorkflowInput, WorkflowStatus } from "@/lib/workflow/types";

const statusLabel: Record<WorkflowStatus, string> = {
  unconfirmed: "○ 未確認", inProgress: "◐ 確認中", attention: "！要対応",
  provisionalComplete: "✓ 暫定完了", notApplicable: "— 該当なし",
};
const careSettingLabel = {
  emergency: "緊急評価を要する可能性", inpatient: "入院管理を検討",
  closeOutpatient: "外来での迅速な評価を検討", outpatient: "安定していれば外来フォローを検討",
  insufficient: "情報不足で判断保留",
};
const tierLabel = { primary: "現時点で優先して考える病態", secondary: "次に除外すべき病態", needsData: "追加情報が必要な病態" };
const consultationLabel = { emergency: "緊急相談を検討", early: "早期相談を検討", afterCause: "原因確認後に相談を検討", optional: "現時点では必須ではない", insufficient: "情報不足" };
const patterns: [LabPattern, string][] = [["unmeasured", "未測定"], ["low", "低値"], ["normal", "正常域"], ["high", "高値"]];

const createWorkflow = (): WorkflowInput => ({
  differential: { ...emptyDifferentialInput, findings: [] }, reviewed: [], treatmentIds: [],
  treatmentStarted: false, monitoringPlanned: false, referralReviewed: false,
});

function CheckButton({ checked, label, urgent, onClick }: { checked: boolean; label: string; urgent?: boolean; onClick: () => void }) {
  return <button type="button" className={`workflow-check ${checked ? "done" : "missing"} ${urgent && !checked ? "urgent" : ""}`} onClick={onClick}>
    <span>{checked ? "✓" : "□"}</span>{label}<small>{checked ? "測定・確認済み" : "未測定・未確認"}</small>
  </button>;
}

export function ClinicalWorkflow() {
  const [input, setInput] = useState<WorkflowInput>(createWorkflow);
  const [activeStep, setActiveStep] = useState(1);
  const result = useMemo(() => buildClinicalWorkflow(input), [input]);
  const branch = useMemo(() => workflowBranchSummary(input.differential), [input.differential]);
  const update = <K extends keyof DifferentialInput>(key: K, value: DifferentialInput[K]) => setInput((current) => ({ ...current, differential: { ...current.differential, [key]: value } }));
  const toggleList = (key: "reviewed" | "treatmentIds", id: string) => setInput((current) => ({ ...current, [key]: current[key].includes(id) ? current[key].filter((entry) => entry !== id) : [...current[key], id] }));
  const toggleFinding = (id: string) => update("findings", input.differential.findings.includes(id) ? input.differential.findings.filter((entry) => entry !== id) : [...input.differential.findings, id]);
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem("calcium-workflow-ui") ?? "{}") as { activeStep?: number };
      if (saved.activeStep && saved.activeStep >= 1 && saved.activeStep <= 8) {
        const timer = window.setTimeout(() => setActiveStep(saved.activeStep ?? 1), 0);
        return () => window.clearTimeout(timer);
      }
    } catch { window.localStorage.removeItem("calcium-workflow-ui"); }
  }, []);
  useEffect(() => { window.localStorage.setItem("calcium-workflow-ui", JSON.stringify({ activeStep })); }, [activeStep]);
  const reset = () => { setInput(createWorkflow()); setActiveStep(1); window.localStorage.removeItem("calcium-workflow-ui"); };
  const printWorkflow = () => {
    document.body.dataset.printTarget = "workflow";
    window.print();
    window.setTimeout(() => delete document.body.dataset.printTarget, 0);
  };

  return <section id="clinical-workflow" className="clinical-workflow" aria-labelledby="workflow-title">
    <header className="workflow-hero">
      <div><p className="eyebrow">CLINICAL WORKFLOW</p><h2 id="workflow-title">カルシウム診療フロー</h2><p>評価・原因検索・治療・フォローを、未確認事項を残したまま安全に整理します。</p></div>
      <div className="workflow-actions"><button type="button" onClick={printWorkflow}>ワークフローを印刷</button><button type="button" onClick={printWorkflow}>PDF保存</button></div>
    </header>

    {result.redFlag && <div className="workflow-emergency" role="alert" aria-live="assertive"><strong>緊急対応を優先</strong><span>アプリ入力より患者評価を優先してください。原因確定やPTH結果を待たず、安全な初期対応と専門科相談を検討します。{result.redFlagReasons.length ? ` ${result.redFlagReasons.join("・")}` : ""}</span></div>}
    <div className="workflow-progress" aria-label={`Workflow確認進捗 ${result.progress}%`}>
      <div><strong>Workflow Progress</strong><span>{result.progress}%</span></div><progress max="100" value={result.progress}>{result.progress}%</progress>
      <div className="workflow-blocks" aria-hidden="true">{result.steps.map((step) => <i key={step.number} className={step.status} />)}</div>
      <p>進捗はWorkflow上の確認状況を示します。診断確定度や患者の安全性を示すものではありません。</p>
      {result.progress === 100 && <strong className="workflow-progress-complete">確認項目は入力済みです</strong>}
    </div>

    <div className="workflow-timeline">{result.steps.map((step) => <article key={step.number} className={`workflow-step ${step.status} ${activeStep === step.number ? "active" : ""}`}>
      <button type="button" className="workflow-step-head" onClick={() => setActiveStep(activeStep === step.number ? 0 : step.number)} aria-expanded={activeStep === step.number}>
        <span className="workflow-number">{step.number}</span><span><small>STEP {step.number}</small><strong>{step.title}</strong><em>{step.summary}</em></span><b>{statusLabel[step.status]}</b>
      </button>
      {activeStep === step.number && <div className="workflow-step-body">
        {step.number === 1 && <div className="workflow-fields">
          <label>総Ca <small>mg/dL</small><input type="number" inputMode="decimal" value={input.differential.totalCalcium} onChange={(e) => update("totalCalcium", e.target.value)} /></label>
          <label>Alb <small>g/dL</small><input type="number" inputMode="decimal" value={input.differential.albumin} onChange={(e) => update("albumin", e.target.value)} /></label>
          <label>eGFR <small>mL/min/1.73m²</small><input type="number" inputMode="decimal" value={input.differential.egfr} onChange={(e) => update("egfr", e.target.value)} /></label>
        </div>}
        {step.number === 2 && <div className="workflow-check-grid">{step.items.map((entry) => <CheckButton key={entry.id} {...entry} checked={input.reviewed.includes(entry.id)} onClick={() => toggleList("reviewed", entry.id)} />)}
          {[["consciousness", "意識障害あり"], ["seizure", "けいれんあり"], ["arrhythmia", "不整脈あり"], ["unstable", "循環不全あり"], ["laryngospasm", "喉頭痙攣あり"], ["tetany", "テタニーあり"], ["qtLong", "QT延長あり"], ["rapidCalciumChange", "急速なCa変化"]].map(([id, label]) => <CheckButton key={id} label={label} checked={input.differential.findings.includes(id)} urgent onClick={() => toggleFinding(id)} />)}
        </div>}
        {step.number === 3 && <div className="workflow-fields"><label>イオン化Ca <small>mmol/L</small><input type="number" inputMode="decimal" value={input.differential.ionizedCalcium} onChange={(e) => update("ionizedCalcium", e.target.value)} /></label><div className="workflow-note"><strong>補正と再確認</strong><p>Alb異常、酸塩基異常、臨床像との不一致ではイオン化Caを優先します。総Caだけで真のCa異常を確定しません。</p></div></div>}
        {step.number === 4 && <div className="workflow-branch"><label>PTH<select value={input.differential.pth} onChange={(e) => update("pth", e.target.value as PthInterpretation)}><option value="unmeasured">未測定</option><option value="suppressed">抑制</option><option value="low">低値</option><option value="inappropriatelyNormal">不適切正常</option><option value="high">高値</option></select></label><div><strong>{branch.branch}</strong><p>{branch.causes.join("　／　")}</p></div></div>}
        {step.number === 5 && <div className="workflow-cause-panel"><div className="workflow-selects">
          {([["pthrp", "PTHrP"], ["vitaminD25", "25(OH)D"], ["vitaminD125", "1,25(OH)₂D"], ["phosphorusPattern", "P"], ["magnesiumPattern", "Mg"]] as [keyof DifferentialInput, string][]).map(([key, label]) => <label key={key}>{label}<select value={input.differential[key] as string} onChange={(e) => update(key, e.target.value as never)}>{patterns.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>)}
          <label>尿Ca<select value={input.differential.urineCalciumPattern} onChange={(e) => update("urineCalciumPattern", e.target.value as UrineCalciumPattern)}><option value="unmeasured">未測定</option><option value="low">低値</option><option value="intermediate">中間域</option><option value="high">高値</option></select></label>
        </div><div className="workflow-check-grid compact">{[["anemia", "貧血"], ["bonePain", "骨痛"], ["familyHypercalcemia", "家族性高Ca"], ["ckd", "CKD"], ["parathyroidSurgery", "副甲状腺術後"], ["persistentHypocalcemia", "低Ca遷延"]].map(([id, label]) => <CheckButton key={id} label={label} checked={input.differential.findings.includes(id)} onClick={() => toggleFinding(id)} />)}</div></div>}
        {step.number === 6 && <div className="workflow-check-grid">{[["saline", "生理食塩水"], ["calcitonin", "カルシトニン"], ["bisphosphonate", "ビスホスホネート"], ["denosumab", "デノスマブ"], ["iv-calcium", "低Ca静注"], ["magnesium", "Mg補正"]].map(([id, label]) => <CheckButton key={id} label={label} checked={input.treatmentIds.includes(id)} onClick={() => toggleList("treatmentIds", id)} />)}<CheckButton label="治療方針を確認" checked={input.treatmentStarted} urgent={result.redFlag} onClick={() => setInput((current) => ({ ...current, treatmentStarted: !current.treatmentStarted }))} /></div>}
        {step.number === 7 && <><div className="workflow-monitor-list">{result.monitoring.map((entry) => <article key={entry.intervention}><strong>{entry.intervention}</strong><span>{entry.timing}</span><p><b>確認項目：</b>{entry.tests.join("・")}</p>{entry.cautions.length > 0 && <p><b>注意：</b>{entry.cautions.join("・")}</p>}<small>頻度調整：{entry.adjustBy.join("・")}</small></article>)}</div><CheckButton label="再検査計画を設定" checked={input.monitoringPlanned} onClick={() => setInput((current) => ({ ...current, monitoringPlanned: !current.monitoringPlanned }))} /><p className="workflow-safety">再検時期は参考です。患者状態、初期値、治療反応、腎機能、投与経路および施設プロトコルに応じて調整してください。</p></>}
        {step.number === 8 && <><div className="workflow-referrals">{result.referrals.map((entry) => <article key={entry.specialty}><strong>{entry.specialty}</strong><span>{consultationLabel[entry.timing]}</span><p>{entry.reason}</p></article>)}</div><CheckButton label="相談先・診療場所を確認" checked={input.referralReviewed} onClick={() => setInput((current) => ({ ...current, referralReviewed: !current.referralReviewed }))} /></>}
      </div>}
    </article>)}</div>

    <section className="workflow-conclusion"><p className="eyebrow">CURRENT ASSESSMENT</p><h3>現時点の病態候補</h3>
      {result.diagnoses.length ? <div className="workflow-diagnoses">{result.diagnoses.map((diagnosis) => <article key={diagnosis.id}>
        <div><span>{tierLabel[diagnosis.tier]}</span><small>優先度：{diagnosis.tier === "primary" ? "高" : diagnosis.tier === "secondary" ? "中" : "判定保留"}</small><h4>{diagnosis.name}</h4></div>
        <section><strong>支持所見</strong>{diagnosis.supports.map((entry) => <p key={entry}>✓ {entry}</p>)}</section>
        <section className={diagnosis.contradictions.length ? "contradiction" : ""}><strong>矛盾所見</strong>{diagnosis.contradictions.length ? diagnosis.contradictions.map((entry) => <p key={entry}>！{entry}</p>) : <p>明らかな矛盾所見は未抽出</p>}</section>
        <section><strong>不足情報・次に確認</strong>{diagnosis.missing.map((entry) => <p key={entry}>□ {entry}</p>)}{diagnosis.nextChecks.slice(0, 3).map((entry) => <p key={entry}>→ {entry}</p>)}</section>
      </article>)}</div> : <p className="workflow-empty">総CaとAlbを入力すると、支持所見・矛盾所見・不足情報付きで候補を表示します。</p>}
    </section>
    {result.missingInformation.length > 0 && <section className="workflow-missing"><strong>不足情報</strong><p>{result.missingInformation.join("・")}</p></section>}
    <section className={`workflow-disposition ${result.careSetting}`}><div><small>診療場所を検討する際の目安</small><strong>{careSettingLabel[result.careSetting]}</strong></div><p>{result.careSettingReason}。最終判断は症状、変化速度、心電図、意識、経口摂取、脱水、腎機能、尿量、併存疾患、治療手段、再検可能性、社会的背景を総合して担当医が行います。</p></section>
    <section className="workflow-print-summary" aria-hidden="true">
      <h3>Workflow確認状況</h3>
      <div>{result.steps.map((step) => <article key={step.number}><strong>{step.number}. {step.title}：{statusLabel[step.status]}</strong><p>{step.summary}</p>{step.items.map((entry) => <span key={entry.id}>{entry.complete ? "✓" : "□"} {entry.label}</span>)}</article>)}</div>
      <h3>病態候補・根拠・不足情報</h3>
      {result.diagnoses.map((diagnosis) => <article key={diagnosis.id}><strong>{tierLabel[diagnosis.tier]}：{diagnosis.name}</strong><p>支持：{diagnosis.supports.join("・")}</p><p>矛盾：{diagnosis.contradictions.join("・") || "明らかな矛盾所見なし"}</p><p>不足：{diagnosis.missing.join("・") || "なし"}</p></article>)}
      <h3>モニタリング・相談</h3>
      {result.monitoring.map((entry) => <p key={entry.intervention}><strong>{entry.intervention}</strong>：{entry.timing}／{entry.tests.join("・")}</p>)}
      {result.referrals.map((entry) => <p key={entry.specialty}><strong>{entry.specialty}</strong>：{consultationLabel[entry.timing]}／{entry.reason}</p>)}
      <p><strong>参考資料区分：</strong>今回提供されたCa診療参考資料／施設基準値・最新添付文書・院内プロトコルの確認が必要</p>
      <p><strong>責任表示：</strong>本表示は診療支援であり、最終判断は担当医が行います。</p>
    </section>
    <div className="workflow-footer-actions"><button type="button" onClick={reset}>新しい症例を開始</button></div>
    <p className="workflow-print-note">PDF保存はブラウザの印刷画面で「PDFに保存」を選択してください。A4縦を基本に、情報を切り捨てず印刷します。本表示は診療支援であり、最終判断は担当医が行います。</p>
  </section>;
}
