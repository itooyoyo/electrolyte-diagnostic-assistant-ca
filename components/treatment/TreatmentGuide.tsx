"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  calciumProducts, causeSections, detailedClinicalNotes, hyperSteps, hypoSteps, medications,
  treatmentConflicts, universalSafety,
} from "@/data/treatment/treatmentData";
import { assessTreatment } from "@/lib/treatment/treatmentLogic";
import type { TreatmentInput, TreatmentMode } from "@/lib/treatment/types";
import { MedicationCard } from "./MedicationCard";

const createInput = (mode: TreatmentMode): TreatmentInput => ({
  mode, correctedCalcium: "", ionizedCalcium: "", phosphorus: "", magnesium: "", egfr: "",
  symptoms: [], contexts: [],
});

const symptomOptions = [
  ["numbness", "しびれ"], ["tetany", "テタニー"], ["spasm", "筋痙攣"], ["laryngospasm", "喉頭痙攣"],
  ["seizure", "けいれん"], ["consciousness", "意識障害"], ["qtLong", "QT延長"],
  ["arrhythmia", "不整脈"], ["vomiting", "嘔吐"], ["oliguria", "乏尿"], ["anuria", "無尿"],
] as const;

const contextOptions = [
  ["dehydration", "脱水"], ["heartFailure", "心不全／肺うっ血"], ["renalFailure", "腎不全／高度CKD"],
  ["malignancy", "悪性腫瘍／骨病変"], ["vitaminD125High", "1,25(OH)₂D高値"],
  ["lymphoma", "リンパ腫／肉芽腫性疾患"], ["lowMagnesium", "低Mg"],
  ["postNeckSurgery", "甲状腺・副甲状腺術後"], ["denosumab", "デノスマブ後"],
  ["hypercalciuria", "高Ca尿症"], ["digitalis", "ジギタリス使用中"], ["ppi", "PPI長期使用"],
  ["hypoparathyroidism", "副甲状腺機能低下症治療中"], ["pthDependent", "PTH依存性高Ca"],
  ["vitaminDExcess", "VitD過剰"], ["ckdMbd", "CKD-MBD"],
] as const;

function ToggleGrid({ options, selected, onToggle }: {
  options: readonly (readonly [string, string])[]; selected: string[]; onToggle: (id: string) => void;
}) {
  return <div className="treatment-check-grid">{options.map(([id, label]) => <label key={id}><input type="checkbox" checked={selected.includes(id)} onChange={() => onToggle(id)} /><span>{label}</span></label>)}</div>;
}

