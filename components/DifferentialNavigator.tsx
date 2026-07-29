"use client";

import { useEffect, useMemo, useState } from "react";
import { sharedClinicalPearls } from "@/data/differentialDiagnoses";
import { assessDifferential } from "@/lib/differentialLogic";
import { selectCharacterMessage } from "@/lib/characterMessageLogic";
import { CharacterGuide } from "@/components/CharacterGuide";
import { OrderGuidance } from "@/components/orders/OrderGuidance";
import type {
  DifferentialAssessment,
  DifferentialInput,
  LabPattern,
  PthInterpretation,
  UrineCalciumPattern,
} from "@/lib/differentialTypes";

export const emptyDifferentialInput: DifferentialInput = {
  totalCalcium: "", albumin: "", ionizedCalcium: "", phosphorus: "", magnesium: "",
  creatinine: "", egfr: "", alp: "", totalProtein: "", glucose: "", age: "",
  pth: "unmeasured", pthrp: "unmeasured", vitaminD25: "unmeasured", vitaminD125: "unmeasured",
  phosphorusPattern: "unmeasured", magnesiumPattern: "unmeasured", alpPattern: "unmeasured",
  ldhPattern: "unmeasured", totalProteinPattern: "unmeasured", agRatioPattern: "unmeasured",
  urineCalciumPattern: "unmeasured", serumCalciumForCccr: "", serumCreatinineForCccr: "",
  urineCalcium: "", urineCreatinine: "", findings: [],
};

const labFields = [
  ["totalCalcium", "総Ca", "mg/dL", true],
  ["albumin", "Alb", "g/dL", true],
  ["ionizedCalcium", "イオン化Ca", "mmol/L", false],
  ["phosphorus", "血清P", "mg/dL", false],
  ["magnesium", "Mg", "mg/dL", false],
  ["creatinine", "Cr", "mg/dL", false],
  ["egfr", "eGFR", "mL/min/1.73m²", false],
  ["alp", "ALP", "U/L", false],
  ["totalProtein", "総蛋白", "g/dL", false],
  ["glucose", "血糖", "mg/dL", false],
  ["age", "年齢", "歳", false],
] as const;

const findingGroups = [
  {
    title: "Red Flag・症状",
    items: [
      ["seizure", "痙攣"], ["consciousness", "意識障害"], ["arrhythmia", "不整脈"],
      ["unstable", "循環不安定／心不全"], ["qtLong", "著明なQT延長"], ["laryngospasm", "喉頭痙攣"],
      ["tetany", "テタニー"], ["rapidCalciumChange", "急速なCa変化"],
    ],
  },
  {
    title: "悪性腫瘍・骨髄腫を示唆する所見",
    items: [
      ["weightLoss", "体重減少"], ["poorAppetite", "食欲低下"], ["bonePain", "骨痛"],
      ["pathologicFracture", "病的骨折"], ["anemia", "貧血"], ["knownMalignancy", "既知の悪性腫瘍"],
      ["proteinuria", "蛋白尿"],
    ],
  },
  {
    title: "背景・急性疾患",
    items: [
      ["ckd", "CKD／透析"], ["familyHypercalcemia", "家族歴のある高Ca"], ["neckSurgery", "頸部・甲状腺手術後"],
      ["parathyroidSurgery", "副甲状腺手術後"], ["persistentHypocalcemia", "術後も低Caが遷延"],
      ["pancreatitis", "急性膵炎"], ["sepsis", "敗血症"], ["criticalIllness", "重症疾患"],
      ["rhabdomyolysis", "横紋筋融解症"], ["tumorLysis", "腫瘍崩壊症候群"],
      ["massiveTransfusion", "大量輸血／クエン酸負荷"], ["respiratoryAlkalosis", "呼吸性アルカローシス"],
      ["acidBaseDisorder", "その他の酸塩基異常"], ["discordantClinicalPicture", "総Caと臨床像が不一致"],
    ],
  },
  {
    title: "薬剤・自己免疫",
    items: [
      ["lithium", "リチウム"], ["thiazide", "サイアザイド"], ["vitaminD", "VitD／サプリメント"],
      ["calcium", "Ca製剤／炭酸Ca"], ["denosumab", "デノスマブ"],
      ["ppi", "PPI長期使用"],
      ["bisphosphonate", "ビスホスホネート"], ["calcimimetic", "カルシミメティクス"],
      ["sle", "SLE"], ["rash", "皮疹・関節症状"], ["cytopenia", "血球減少"],
    ],
  },
] as const;

