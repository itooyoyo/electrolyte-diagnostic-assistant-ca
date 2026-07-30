"use client";

import { useMemo, useState } from "react";
import {
  actionUrgencyLabel, buildActionCenter, createEmptyActionCenterInput,
  formatCauseTreatment, formatDifferential, formatInitialResponse,
} from "@/lib/action-center/actionCenterLogic";
import type { ActionCenterInput, CauseTreatmentPlan, DiagnosticCard } from "@/lib/action-center/types";
import type { DifferentialInput, LabPattern, PthInterpretation } from "@/lib/differentialTypes";
import { validateCalciumInputs, type CalciumInputWarning } from "@/lib/calciumInputValidation";
import { getSymptomPanelState, toggleCalciumSymptomSelection } from "@/lib/calciumSymptomLogic";
import { assessDifferential } from "@/lib/differentialLogic";
import { commonRedFlags, hypercalcemiaSymptomGroups, hypocalcemiaSymptomGroups, symptomLabelMap, type SymptomGroup } from "@/data/calciumSymptoms";
import { buildTodaysPlan } from "@/lib/todaysPlanLogic";
import { TodaysPlan } from "@/components/TodaysPlan";

const urgencyClass = { emergency: "emergency", high: "high", medium: "medium", low: "low", pending: "pending" };
const priorityLabel = { high: "優先度：高", medium: "優先度：中", low: "優先度：低", pending: "判定保留" };
const tierLabel = { primary: "優先して考える病態", exclude: "次に除外すべき病態", needsData: "追加情報が必要な病態" };
const patterns: [LabPattern, string][] = [["unmeasured", "未測定"], ["low", "低値"], ["normal", "正常"], ["high", "高値"]];
const missingGroups = [["tests", "検査"], ["history", "病歴"], ["medications", "薬剤"], ["examination", "身体所見"], ["course", "経過"]] as const;
const linkedFindings = new Set(["weightLoss", "bonePain", "pathologicFracture", "poorAppetite"]);

function InputWarning({ warning }: { warning?: CalciumInputWarning }) {
  if (!warning) return null;
  return <details className={`input-warning ${warning.severity}`}>
    <summary>{warning.short}</summary><p>{warning.detail}</p>
  </details>;
}

function SymptomGroups({ groups, selected, onSelect }: { groups: SymptomGroup[]; selected: string[]; onSelect: (id: string) => void }) {
  return <div className="symptom-category-list">{groups.map((group) =>
    <section key={group.title}><h4>{group.title}</h4><div className="symptom-chip-grid">{group.items.map((item) =>
      <button type="button" key={item.id} className={selected.includes(item.id) ? "selected" : ""} onClick={() => onSelect(item.id)} aria-pressed={selected.includes(item.id)}>{item.label}</button>)}</div></section>)}</div>;
}

function DiagnosticResultCard({ card }: { card: DiagnosticCard }) {
  return <article className={`diagnostic-card priority-${card.priority}`}>
    <header><span>{tierLabel[card.tier]}</span><b>{priorityLabel[card.priority]}</b><h3>{card.name}</h3></header>
    <section className="diagnostic-reason"><strong>この病態を考える理由</strong><p>{card.reason}</p></section>
    <section><strong>支持所見</strong>{card.supports.length ? card.supports.map((item) => <p key={item}>✓ {item}</p>) : <p>入力情報不足</p>}</section>
    <details><summary>矛盾所見・不足情報・次に確認</summary>
      <div className="diagnostic-detail-grid">
        <section className="diagnostic-contradictions"><strong>矛盾所見</strong>{card.contradictions.length ? card.contradictions.map((item) => <p key={item}>！{item}</p>) : <p>現時点で明らかな矛盾所見はありません。</p>}</section>
        <section><strong>不足情報</strong>{missingGroups.map(([key, label]) => card.missing[key].length > 0 && <div key={key}><b>{label}：</b>{card.missing[key].map((item) => <p key={item}>□ {item}</p>)}</div>)}</section>
        <section><strong>次に確認</strong>{card.nextChecks.map((item) => <p key={item}>→ {item}</p>)}</section>
      </div>
      {card.caution && <p className="diagnostic-caution">注意：{card.caution}</p>}
    </details>
  </article>;
}