export function TreatmentGuide() {
  const [input, setInput] = useState<TreatmentInput>(() => createInput("hyper"));
  const [characterVisible, setCharacterVisible] = useState(true);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const saved = window.localStorage.getItem("calcium-treatment-character-visible");
    if (saved === null) return;
    const timer = window.setTimeout(() => setCharacterVisible(saved === "true"), 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    const saved = window.localStorage.getItem("calcium-differential-input");
    if (!saved) return;
    try {
      const previous = JSON.parse(saved) as {
        totalCalcium?: string; albumin?: string; ionizedCalcium?: string; phosphorus?: string;
        magnesium?: string; egfr?: string; findings?: string[];
      };
      const total = Number(previous.totalCalcium);
      const albumin = Number(previous.albumin);
      const corrected = previous.totalCalcium && previous.albumin
        ? (albumin >= 4 ? total : total + (4 - albumin) * 0.8).toFixed(1)
        : "";
      const findings = previous.findings ?? [];
      const symptomIds = symptomOptions.map(([id]) => id).filter((id) => findings.includes(id));
      const contextMap: Record<string, string> = {
        ckd: "renalFailure", knownMalignancy: "malignancy", neckSurgery: "postNeckSurgery",
        parathyroidSurgery: "postNeckSurgery", denosumab: "denosumab",
        ppi: "ppi",
      };
      const contextIds = findings.map((id) => contextMap[id]).filter(Boolean);
      const timer = window.setTimeout(() => {
        setInput((current) => ({
          ...current, correctedCalcium: corrected, ionizedCalcium: previous.ionizedCalcium ?? "",
          phosphorus: previous.phosphorus ?? "", magnesium: previous.magnesium ?? "", egfr: previous.egfr ?? "",
          symptoms: symptomIds, contexts: [...new Set(contextIds)],
        }));
      }, 0);
      return () => window.clearTimeout(timer);
    } catch {
      window.localStorage.removeItem("calcium-differential-input");
    }
  }, []);
  const assessment = useMemo(() => assessTreatment(input), [input]);
  const activeMedications = medications.filter((item) => assessment.medicationIds.includes(item.id));
  const steps = input.mode === "hyper" ? hyperSteps : hypoSteps;
  const toggle = (key: "symptoms" | "contexts", id: string) =>
    setInput((current) => ({ ...current, [key]: current[key].includes(id) ? current[key].filter((item) => item !== id) : [...current[key], id] }));
  const setMode = (mode: TreatmentMode) => setInput((current) => ({ ...current, mode }));
  const toggleTreatmentCharacter = () => setCharacterVisible((current) => {
    window.localStorage.setItem("calcium-treatment-character-visible", String(!current));
    return !current;
  });
  const copy = async () => {
    await navigator.clipboard.writeText([
      `${input.mode === "hyper" ? "高Ca" : "低Ca"}治療ガイド：${assessment.severityLabel}`,
      `Red Flag：${assessment.redFlags.join("、") || "なし"}`,
      `治療候補：${assessment.recommendations.join("／")}`,
      `薬剤候補：${activeMedications.map((item) => item.name).join("、") || "原因評価を優先"}`,
      `モニタリング：${assessment.monitoring.join("、")}`,
    ].join("\n"));
    setCopied(true);
  };

  return (
    <section id="treatment-guide" className="treatment-shell">
      <div className="treatment-heading">
        <div><p className="eyebrow">TREATMENT GUIDE</p><h2>高Ca・低Ca 治療ガイド</h2><p>診断とは独立した治療支援・教育機能です。入力から処方を自動確定しません。</p></div>
        <button type="button" className="character-toggle" onClick={toggleTreatmentCharacter}>AIガイド {characterVisible ? "OFF" : "ON"}</button>
      </div>

      <nav className="treatment-mode" aria-label="治療対象">
        <button type="button" className={input.mode === "hyper" ? "active high" : ""} onClick={() => setMode("hyper")}><strong>高Ca血症</strong><span>脱水補正・骨吸収抑制・透析相談</span></button>
        <button type="button" className={input.mode === "hypo" ? "active low" : ""} onClick={() => setMode("hypo")}><strong>低Ca血症</strong><span>静注適応・経口補充・原因別治療</span></button>
      </nav>

      <div className="treatment-step-strip">{steps.map((step, index) => <span key={step}><b>{index + 1}</b>{step}</span>)}</div>

      <div className="treatment-intro">
        <strong>{input.mode === "hyper" ? "高Ca治療の基本は、脱水補正＋腎からのCa排泄回復です。病勢と原因に応じて骨吸収抑制薬を追加します。" : "真の低Caと緊急性を確認し、症候性・高度低Caでは心電図監視下の治療を検討します。"}</strong>
      </div>

      <div className="treatment-inputs">
        <div className="treatment-labs">
          {[
            ["correctedCalcium", "補正Ca", "mg/dL"], ["ionizedCalcium", "イオン化Ca", "mmol/L"],
            ["phosphorus", "P", "mg/dL"], ["magnesium", "Mg", "mg/dL"], ["egfr", "eGFR", "mL/min/1.73m²"],
          ].map(([key, label, unit]) => <label key={key}><span>{label}<small>{unit}</small></span><input type="number" inputMode="decimal" value={input[key as keyof TreatmentInput] as string} onChange={(event) => setInput({ ...input, [key]: event.target.value })} /></label>)}
        </div>
        <details open><summary>症状・Red Flag <small>{input.symptoms.length}件選択</small></summary><ToggleGrid options={symptomOptions} selected={input.symptoms} onToggle={(id) => toggle("symptoms", id)} /></details>
        <details><summary>腎機能・原因・治療背景 <small>{input.contexts.length}件選択</small></summary><ToggleGrid options={contextOptions} selected={input.contexts} onToggle={(id) => toggle("contexts", id)} /></details>
      </div>

      <div className={`treatment-result ${assessment.severity}`}>
        {assessment.redFlags.length > 0 && <div className="treatment-red-flag"><strong>RED FLAG</strong><p>{assessment.redFlags.join("／")}</p><span>心電図監視と緊急評価を優先してください。</span></div>}
        <div className="severity-card"><span>重症度・緊急性</span><h3>{assessment.severityLabel}</h3><p>数値のみで治療強度を決定せず、症状・変化速度・腎機能・心機能を優先します。</p></div>
        {input.mode === "hyper" && assessment.medicationIds.includes("furosemide") && <div className="diuretic-warning"><strong>脱水補正前に利尿薬を使用しないでください。</strong><p>フロセミドはCa値だけで選ばず、補液後の体液過剰・肺うっ血などで条件付き検討とします。</p></div>}
        <section className="treatment-recommendations"><h3>整理された治療候補</h3>{assessment.recommendations.map((item) => <p key={item}>→ {item}</p>)}</section>
        {assessment.consultation.length > 0 && <section className="consultation-card"><h3>専門科相談</h3>{assessment.consultation.map((item) => <p key={item}>{item}</p>)}</section>}

        {characterVisible && <aside className="treatment-character"><Image src="/medical-ai-commander-3head.png" alt="ブラックアーマーと青いバイザーを備えた小型の医療AIナビゲーター" width={953} height={1650} /><p>{assessment.message}</p></aside>}

        <section><div className="treatment-section-title"><span>MEDICATIONS</span><h3>薬剤・治療カード</h3></div>
          {activeMedications.length ? <div className="medication-list">{activeMedications.map((item) => <MedicationCard key={item.id} medication={item} />)}</div> : <p className="empty-treatment">現在の入力では強力な薬物治療を自動提示しません。原因、脱水、症状を評価してください。</p>}
        </section>

        <details className="treatment-accordion" open><summary>投与前確認・モニタリング</summary>
          <div className="monitor-grid"><div><h4>投与前</h4><ul><li>病態・原因と緊急性</li><li>心機能・腎機能・体重・年齢</li><li>Ca・P・Mg・Na・K・Cr</li><li>併用薬、施設採用薬、投与経路</li><li>最新添付文書・院内プロトコル</li></ul></div>
          <div><h4>治療中</h4><ul>{assessment.monitoring.map((item) => <li key={item}>{item}</li>)}</ul></div></div>
        </details>

        <details className="treatment-accordion"><summary>原因別治療</summary><div className="cause-grid">{causeSections[input.mode].map(([title, body]) => <article key={title}><h4>{title}</h4><p>{body}</p></article>)}</div></details>
        <details className="treatment-accordion"><summary>病態別の安全メモ・Clinical Pearl</summary><div className="cause-grid">{detailedClinicalNotes[input.mode].map(([title, body]) => <article key={title}><h4>{title}</h4><p>{body}</p></article>)}</div></details>
        {input.mode === "hypo" && <details className="treatment-accordion"><summary>カルシウム製剤比較</summary><div className="product-grid">{calciumProducts.map(([name, amount, note]) => <article key={name}><h4>{name}</h4><strong>{amount}</strong><p>{note}</p></article>)}</div><div className="elemental-warning">Ca製剤のmgは、製剤重量と元素Ca量を区別してください。</div></details>}
        {input.mode === "hypo" && <details className="treatment-accordion"><summary>低Ca治療目標</summary><p>血清Caを正常化すること自体を唯一の目標にしません。症状消失、心電図改善、腎保護、高Ca尿症・尿路結石・腎石灰化回避を目標にします。</p><ul><li>尿中Ca/Cr比 &lt;0.3 g/gCr（早朝空腹時 &lt;0.2）という資料由来の目安</li><li>Ca×P積 &lt;55という資料由来の参考値</li><li>随時尿・早朝尿・24時間尿Caの違いと単位を確認</li></ul></details>}
        <details className="treatment-accordion"><summary>資料内で記載に相違がある項目</summary>{treatmentConflicts.map((item) => <div className="treatment-conflict" key={item.title}><strong>{item.title}</strong><p>{item.detail}</p><small>施設プロトコル・最新添付文書を確認</small></div>)}</details>
        <p className="treatment-safety">{universalSafety}<br />本ツールは医療従事者向けの診療支援・教育目的です。最終的な治療判断は担当医が行ってください。</p>
        <div className="treatment-actions"><button type="button" onClick={copy}>結果をコピー</button><button type="button" onClick={() => { setInput(createInput(input.mode)); setCopied(false); }}>入力をリセット</button>{copied && <span>コピーしました</span>}</div>
      </div>
    </section>
  );
}