function StepHeader({ number, title, description }: { number: string; title: string; description: string }) {
  return <div className="diagnostic-step-header"><span>STEP {number}</span><div><h2>{title}</h2><p>{description}</p></div></div>;
}

function PatternSelect<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (value: T) => void;
}) {
  return <label className="diagnostic-select"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value as T)}>{options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>;
}

const labPatternOptions: [LabPattern, string][] = [
  ["unmeasured", "未測定"], ["low", "低値"], ["normal", "施設基準範囲"], ["high", "高値"],
];

function ResultBlock({ assessment, onCopy }: { assessment: DifferentialAssessment; onCopy: () => void }) {
  const urgencyLabel = { emergency: "緊急評価", early: "早期評価", routine: "通常評価" }[assessment.urgency];
  return (
    <div className="differential-results" aria-live="polite">
      {assessment.redFlags.length > 0 && <div className="diagnostic-red-flag"><strong>RED FLAG · {urgencyLabel}</strong><p>{assessment.redFlags.join("／")}</p></div>}
      <div className="result-command">
        <div><span>現在の病態分類</span><h3>{assessment.pathophysiology}</h3><p>{assessment.classification}{assessment.correctedCalcium != null && `（補正Ca ${assessment.correctedCalcium.toFixed(1)} mg/dL）`}</p></div>
        <button type="button" onClick={onCopy}>結果をコピー</button>
      </div>
      {assessment.ionizedCalciumRecommendations.length > 0 && <div className="diagnostic-notice"><strong>イオン化Caを推奨</strong><p>{assessment.ionizedCalciumRecommendations.join("／")}</p></div>}
      <div className="result-columns">
        <section><h3>優先鑑別</h3>{assessment.priority.map((item) => <details key={item.name}><summary>{item.name}<small>{item.group}</small></summary><p>{item.rationale}</p>{item.caution && <p className="diagnostic-caution">{item.caution}</p>}</details>)}</section>
        <section><h3>見逃してはいけない病態</h3>{assessment.mustNotMiss.length ? assessment.mustNotMiss.map((item) => <p key={item.name} className="must-not-miss">{item.name}</p>) : <p className="result-muted">現在の入力から特異的な警告は抽出されていません。</p>}</section>
      </div>
      <section className="result-section"><h3>次に追加すべき検査</h3><ul className="test-checklist">{assessment.recommendedTests.map((test) => <li key={test}><span aria-hidden="true">□</span>{test}</li>)}</ul></section>
      <section className="result-section"><h3>検査結果の解釈</h3>{assessment.interpretations.map((item) => <p key={item}>{item}</p>)}<p>施設基準値と臨床状況を合わせて解釈してください。</p></section>
      <div className="result-columns">
        <section><h3>専門科相談の目安</h3>{assessment.specialistConsultation.map((item) => <p key={item}>{item}</p>)}</section>
        <section><h3>判定に不足している情報</h3><p>{assessment.missingInformation.length ? assessment.missingInformation.join("／") : "主要情報は入力されています。"}</p></section>
      </div>
      <div className="future-treatment"><strong>治療ガイドは今後追加予定</strong><p>このフェーズでは治療法、薬剤投与量、輸液速度を表示しません。</p></div>
      <div className="medical-safety">本ツールは診断支援および教育目的です。検査値、症状、経過、施設基準値を総合して判断してください。最終的な診断および治療判断は担当医が行ってください。</div>
    </div>
  );
}