function PlanItems({ items, marker = "→" }: { items: string[]; marker?: string }) {
  return items.length ? items.map((item) => <p key={item}>{marker} {item}</p>) : <p>現時点で該当なし</p>;
}

function CausePlanCard({ plan }: { plan: CauseTreatmentPlan }) {
  return <article className="cause-plan-card">
    <header><h3>{plan.diagnosisName}</h3><p>{plan.treatmentPosition}</p></header>
    <div className="cause-plan-core">
      <section><strong>この病態での治療の軸</strong><PlanItems items={plan.definitiveTreatment} /></section>
      <section><strong>根治治療</strong><PlanItems items={plan.treatment} /></section>
      <section><strong>この症例で検討する理由</strong><PlanItems items={plan.rationale} /></section>
      <section><strong>専門治療へつなぐ判断</strong><PlanItems items={plan.specialistTransition} /></section>
    </div>
    <aside className="specialist-consult"><strong>何を判断するための相談か</strong><PlanItems items={plan.consultation} /></aside>
    <p className="diagnostic-caution">注意：{plan.caution}</p>
  </article>;
}

function CausePlanDetails({ plan }: { plan: CauseTreatmentPlan }) {
  return <article className="cause-plan-card treatment-detail-card">
    <header><h3>{plan.diagnosisName}</h3><p>薬剤・手術・監視の詳細情報です。Red Flag／緊急対応を完了または並行評価したうえで参照してください。</p></header>
    <section><strong>薬剤情報</strong>{plan.medications.length
        ? plan.medications.map((medication) => <details className="medication-pathway" key={medication.id}>
          <summary>{medication.name}<small>{medication.role}</small></summary>
          <div className="medication-pathway-body">
            <section><b>検討条件</b><PlanItems items={medication.whenToConsider} marker="□" /></section>
            {medication.referenceDose && <section className="dose-reference"><b>添付文書上の参考用量</b><PlanItems items={medication.referenceDose} /></section>}
            <section><b>開始前確認</b><PlanItems items={medication.before} marker="□" /></section>
            <section><b>モニタリング</b><PlanItems items={medication.monitoring} marker="□" /></section>
            <section><b>変更・中止</b><PlanItems items={medication.changeOrStop} /></section>
            <section className="medication-cautions"><b>注意事項</b><PlanItems items={medication.cautions} marker="！" /></section>
            <p className="source-label">出典区分：{medication.source}</p>
          </div>
        </details>)
        : <p>入力情報からroutineに提示する薬物候補はありません。根治治療・追加評価を先に検討します。</p>}</section>
    <details className="cause-plan-details">
      <summary>手術・開始前確認・モニタリング・治療目標を表示</summary>
      <div className="cause-plan-detail-grid">
        <section><strong>開始前に確認</strong><PlanItems items={plan.beforeTreatment} marker="□" /></section>
        <section><strong>治療中のモニタリング</strong><PlanItems items={plan.monitoring} marker="□" /></section>
        <section><strong>治療目標</strong><PlanItems items={plan.goals} /></section>
        <section><strong>変更・中止を考える条件</strong><PlanItems items={plan.changeOrStop} marker="！" /></section>
        <section><strong>手術・専門治療へ移行する条件</strong><PlanItems items={plan.specialistTransition} /></section>
        <section><strong>追加検査</strong><PlanItems items={plan.additionalTests} marker="□" /></section>
      </div>
    </details>
    <p className="source-label">出典区分：{plan.sources.join("／")}</p>
  </article>;
}

