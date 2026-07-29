"use client";

import { useMemo, useState } from "react";
import {
  actionUrgencyLabel, buildActionCenter, createEmptyActionCenterInput,
  formatActions, formatClinicalNote, formatDifferential,
} from "@/lib/action-center/actionCenterLogic";
import type { ActionCenterInput, DiagnosticCard } from "@/lib/action-center/types";
import type { DifferentialInput, LabPattern, PthInterpretation } from "@/lib/differentialTypes";

const urgencyClass = { emergency: "emergency", high: "high", medium: "medium", low: "low", pending: "pending" };
const priorityLabel = { high: "優先度：高", medium: "優先度：中", low: "優先度：低", pending: "判定保留" };
const tierLabel = { primary: "優先して考える病態", exclude: "次に除外すべき病態", needsData: "追加情報が必要な病態" };
const patterns: [LabPattern, string][] = [["unmeasured", "未測定"], ["low", "低値"], ["normal", "正常"], ["high", "高値"]];
const missingGroups = [["tests", "検査"], ["history", "病歴"], ["medications", "薬剤"], ["examination", "身体所見"], ["course", "経過"]] as const;

function DiagnosticResultCard({ card }: { card: DiagnosticCard }) {
  return <article className={`diagnostic-card priority-${card.priority}`}>
    <header><span>{tierLabel[card.tier]}</span><b>{priorityLabel[card.priority]}</b><h3>{card.name}</h3></header>
    <section className="diagnostic-reason"><strong>この病態を考える理由</strong><p>{card.reason}</p></section>
    <section><strong>支持所見</strong>{card.supports.slice(0, 4).map((item) => <p key={item}>✓ {item}</p>) || <p>入力情報不足</p>}</section>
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

export function ActionCenter() {
  const [input, setInput] = useState<ActionCenterInput>(createEmptyActionCenterInput);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [showAllDiagnoses, setShowAllDiagnoses] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const result = useMemo(() => buildActionCenter(input), [input]);
  const update = <K extends keyof DifferentialInput>(key: K, value: DifferentialInput[K]) =>
    setInput((current) => ({ ...current, differential: { ...current.differential, [key]: value } }));
  const updateExtra = (key: "hemoglobin" | "agRatio" | "cccr", value: string) => setInput((current) => ({ ...current, [key]: value }));
  const toggle = (key: "symptoms" | "contexts", id: string) => setInput((current) => ({
    ...current, [key]: current[key].includes(id) ? current[key].filter((item) => item !== id) : [...current[key], id],
  }));
  const toggleFinding = (id: string) => update("findings", input.differential.findings.includes(id)
    ? input.differential.findings.filter((item) => item !== id) : [...input.differential.findings, id]);
  const toggleComplete = (id: string) => setInput((current) => ({
    ...current, completed: current.completed.includes(id) ? current.completed.filter((item) => item !== id) : [...current.completed, id],
  }));
  const copyText = async (kind: "differential" | "actions" | "note") => {
    const text = kind === "differential" ? formatDifferential(result) : kind === "actions" ? formatActions(result, "all", input.completed) : formatClinicalNote(result);
    await navigator.clipboard.writeText(text);
    setCopied(kind);
    window.setTimeout(() => setCopied(""), 1600);
  };
  const reset = () => {
    setInput(createEmptyActionCenterInput()); setCopied(""); setDetailsOpen(false); setShowAllDiagnoses(false); setActionsOpen(false);
  };
  const print = () => {
    document.body.dataset.printTarget = "action-center"; window.print();
    window.setTimeout(() => delete document.body.dataset.printTarget, 0);
  };
  const visibleDiagnoses = showAllDiagnoses ? result.diagnoses : result.diagnoses.slice(0, 3);

  return <div className="unified-clinical-flow">
    <nav className="clinical-section-nav" aria-label="診療支援セクション">
      <a href="#case-input">1 症例入力</a><a href="#differential-diagnosis">2 鑑別診断</a>
      <a href="#urgent-treatment">3 緊急対応・治療</a><a href="#treatment-guide">4 詳細ガイド</a>
    </nav>

    <section id="case-input" className="case-input-section" aria-labelledby="case-input-title">
      <header><p className="eyebrow">CASE INPUT</p><h2 id="case-input-title">症例入力</h2><p>まず総Ca、Albまたはイオン化Ca、症状を入力してください。不明な情報は未入力のまま進められます。</p></header>
      <div className="case-input-card">
        <h3>基本入力</h3>
        <div className="case-basic-grid">
          {([["totalCalcium", "総Ca", "mg/dL"], ["albumin", "Alb", "g/dL"], ["ionizedCalcium", "イオン化Ca", "mmol/L"], ["phosphorus", "P", "mg/dL"], ["magnesium", "Mg", "mg/dL"], ["creatinine", "Cr", "mg/dL"], ["egfr", "eGFR", "mL/min/1.73m²"]] as [keyof DifferentialInput, string, string][]).map(([key, label, unit]) =>
            <label key={key}><span>{label}<small>{unit}</small></span><input name={`action-${key}`} aria-label={`${label} ${unit}`} type="number" inputMode="decimal" value={input.differential[key] as string} onChange={(e) => update(key, e.target.value as never)} /></label>)}
          <label><span>PTH<small>病態分類</small></span><select name="action-pth" aria-label="PTH" value={input.differential.pth} onChange={(e) => update("pth", e.target.value as PthInterpretation)}><option value="unmeasured">未測定</option><option value="suppressed">抑制</option><option value="low">低値</option><option value="inappropriatelyNormal">不適切正常</option><option value="high">高値</option></select></label>
        </div>
        <fieldset className="case-symptoms"><legend>症状・Red Flag</legend>
          {[["consciousness","意識障害"],["tetany","テタニー"],["seizure","けいれん"],["qtLong","QT延長"],["oliguria","乏尿"]].map(([id,label]) => <button type="button" key={id} className={input.symptoms.includes(id) ? "selected" : ""} onClick={() => toggle("symptoms", id)} aria-pressed={input.symptoms.includes(id)}>{label}</button>)}
        </fieldset>
        <button type="button" className="detail-input-toggle" onClick={() => setDetailsOpen(!detailsOpen)} aria-expanded={detailsOpen}>詳細入力 {detailsOpen ? "を閉じる" : "を開く"}</button>
        {detailsOpen && <div className="case-detail-panel">
          <div className="case-basic-grid">
            {([["alp", "ALP", "U/L"], ["totalProtein", "総蛋白", "g/dL"], ["ldhPattern", "LDH判定", ""], ["pthrp", "PTHrP", ""], ["vitaminD25", "25(OH)D", ""], ["vitaminD125", "1,25(OH)₂D", ""], ["phosphorusPattern", "P判定", ""], ["magnesiumPattern", "Mg判定", ""], ["alpPattern", "ALP判定", ""], ["totalProteinPattern", "総蛋白判定", ""], ["agRatioPattern", "A/G比判定", ""], ["urineCalciumPattern", "尿Ca判定", ""]] as [keyof DifferentialInput, string, string][]).map(([key, label, unit]) => {
              const isNumeric = ["alp", "totalProtein"].includes(key);
              return <label key={key}><span>{label}<small>{unit}</small></span>{isNumeric
                ? <input name={`action-${key}`} aria-label={label} type="number" inputMode="decimal" value={input.differential[key] as string} onChange={(e) => update(key, e.target.value as never)} />
                : <select name={`action-${key}`} aria-label={label} value={input.differential[key] as string} onChange={(e) => update(key, e.target.value as never)}>{key === "urineCalciumPattern" && <option value="intermediate">中間域</option>}{patterns.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>}</label>;
            })}
            {[["hemoglobin", "Hb", "g/dL"], ["agRatio", "A/G比", ""], ["cccr", "CCCR", ""]].map(([key,label,unit]) => <label key={key}><span>{label}<small>{unit}</small></span><input name={`action-${key}`} aria-label={label} type="number" inputMode="decimal" value={input[key as "hemoglobin" | "agRatio" | "cccr"]} onChange={(e) => updateExtra(key as "hemoglobin" | "agRatio" | "cccr", e.target.value)} /></label>)}
          </div>
          <fieldset className="case-symptoms"><legend>病歴・薬剤・関連所見</legend>
            {[["dehydration","脱水","context"],["proteinuria","蛋白尿","context"],["familyHypercalcemia","家族性高Ca","finding"],["ckd","CKD","finding"],["parathyroidSurgery","副甲状腺術後","finding"],["bonePain","骨痛","finding"],["anemia","貧血","finding"],["weightLoss","体重減少","finding"],["persistentHypocalcemia","Ca補充反応不良","finding"],["denosumab","デノスマブ","finding"],["ppi","PPI","finding"]].map(([id,label,type]) => {
              const selected = type === "context" ? input.contexts.includes(id) : input.differential.findings.includes(id);
              return <button type="button" key={id} className={selected ? "selected" : ""} onClick={() => type === "context" ? toggle("contexts", id) : toggleFinding(id)} aria-pressed={selected}>{label}</button>;
            })}
          </fieldset>
        </div>}
      </div>
    </section>

    <section id="differential-diagnosis" className="differential-results" aria-labelledby="differential-title">
      <header><p className="eyebrow">DIFFERENTIAL DIAGNOSIS</p><h2 id="differential-title">鑑別診断</h2><p>入力された情報から、優先して考える病態、次に除外すべき病態、追加情報が必要な病態を整理します。確定診断ではありません。</p></header>
      {visibleDiagnoses.length ? <div className="diagnostic-card-list">{visibleDiagnoses.map((card) => <DiagnosticResultCard key={card.id} card={card} />)}</div> : <p className="diagnostic-empty">総CaとAlbを入力すると、理由・支持所見・矛盾所見・不足情報を含む鑑別を表示します。</p>}
      {result.diagnoses.length > 3 && <button type="button" className="show-more-diagnoses" onClick={() => setShowAllDiagnoses(!showAllDiagnoses)} aria-expanded={showAllDiagnoses}>{showAllDiagnoses ? "その他の鑑別を閉じる" : `その他の鑑別を表示（${result.diagnoses.length - 3}件）`}</button>}
      <div className="section-copy-actions"><button type="button" onClick={() => copyText("differential")}>鑑別結果をコピー</button><button type="button" onClick={() => copyText("note")}>診療録用要約をコピー</button>{(copied === "differential" || copied === "note") && <span role="status">コピーしました</span>}</div>
    </section>

    <section id="urgent-treatment" className={`action-center ${result.redFlag ? "has-red-flag" : ""}`} aria-labelledby="urgent-treatment-title">
      <header className="action-center-head"><div><p className="eyebrow">URGENT CARE & TREATMENT</p><h2 id="urgent-treatment-title">緊急対応・治療提案</h2><p>鑑別とは分けて、今この時点で確認・検討する行動を安全性の高い順に整理します。</p></div><span className={`action-overall ${urgencyClass[result.urgency]}`}>緊急度：{actionUrgencyLabel(result.urgency)}</span></header>
      {result.redFlag && <div className="action-emergency" role="alert"><strong>緊急対応を優先</strong><p>{result.redFlagReasons.join("・")}。入力より患者評価を優先し、原因確定やPTH結果を待たず初期対応を検討してください。</p></div>}
      {result.summary.length ? <section className="compact-action-summary"><h3>{result.redFlag ? "今すぐ確認・検討" : "次に確認"}</h3><ol>{result.summary.slice(0, 5).map((item) => <li key={item.id}><b>{actionUrgencyLabel(item.urgency)}</b>{item.label}</li>)}</ol></section> : <p className="action-empty">症例入力後に、必要な確認・検査・治療候補を表示します。</p>}
      <button type="button" className="action-accordion" onClick={() => setActionsOpen(!actionsOpen)} aria-expanded={actionsOpen}>対応の詳細 {actionsOpen ? "を閉じる" : "を開く"}</button>
      {actionsOpen && <div className="action-center-body">
        {result.missing.length > 0 && <section className="action-missing"><strong>情報不足</strong><p>{result.missing.join("・")}</p></section>}
        <section className="action-list"><h3>確認・検討するAction</h3>{result.actions.map((item) => <label key={item.id} className={`action-item ${urgencyClass[item.urgency]}`}><input type="checkbox" checked={input.completed.includes(item.id)} onChange={() => toggleComplete(item.id)} /><span><b>{actionUrgencyLabel(item.urgency)}</b><strong>{item.label}</strong>{item.detail && <small>{item.detail}</small>}</span></label>)}</section>
        <div className="action-detail-grid"><section><h3>治療開始前確認</h3>{result.pretreatment.length ? result.pretreatment.map((item) => <p key={item}>□ {item}</p>) : <p>現在は該当なし</p>}</section><section><h3>治療開始後モニタリング</h3>{result.monitoring.length ? result.monitoring.map((item) => <p key={item}>□ {item}</p>) : <p>現在は該当なし</p>}</section></div>
        {result.actions.some((item) => item.category === "consultation") && <section className="action-consultation"><h3>専門科相談の目安</h3>{result.actions.filter((item) => item.category === "consultation").map((item) => <p key={item.id}>→ {item.label}</p>)}</section>}
        {result.cautions.length > 0 && <section className="action-cautions"><h3>重要な注意</h3>{result.cautions.map((item) => <p key={item}>！{item}</p>)}</section>}
      </div>}
      <p className={`action-character-message ${result.redFlag ? "serious" : ""}`}>{result.characterMessage}</p>
      <p className="action-check-note">チェックは確認用であり、診療記録を代替しません。治療は施設プロトコル、最新添付文書、採用製剤、腎機能等を確認して検討してください。</p>
      <div className="section-copy-actions"><button type="button" onClick={() => copyText("actions")}>緊急対応・治療提案をコピー</button><button type="button" onClick={print}>印刷</button><button type="button" onClick={reset}>新しい症例を開始</button>{copied === "actions" && <span role="status">コピーしました</span>}</div>
    </section>
  </div>;
}
