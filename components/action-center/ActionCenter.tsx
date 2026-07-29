"use client";

import { useMemo, useState } from "react";
import { actionUrgencyLabel, buildActionCenter, createEmptyActionCenterInput, formatActions } from "@/lib/action-center/actionCenterLogic";
import type { ActionCenterInput } from "@/lib/action-center/types";
import type { DifferentialInput, LabPattern, PthInterpretation } from "@/lib/differentialTypes";

const urgencyClass = { emergency: "emergency", high: "high", medium: "medium", low: "low", pending: "pending" };
const patterns: [LabPattern, string][] = [["unmeasured", "未測定"], ["low", "低値"], ["normal", "正常"], ["high", "高値"]];

export function ActionCenter() {
  const [input, setInput] = useState<ActionCenterInput>(createEmptyActionCenterInput);
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState("");
  const result = useMemo(() => buildActionCenter(input), [input]);
  const update = <K extends keyof DifferentialInput>(key: K, value: DifferentialInput[K]) =>
    setInput((current) => ({ ...current, differential: { ...current.differential, [key]: value } }));
  const toggle = (key: "symptoms" | "contexts", id: string) => setInput((current) => ({
    ...current, [key]: current[key].includes(id) ? current[key].filter((item) => item !== id) : [...current[key], id],
  }));
  const toggleComplete = (id: string) => setInput((current) => ({
    ...current, completed: current.completed.includes(id) ? current.completed.filter((item) => item !== id) : [...current.completed, id],
  }));
  const copy = async (scope: "summary" | "all" | "incomplete") => {
    await navigator.clipboard.writeText(formatActions(result, scope, input.completed));
    setCopied(scope);
    window.setTimeout(() => setCopied(""), 1600);
  };
  const reset = () => { setInput(createEmptyActionCenterInput()); setCopied(""); setOpen(true); };
  const print = () => {
    document.body.dataset.printTarget = "action-center";
    window.print();
    window.setTimeout(() => delete document.body.dataset.printTarget, 0);
  };

  return <section id="action-center" className={`action-center ${result.redFlag ? "has-red-flag" : ""}`} aria-labelledby="action-center-title">
    <header className="action-center-head">
      <div><p className="eyebrow">ACTION CENTER</p><h2 id="action-center-title">今、この時点で確認・検討すること</h2><p>診断確定前でも、患者安全に直結する行動から優先して整理します。</p></div>
      <span className={`action-overall ${urgencyClass[result.urgency]}`}>緊急度：{actionUrgencyLabel(result.urgency)}</span>
    </header>
    {result.redFlag && <div className="action-emergency" role="alert"><strong>緊急 — 患者評価を優先</strong><p>{result.redFlagReasons.join("・")}。原因確定やPTH結果を待たず、安全な初期対応を検討してください。</p></div>}
    <section className="action-summary">
      <div><p className="eyebrow">{result.redFlag ? "今すぐ確認・検討" : "次に確認"}</p><h3>Action Summary</h3></div>
      {result.summary.length ? <ol>{result.summary.map((item) => <li key={item.id}><span className={urgencyClass[item.urgency]}>{actionUrgencyLabel(item.urgency)}</span>{item.label}</li>)}</ol> : <p>情報不足です。Ca、Albまたはイオン化Ca、症状を入力してください。</p>}
    </section>
    <button type="button" className="action-accordion" onClick={() => setOpen(!open)} aria-expanded={open}>症例情報と全Action {open ? "を閉じる" : "を開く"}</button>
    {open && <div className="action-center-body">
      <section className="action-inputs" aria-label="Action Center症例情報">
        <div className="action-field-grid">
          {([["totalCalcium", "総Ca"], ["albumin", "Alb"], ["ionizedCalcium", "イオン化Ca"], ["phosphorus", "P"], ["magnesium", "Mg"], ["creatinine", "Cr"], ["egfr", "eGFR"], ["alp", "ALP"], ["totalProtein", "総蛋白"]] as [keyof DifferentialInput, string][]).map(([key, label]) =>
            <label key={key}>{label}<input name={`action-${key}`} aria-label={label} type="number" inputMode="decimal" value={input.differential[key] as string} onChange={(e) => update(key, e.target.value as never)} /></label>)}
        </div>
        <div className="action-select-grid">
          <label>PTH<select name="action-pth" aria-label="PTH" value={input.differential.pth} onChange={(e) => update("pth", e.target.value as PthInterpretation)}><option value="unmeasured">未測定</option><option value="suppressed">抑制</option><option value="low">低値</option><option value="inappropriatelyNormal">不適切正常</option><option value="high">高値</option></select></label>
          {([["pthrp", "PTHrP"], ["vitaminD25", "25(OH)D"], ["vitaminD125", "1,25(OH)₂D"], ["phosphorusPattern", "P判定"], ["magnesiumPattern", "Mg判定"], ["alpPattern", "ALP判定"], ["ldhPattern", "LDH判定"], ["totalProteinPattern", "総蛋白判定"]] as [keyof DifferentialInput, string][]).map(([key, label]) =>
            <label key={key}>{label}<select name={`action-${key}`} aria-label={label} value={input.differential[key] as string} onChange={(e) => update(key, e.target.value as never)}>{patterns.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>)}
          <label>尿Ca<select name="action-urineCalciumPattern" aria-label="尿Ca" value={input.differential.urineCalciumPattern} onChange={(e) => update("urineCalciumPattern", e.target.value as never)}><option value="unmeasured">未測定</option><option value="low">低値</option><option value="intermediate">中間域</option><option value="high">高値</option></select></label>
        </div>
        <div className="action-toggle-grid">
          {[["consciousness","意識障害"],["tetany","テタニー"],["seizure","けいれん"],["qtLong","QT延長"],["oliguria","乏尿"]].map(([id,label]) => <button type="button" key={id} className={input.symptoms.includes(id) ? "selected" : ""} onClick={() => toggle("symptoms", id)} aria-pressed={input.symptoms.includes(id)}>{label}</button>)}
          {[["dehydration","脱水"],["proteinuria","蛋白尿"],["familyHypercalcemia","家族性高Ca"],["ckd","CKD"],["parathyroidSurgery","副甲状腺術後"],["bonePain","骨痛"],["anemia","貧血"]].map(([id,label]) => <button type="button" key={id} className={(input.contexts.includes(id) || input.differential.findings.includes(id)) ? "selected" : ""} onClick={() => id === "dehydration" || id === "proteinuria" ? toggle("contexts", id) : update("findings", input.differential.findings.includes(id) ? input.differential.findings.filter((item) => item !== id) : [...input.differential.findings, id])} aria-pressed={input.contexts.includes(id) || input.differential.findings.includes(id)}>{label}</button>)}
        </div>
      </section>
      {result.missing.length > 0 && <section className="action-missing"><strong>情報不足</strong><p>{result.missing.join("・")}</p></section>}
      <section className="action-list"><h3>全Action</h3>{result.actions.map((item) => <label key={item.id} className={`action-item ${urgencyClass[item.urgency]}`}><input type="checkbox" checked={input.completed.includes(item.id)} onChange={() => toggleComplete(item.id)} /><span><b>{actionUrgencyLabel(item.urgency)}</b><strong>{item.label}</strong>{item.detail && <small>{item.detail}</small>}</span></label>)}</section>
      <div className="action-detail-grid">
        <section><h3>開始前確認</h3>{result.pretreatment.length ? result.pretreatment.map((item) => <p key={item}>□ {item}</p>) : <p>現在は該当なし</p>}</section>
        <section><h3>開始後モニタリング</h3>{result.monitoring.length ? result.monitoring.map((item) => <p key={item}>□ {item}</p>) : <p>現在は該当なし</p>}</section>
      </div>
      {result.cautions.length > 0 && <section className="action-cautions"><h3>重要な注意</h3>{result.cautions.map((item) => <p key={item}>！{item}</p>)}</section>}
      <p className={`action-character-message ${result.redFlag ? "serious" : ""}`}>{result.characterMessage}</p>
    </div>}
    <p className="action-check-note">チェックは確認用であり、診療記録を代替しません。</p>
    <div className="action-buttons">
      <button type="button" onClick={() => copy("summary")}>Summaryをコピー</button><button type="button" onClick={() => copy("all")}>全Actionをコピー</button><button type="button" onClick={() => copy("incomplete")}>未完了のみコピー</button>
      <button type="button" onClick={print}>Action Centerを印刷</button><button type="button" onClick={reset}>新しい症例を開始</button>
      {copied && <span role="status">コピーしました</span>}
    </div>
  </section>;
}