export function ActionCenter() {
  const [input, setInput] = useState<ActionCenterInput>(createEmptyActionCenterInput);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [showAllDiagnoses, setShowAllDiagnoses] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const [confirmNoSymptoms, setConfirmNoSymptoms] = useState(false);
  const [panelPreference, setPanelPreference] = useState<{ mode: string; hyper: boolean; hypo: boolean } | null>(null);
  const result = useMemo(() => buildActionCenter(input), [input]);
  const todaysPlan = useMemo(() => buildTodaysPlan(result), [result]);
  const validationWarnings = useMemo(() => validateCalciumInputs(input.differential, input), [input]);
  const assessment = useMemo(() => assessDifferential(input.differential), [input.differential]);
  const panelMode = validationWarnings.some((warning) => warning.field === "calciumConsistency") ? "discordant" : assessment.status ?? "pending";
  const defaults = getSymptomPanelState(
    panelMode === "discordant" ? assessment.status ?? "pending" : panelMode,
    panelMode === "discordant",
  );
  const defaultHyperOpen = defaults.hyperOpen;
  const defaultHypoOpen = defaults.hypoOpen;
  const hyperOpen = panelPreference?.mode === panelMode ? panelPreference.hyper : defaultHyperOpen;
  const hypoOpen = panelPreference?.mode === panelMode ? panelPreference.hypo : defaultHypoOpen;
  const selectedSymptoms = input.symptoms.filter((id) => id !== "noSymptoms").map((id) => symptomLabelMap.get(id) ?? id);
  const warningFor = (field: CalciumInputWarning["field"]) => validationWarnings.find((warning) => warning.field === field);
  const update = <K extends keyof DifferentialInput>(key: K, value: DifferentialInput[K]) =>
    setInput((current) => ({ ...current, differential: { ...current.differential, [key]: value } }));
  const updateExtra = (key: "hemoglobin" | "agRatio" | "cccr" | "pthValue" | "postoperativeDay", value: string) => setInput((current) => ({ ...current, [key]: value }));
  const toggle = (key: "symptoms" | "contexts", id: string) => setInput((current) => ({
    ...current, [key]: current[key].includes(id) ? current[key].filter((item) => item !== id) : [...current[key], id],
  }));
  const toggleSymptom = (id: string) => {
    const preview = toggleCalciumSymptomSelection(input.symptoms, id);
    if (preview.needsConfirmation) {
      setConfirmNoSymptoms(true);
      return;
    }
    setConfirmNoSymptoms(false);
    setInput((current) => {
      const selected = current.symptoms.includes(id);
      const symptoms = toggleCalciumSymptomSelection(current.symptoms, id).symptoms;
      const findings = linkedFindings.has(id)
        ? selected ? current.differential.findings.filter((item) => item !== id) : [...current.differential.findings.filter((item) => item !== id), id]
        : current.differential.findings;
      const contexts = id === "dehydration"
        ? selected ? current.contexts.filter((item) => item !== id) : [...current.contexts.filter((item) => item !== id), id]
        : current.contexts;
      return { ...current, symptoms, contexts, differential: { ...current.differential, findings } };
    });
  };
  const confirmSymptomFree = () => {
    setInput((current) => ({ ...current, symptoms: ["noSymptoms"], contexts: current.contexts.filter((item) => item !== "dehydration"), differential: { ...current.differential, findings: current.differential.findings.filter((item) => !linkedFindings.has(item)) } }));
    setConfirmNoSymptoms(false);
  };
  const toggleFinding = (id: string) => update("findings", input.differential.findings.includes(id)
    ? input.differential.findings.filter((item) => item !== id) : [...input.differential.findings, id]);
  const toggleComplete = (id: string) => setInput((current) => ({
    ...current, completed: current.completed.includes(id) ? current.completed.filter((item) => item !== id) : [...current.completed, id],
  }));
  const copyText = async (kind: "differential" | "initial" | "cause") => {
    const text = kind === "differential" ? formatDifferential(result) : kind === "initial" ? formatInitialResponse(result) : formatCauseTreatment(result);
    await navigator.clipboard.writeText(text);
    setCopied(kind);
    window.setTimeout(() => setCopied(""), 1600);
  };
  const reset = () => {
    setInput(createEmptyActionCenterInput()); setCopied(""); setDetailsOpen(false); setShowAllDiagnoses(false); setActionsOpen(false); setConfirmNoSymptoms(false); setPanelPreference(null);
  };
  const print = () => {
    document.body.dataset.printTarget = "action-center"; window.print();
    window.setTimeout(() => delete document.body.dataset.printTarget, 0);
  };
  const visibleDiagnoses = showAllDiagnoses ? result.diagnoses : result.diagnoses.slice(0, 3);

  return <div className="unified-clinical-flow">
    <nav className="clinical-section-nav" aria-label="診療支援セクション">
      <a href="#initial-response">① Red Flag／緊急対応</a><a href="#differential-diagnosis">② 鑑別診断</a>
      <a href="#cause-treatment">③ 原因別治療方針</a><a href="#specialist-treatment-details">④ 薬剤・手術詳細</a>
    </nav>

    <section id="case-input" className="case-input-section" aria-labelledby="case-input-title">
      <header><p className="eyebrow">CALCIUM ASSESSMENT</p><h2 id="case-input-title">Ca異常の確認</h2><p>ここで症例情報を一度だけ入力します。まず総Ca、Albまたはイオン化Ca、症状を確認してください。</p></header>
      <div className="case-input-card">
        <h3>基本入力</h3>
        <div className="case-basic-grid">
          {([["totalCalcium", "総Ca", "mg/dL"], ["albumin", "Alb", "g/dL"], ["ionizedCalcium", "イオン化Ca", "mmol/L"], ["phosphorus", "P", "mg/dL"], ["magnesium", "Mg", "mg/dL"], ["creatinine", "Cr", "mg/dL"], ["egfr", "eGFR", "mL/min/1.73m²"]] as [keyof DifferentialInput, string, string][]).map(([key, label, unit]) =>
            <label key={key}><span>{label}<small>{unit}</small></span><input name={`action-${key}`} aria-label={`${label} ${unit}`} type="number" inputMode="decimal" value={input.differential[key] as string} onChange={(e) => update(key, e.target.value as never)} /><InputWarning warning={warningFor(key as CalciumInputWarning["field"])} /></label>)}
          <label><span>PTH<small>病態分類</small></span><select name="action-pth" aria-label="PTH" value={input.differential.pth} onChange={(e) => update("pth", e.target.value as PthInterpretation)}><option value="unmeasured">未測定</option><option value="suppressed">抑制</option><option value="low">低値</option><option value="inappropriatelyNormal">不適切正常</option><option value="high">高値</option></select></label>
        </div>
        <section className="symptom-selector" aria-labelledby="symptom-selector-title">
          <div className="symptom-selector-head"><h3 id="symptom-selector-title">症状・Red Flag</h3><button type="button" className={input.symptoms.includes("noSymptoms") ? "selected" : ""} onClick={() => toggleSymptom("noSymptoms")} aria-pressed={input.symptoms.includes("noSymptoms")}>症状なし</button></div>
          {confirmNoSymptoms && <div className="symptom-confirm" role="alert"><p>選択中の症状を解除して「症状なし」にしますか？</p><button type="button" onClick={confirmSymptomFree}>症状を解除して選択</button><button type="button" onClick={() => setConfirmNoSymptoms(false)}>キャンセル</button></div>}
          {selectedSymptoms.length > 0 && <p className="selected-symptoms"><strong>選択中：</strong>{selectedSymptoms.join("、")}</p>}
          <div className="common-red-flags"><h4>共通Red Flag・重症所見</h4><div className="symptom-chip-grid">{commonRedFlags.map((item) => <button type="button" key={item.id} className={input.symptoms.includes(item.id) ? "selected" : ""} onClick={() => toggleSymptom(item.id)} aria-pressed={input.symptoms.includes(item.id)}>{item.label}</button>)}</div></div>
          {panelMode === "discordant" && <p className="calcium-discordance">Ca指標が整合しないため、症状とイオン化Caを含めて再確認してください。</p>}
          <details className="symptom-accordion hyper" open={hyperOpen} onToggle={(event) => setPanelPreference({ mode: panelMode, hyper: event.currentTarget.open, hypo: hypoOpen })}>
            <summary>高Caでみられる症状・所見</summary><SymptomGroups groups={hypercalcemiaSymptomGroups} selected={input.symptoms} onSelect={toggleSymptom} />
            <div className="symptom-pearl"><strong>高Caの心電図Pearl</strong><p>高CaではQT短縮を認めることがありますが、目立たない場合もあります。心電図所見のみで高Caを除外しないでください。</p></div>
          </details>
          <details className="symptom-accordion hypo" open={hypoOpen} onToggle={(event) => setPanelPreference({ mode: panelMode, hyper: hyperOpen, hypo: event.currentTarget.open })}>
            <summary>低Caでみられる症状・所見</summary><SymptomGroups groups={hypocalcemiaSymptomGroups} selected={input.symptoms} onSelect={toggleSymptom} />
            <div className="finding-howto"><details><summary>Chvostek徴候：所見の取り方</summary><p>耳前部付近の顔面神経走行部を軽く叩打した際に、同側の顔面筋収縮が誘発される所見です。陽性でも低Caに特異的ではなく、陰性でも低Caを除外できません。</p></details><details><summary>Trousseau徴候：所見の取り方</summary><p>上腕に血圧計カフを装着し、収縮期血圧を超える圧で約3分維持した際に、手関節・MCP関節の屈曲など助産婦手位が誘発される所見です。患者安全に配慮し、静脈路や上肢病変等がある場合は無理に行わず、単独で低Caを確定しません。</p></details></div>
            <div className="symptom-pearl"><strong>低Caの心電図Pearl</strong><p>低CaではQT延長を認めることがあります。重症例では不整脈、心収縮力低下、心不全等に注意してください。</p></div>
          </details>
        </section>
        <details className="correction-formula-note"><summary>補正Caの計算根拠と注意</summary><p>本アプリでは 総Ca + 0.8 × (4 − Alb) を参考式として使用します。</p><p>補正式は推定値です。Alb異常、酸塩基異常、重症患者、進行CKD、異常蛋白血症などではイオン化Caを優先してください。補正式には資料間・施設間で差異があります。</p></details>
        <button type="button" className="detail-input-toggle" onClick={() => setDetailsOpen(!detailsOpen)} aria-expanded={detailsOpen}>詳細入力 {detailsOpen ? "を閉じる" : "を開く"}</button>
        {detailsOpen && <div className="case-detail-panel">
          <div className="case-basic-grid">
            {([["alp", "ALP", "U/L"], ["totalProtein", "総蛋白", "g/dL"], ["ldhPattern", "LDH判定", ""], ["pthrp", "PTHrP", ""], ["vitaminD25", "25(OH)D", ""], ["vitaminD125", "1,25(OH)₂D", ""], ["phosphorusPattern", "P判定", ""], ["magnesiumPattern", "Mg判定", ""], ["alpPattern", "ALP判定", ""], ["totalProteinPattern", "総蛋白判定", ""], ["agRatioPattern", "A/G比判定", ""], ["urineCalciumPattern", "尿Ca判定", ""]] as [keyof DifferentialInput, string, string][]).map(([key, label, unit]) => {
              const isNumeric = ["alp", "totalProtein"].includes(key);
              return <label key={key}><span>{label}<small>{unit}</small></span>{isNumeric
                ? <><input name={`action-${key}`} aria-label={label} type="number" inputMode="decimal" value={input.differential[key] as string} onChange={(e) => update(key, e.target.value as never)} /><InputWarning warning={warningFor(key as CalciumInputWarning["field"])} /></>
                : <select name={`action-${key}`} aria-label={label} value={input.differential[key] as string} onChange={(e) => update(key, e.target.value as never)}>{key === "urineCalciumPattern" && <option value="intermediate">中間域</option>}{patterns.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>}</label>;
            })}
            {([["urineCalcium", "尿Ca", "mg/dL"], ["urineCreatinine", "尿Cr", "mg/dL"]] as [keyof DifferentialInput,string,string][]).map(([key,label,unit]) => <label key={key}><span>{label}<small>{unit}</small></span><input name={`action-${key}`} aria-label={label} type="number" inputMode="decimal" value={input.differential[key] as string} onChange={(e) => update(key,e.target.value as never)} /><InputWarning warning={warningFor(key as CalciumInputWarning["field"])} /></label>)}
            {[["pthValue", "PTH実測値", "pg/mL"], ["hemoglobin", "Hb", "g/dL"], ["agRatio", "A/G比", ""], ["cccr", "CCCR", ""], ["postoperativeDay", "術後日数", "日"]].map(([key,label,unit]) => <label key={key}><span>{label}<small>{unit}</small></span><input name={`action-${key}`} aria-label={label} type="number" inputMode="decimal" value={input[key as "hemoglobin" | "agRatio" | "cccr" | "pthValue" | "postoperativeDay"]} onChange={(e) => updateExtra(key as "hemoglobin" | "agRatio" | "cccr" | "pthValue" | "postoperativeDay", e.target.value)} />{["pthValue","hemoglobin","cccr"].includes(key) && <InputWarning warning={warningFor(key as CalciumInputWarning["field"])} />}</label>)}
          </div>
          <fieldset className="case-symptoms"><legend>病歴・薬剤・関連所見</legend>
            {[["proteinuria","蛋白尿","context"],["familyHypercalcemia","家族性高Ca","finding"],["ckd","CKD","finding"],["parathyroidSurgery","副甲状腺術後","finding"],["anemia","貧血","finding"],["knownMalignancy","悪性腫瘍歴","finding"],["persistentHypocalcemia","Ca補充反応不良","finding"],["lithium","リチウム","finding"],["thiazide","サイアザイド","finding"],["vitaminD","VitD／サプリメント","finding"],["activeVitaminD","活性型VitD","finding"],["denosumab","デノスマブ","finding"],["ppi","PPI","finding"],["kidneyStone","腎結石","finding"],["nephrocalcinosis","腎石灰化","finding"],["osteoporosis","骨密度低下","finding"],["vertebralFracture","椎体骨折","finding"],["fragilityFracture","脆弱性骨折","finding"],["difficultFollowup","長期フォロー困難","finding"],["wantsSurgery","根治手術を希望","finding"],["surgeryInfeasible","手術不能","finding"],["postoperativeRecurrence","術後再発PHPT","finding"],["neckMassRapidGrowth","急速増大する頸部腫瘤","finding"],["invasiveNeckFinding","周囲浸潤疑い","finding"],["recurrentLaryngealPalsy","反回神経麻痺","finding"],["markedPthElevation","著明なPTH高値","finding"],["pregnancy","妊娠／妊娠可能性","finding"]].map(([id,label,type]) => {
              const selected = type === "context" ? input.contexts.includes(id) : input.differential.findings.includes(id);
              return <button type="button" key={id} className={selected ? "selected" : ""} onClick={() => type === "context" ? toggle("contexts", id) : toggleFinding(id)} aria-pressed={selected}>{label}</button>;
            })}
          </fieldset>
        </div>}
      </div>
    </section>

    <section id="initial-response" className={`action-center ${result.redFlag ? "has-red-flag" : ""}`} aria-labelledby="initial-response-title">
      <header className="action-center-head"><div><p className="eyebrow">RED FLAG / INITIAL RESPONSE</p><h2 id="initial-response-title">Red Flag／現在の重症度から考える初期対応</h2><p>原因やPTH結果を待たず、Ca値・症状・心電図・腎機能から今行うべき対応を最優先で整理します。</p></div><span className={`action-overall ${urgencyClass[result.urgency]}`}>緊急度：{actionUrgencyLabel(result.urgency)}</span></header>
      {result.redFlag && <div className="action-emergency" role="alert"><strong>緊急対応を最優先</strong><p>{result.redFlagReasons.join("・")}。入力より患者評価を優先し、原因疾患やPTH結果が未確定でも初期対応を開始・検討してください。</p></div>}
      {result.summary.length ? <section className="compact-action-summary"><h3>{result.redFlag ? "今すぐ確認・検討" : "初期対応"}</h3><ol>{result.summary.slice(0, 5).map((item) => <li key={item.id}><b>{actionUrgencyLabel(item.urgency)}</b>{item.label}</li>)}</ol></section> : <p className="action-empty">症例入力後に、重症度に応じた初期対応を表示します。</p>}
      {!result.redFlag && result.diagnoses.length > 0 && result.actions.every((item) => item.category !== "emergencyTreatment") && <p className="stable-message">現時点で緊急治療を要する所見はありません。</p>}
      <button type="button" className="action-accordion" onClick={() => setActionsOpen(!actionsOpen)} aria-expanded={actionsOpen}>対応の詳細 {actionsOpen ? "を閉じる" : "を開く"}</button>
      {actionsOpen && <div className="action-center-body">
        {result.missing.length > 0 && <section className="action-missing"><strong>情報不足</strong><p>{result.missing.join("・")}</p></section>}
        <section className="action-list"><h3>初期対応</h3>{result.actions.filter((item) => ["safety","redFlag","assessment","emergencyTreatment","requiredTest","monitoring"].includes(item.category)).map((item) => <label key={item.id} className={`action-item ${urgencyClass[item.urgency]}`}><input type="checkbox" checked={input.completed.includes(item.id)} onChange={() => toggleComplete(item.id)} /><span><b>{actionUrgencyLabel(item.urgency)}</b><strong>{item.label}</strong>{item.detail && <small>{item.detail}</small>}</span></label>)}</section>
        <div className="action-detail-grid"><section><h3>治療開始前確認</h3>{result.pretreatment.length ? result.pretreatment.map((item) => <p key={item}>□ {item}</p>) : <p>現在は該当なし</p>}</section><section><h3>治療開始後モニタリング</h3>{result.monitoring.length ? result.monitoring.map((item) => <p key={item}>□ {item}</p>) : <p>現在は該当なし</p>}</section></div>
        {result.cautions.length > 0 && <section className="action-cautions"><h3>重要な注意</h3>{result.cautions.map((item) => <p key={item}>！{item}</p>)}</section>}
      </div>}
      <p className={`action-character-message ${result.redFlag ? "serious" : ""}`}>{result.characterMessage}</p>
      <p className="action-check-note">チェックは確認用であり、診療記録を代替しません。治療は施設プロトコル、最新添付文書、採用製剤、腎機能等を確認して検討してください。</p>
      <div className="section-copy-actions"><button type="button" onClick={() => copyText("initial")}>初期対応をコピー</button><button type="button" onClick={print}>印刷</button><button type="button" onClick={reset}>新しい症例を開始</button>{copied === "initial" && <span role="status">コピーしました</span>}</div>
    </section>

    <section id="differential-diagnosis" className="differential-results" aria-labelledby="differential-title">
      <header><p className="eyebrow">DIFFERENTIAL DIAGNOSIS</p><h2 id="differential-title">鑑別診断</h2><p>入力された情報から、優先して考える病態、次に除外すべき病態、追加情報が必要な病態を整理します。確定診断ではありません。</p></header>
      {validationWarnings.length > 0 && <aside className="validation-summary" role="status"><strong>入力値に確認が必要な項目があります</strong><p>{validationWarnings.map((warning) => warning.short).join("／")}</p></aside>}
      {visibleDiagnoses.length ? <div className="diagnostic-card-list">{visibleDiagnoses.map((card) => <DiagnosticResultCard key={card.id} card={card} />)}</div> : <p className="diagnostic-empty">総CaとAlbを入力すると、理由・支持所見・矛盾所見・不足情報を含む鑑別を表示します。</p>}
      {result.diagnoses.length > 3 && <button type="button" className="show-more-diagnoses" onClick={() => setShowAllDiagnoses(!showAllDiagnoses)} aria-expanded={showAllDiagnoses}>{showAllDiagnoses ? "その他の鑑別を閉じる" : `その他の鑑別を表示（${result.diagnoses.length - 3}件）`}</button>}
      <div className="section-copy-actions"><button type="button" onClick={() => copyText("differential")}>鑑別結果をコピー</button>{copied === "differential" && <span role="status">コピーしました</span>}</div>
    </section>

    <TodaysPlan plan={todaysPlan} />

    <section id="cause-treatment" className="cause-treatment-section" aria-labelledby="cause-treatment-title">
      <header><p className="eyebrow">CAUSE-SPECIFIC PLAN</p><h2 id="cause-treatment-title">原因別治療方針</h2><p>優先鑑別から、今後の治療、追加検査、専門科紹介、フォローを整理します。処方は自動決定しません。</p></header>
      {result.causePlans.length ? <div className="cause-plan-list">{result.causePlans.map((plan) => <CausePlanCard key={plan.diagnosisId} plan={plan} />)}</div> : <p className="diagnostic-empty">鑑別診断が表示されると、病態別の治療方針と追加検査を表示します。</p>}
      <div className="section-copy-actions"><button type="button" onClick={() => copyText("cause")}>原因別治療をコピー</button>{copied === "cause" && <span role="status">コピーしました</span>}</div>
    </section>

    <section id="specialist-treatment-details" className="cause-treatment-section treatment-details-section" aria-labelledby="specialist-treatment-details-title">
      <header><p className="eyebrow">DETAILED TREATMENT INFORMATION</p><h2 id="specialist-treatment-details-title">詳細な薬剤・手術情報</h2><p>緊急対応、鑑別、原因別治療方針を確認した後に参照する詳細情報です。処方や術式を自動決定しません。</p></header>
      {result.causePlans.length ? <div className="cause-plan-list">{result.causePlans.map((plan) => <CausePlanDetails key={plan.diagnosisId} plan={plan} />)}</div> : <p className="diagnostic-empty">鑑別診断が表示されると、薬剤・手術・監視の詳細を表示します。</p>}
    </section>
  </div>;
}