export function DifferentialNavigator() {
  const [step, setStep] = useState(1);
  const [input, setInput] = useState<DifferentialInput>(emptyDifferentialInput);
  const [copied, setCopied] = useState(false);
  const assessment = useMemo(() => assessDifferential(input), [input]);
  const characterMessage = useMemo(() => selectCharacterMessage(input, assessment), [input, assessment]);
  useEffect(() => {
    window.localStorage.setItem("calcium-differential-input", JSON.stringify(input));
  }, [input]);
  const update = <K extends keyof DifferentialInput>(key: K, value: DifferentialInput[K]) => setInput((current) => ({ ...current, [key]: value }));
  const toggle = (id: string) => update("findings", input.findings.includes(id) ? input.findings.filter((item) => item !== id) : [...input.findings, id]);
  const canContinue = assessment.ready;

  const copyResult = async () => {
    const text = [
      assessment.pathophysiology,
      `優先鑑別：${assessment.priority.map((item) => item.name).join("、")}`,
      `見逃し注意：${assessment.mustNotMiss.map((item) => item.name).join("、") || "特異的警告なし"}`,
      `次の検査：${assessment.recommendedTests.join("、")}`,
      `Red Flag：${assessment.redFlags.join("、") || "なし"}`,
    ].join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };

  return (
    <section id="step1" className="diagnostic-shell">
      <div className="diagnostic-progress" aria-label={`鑑別診断ステップ ${step}/4`}>
        {[["1", "Ca確認"], ["2", "PTH分岐"], ["3", "追加検査"], ["4", "鑑別結果"]].map(([number, label]) => <button key={number} type="button" className={step >= Number(number) ? "active" : ""} onClick={() => Number(number) <= step && setStep(Number(number))}><span>{number}</span>{label}</button>)}
      </div>
      <CharacterGuide placement="diagnostic" message={characterMessage} />

      {step === 1 && <div className="diagnostic-panel">
        <StepHeader number="1" title="Ca異常の確認" description="総Ca・Albを必須とし、不明な項目は空欄のまま進められます。" />
        <div className="diagnostic-field-grid">{labFields.map(([key, label, unit, required]) => <label className="diagnostic-field" key={key}><span>{label}{required && <b>必須</b>}<small>{unit}</small></span><input type="number" inputMode="decimal" min="0" value={input[key]} onChange={(event) => update(key, event.target.value)} /></label>)}</div>
        {assessment.cautions.map((caution) => <p className="input-warning" key={caution}>{caution}</p>)}
        <div className="diagnostic-actions"><button type="button" className="diagnostic-primary" disabled={!canContinue} onClick={() => setStep(2)}>PTH分岐へ進む →</button></div>
      </div>}

      {step === 2 && <div className="diagnostic-panel">
        <StepHeader number="2" title="PTHによる第一分岐" description="絶対値ではなく、Ca異常に対するPTH反応として選択してください。" />
        {assessment.status === "high" ? <PatternSelect<PthInterpretation> label="高Caに対するPTH" value={input.pth} onChange={(value) => update("pth", value)} options={[
          ["unmeasured", "未測定"], ["suppressed", "明らかな低値／抑制"], ["low", "施設基準値下限付近"],
          ["inappropriatelyNormal", "正常域だが高Caに対して不適切"], ["high", "高値"],
        ]} /> : assessment.status === "low" ? <PatternSelect<PthInterpretation> label="低Caに対するPTH" value={input.pth} onChange={(value) => update("pth", value)} options={[
          ["unmeasured", "未測定"], ["low", "低値"], ["inappropriatelyNormal", "正常域だが低Caに対して不適切"], ["high", "高値"],
        ]} /> : <p className="diagnostic-notice">補正Caは一般的な基準範囲内です。症状や酸塩基異常があればイオン化Caを優先してください。</p>}
        <div className="pth-meaning"><strong>相対的に解釈</strong><p>{assessment.status === "high" ? "高CaではPTHは抑制されるべきです。正常範囲でも抑制されていなければ不適切正常です。" : "低CaではPTHは上昇するべきです。正常範囲でも上昇していなければ不適切正常です。"}</p><small>PTHカットオフは測定系に依存します。</small></div>
        <div className="diagnostic-actions"><button type="button" onClick={() => setStep(1)}>← 戻る</button><button type="button" className="diagnostic-primary" onClick={() => setStep(3)}>追加検査へ進む →</button></div>
      </div>}

      {step === 3 && <div className="diagnostic-panel">
        <StepHeader number="3" title="追加検査・臨床背景" description="測定済みの結果だけを方向性として入力してください。" />
        <div className="pattern-grid">
          <PatternSelect label="PTHrP" value={input.pthrp} options={labPatternOptions} onChange={(value) => update("pthrp", value)} />
          <PatternSelect label="25(OH)D" value={input.vitaminD25} options={labPatternOptions} onChange={(value) => update("vitaminD25", value)} />
          <PatternSelect label="1,25(OH)2D" value={input.vitaminD125} options={labPatternOptions} onChange={(value) => update("vitaminD125", value)} />
          <PatternSelect label="P" value={input.phosphorusPattern} options={labPatternOptions} onChange={(value) => update("phosphorusPattern", value)} />
          <PatternSelect label="Mg" value={input.magnesiumPattern} options={labPatternOptions} onChange={(value) => update("magnesiumPattern", value)} />
          <PatternSelect label="ALP" value={input.alpPattern} options={labPatternOptions} onChange={(value) => update("alpPattern", value)} />
          <PatternSelect label="LDH" value={input.ldhPattern} options={labPatternOptions} onChange={(value) => update("ldhPattern", value)} />
          <PatternSelect label="総蛋白" value={input.totalProteinPattern} options={labPatternOptions} onChange={(value) => update("totalProteinPattern", value)} />
          <PatternSelect label="A／G比" value={input.agRatioPattern} options={labPatternOptions} onChange={(value) => update("agRatioPattern", value)} />
          <PatternSelect<UrineCalciumPattern> label="尿Ca／CCCRの方向性" value={input.urineCalciumPattern} options={[
            ["unmeasured", "未測定"], ["low", "低値"], ["intermediate", "中間域"], ["high", "高値"],
          ]} onChange={(value) => update("urineCalciumPattern", value)} />
        </div>
        {assessment.status === "high" && (input.pth === "high" || input.pth === "inappropriatelyNormal") && <details className="cccr-calculator"><summary>CCCR／FeCaを計算</summary><p>同一時点・整合する単位で入力してください。</p><div className="diagnostic-field-grid">{[
          ["serumCalciumForCccr", "血清Ca"], ["serumCreatinineForCccr", "血清Cr"], ["urineCalcium", "尿Ca"], ["urineCreatinine", "尿Cr"],
        ].map(([key, label]) => <label className="diagnostic-field" key={key}><span>{label}</span><input type="number" inputMode="decimal" min="0" value={input[key as keyof DifferentialInput] as string} onChange={(event) => update(key as keyof DifferentialInput, event.target.value as never)} /></label>)}</div>{assessment.cccr != null && <strong>CCCR {assessment.cccr.toFixed(4)}</strong>}<small>低値はFHH、高値は原発性副甲状腺機能亢進症を支持する可能性がありますが、固定カットオフのみで断定しません。</small></details>}
        {findingGroups.map((group) => <details className="finding-group" key={group.title}><summary>{group.title}<small>{group.items.filter(([id]) => input.findings.includes(id)).length}件選択</small></summary><div className="diagnostic-check-grid">{group.items.map(([id, label]) => <label key={id}><input type="checkbox" checked={input.findings.includes(id)} onChange={() => toggle(id)} /><span>{label}</span></label>)}</div></details>)}
        <div className="diagnostic-actions"><button type="button" onClick={() => setStep(2)}>← 戻る</button><button type="button" className="diagnostic-primary" onClick={() => setStep(4)}>鑑別結果を表示 →</button></div>
      </div>}

      {step === 4 && <div className="diagnostic-panel result-stage">
        <StepHeader number="4" title="鑑別結果" description="単一疾患に決め打ちせず、現在の情報に整合する病態群を表示します。" />
        <ResultBlock assessment={assessment} onCopy={copyResult} />
        <OrderGuidance input={input} assessment={assessment} onNewCase={() => { window.localStorage.removeItem("calcium-differential-input"); setInput(emptyDifferentialInput); setStep(1); }} />
        {copied && <p className="copy-status">結果をクリップボードへコピーしました。</p>}
        <details className="clinical-pearl-details"><summary>Clinical Pearls</summary>{sharedClinicalPearls.map((pearl) => <p key={pearl}>• {pearl}</p>)}{assessment.priority.flatMap((item) => item.pearl ? [item.pearl] : []).map((pearl) => <p key={pearl}>• {pearl}</p>)}</details>
        <div className="diagnostic-actions"><button type="button" onClick={() => setStep(3)}>← 入力へ戻る</button><button type="button" onClick={() => { setInput(emptyDifferentialInput); setStep(1); }}>すべてリセット</button></div>
      </div>}
    </section>
  );
}
