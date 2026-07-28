import type { Assessment, FormState } from "@/lib/types";
import { CalciumNavigatorCharacter } from "./CalciumNavigatorCharacter";

const statusText = { low: "補正Caは低値域です", normal: "一般的な基準範囲内です", high: "補正Caは高値域です" };
const urgencyText = { emergency: "緊急評価", early: "早期評価", routine: "通常評価" };
const messages = {
  high: "高Caを確認。脱水、腎機能、心電図、原因薬剤を評価します。",
  low: "低Caを確認。症状、QT、Mg、Pを優先して評価します。",
  normal: "基準範囲内です。症状や酸塩基異常ではイオン化Caも確認します。",
};

export function ResultSummary({ assessment, form }: { assessment: Assessment; form: FormState }) {
  return (
    <section className="panel result-panel">
      <div className="step-title"><span>STEP 3</span><div><h2>評価結果</h2><p>入力に応じてリアルタイムに更新</p></div></div>
      {!assessment.ready ? (
        <div className="empty-result">
          <span className="empty-icon">Ca</span>
          <h3>総CaとAlbを入力してください</h3>
          <p>入力が揃うと、補正Ca・判定・緊急度を表示します。</p>
          {Object.values(assessment.errors).some((x) => x?.includes("単位")) && <p className="error">入力値と単位を確認してください</p>}
        </div>
      ) : assessment.status && assessment.urgency ? (
        <>
          <div className={`result-hero ${assessment.status}`}>
            <div><p>補正Ca</p><strong>{assessment.correctedCalcium?.toFixed(1)}<small> mg/dL</small></strong><h3>{statusText[assessment.status]}</h3></div>
            <CalciumNavigatorCharacter status={assessment.status} />
          </div>
          <p className="guide-message">{messages[assessment.status]}</p>
          <div className="measurements">
            <div><span>実測Ca</span><b>{Number(form.totalCalcium).toFixed(1)} mg/dL</b></div>
            <div><span>Alb</span><b>{Number(form.albumin).toFixed(1)} g/dL</b></div>
            {form.ionizedCalcium && <div><span>イオン化Ca</span><b>{form.ionizedCalcium} mmol/L</b></div>}
          </div>
          {form.ionizedCalcium && <p className="caution">イオン化Caは施設基準値・単位を確認し、総Caとの不一致に注意してください。</p>}
          <div className={`urgency ${assessment.urgency}`}>
            <span aria-hidden="true">{assessment.urgency === "emergency" ? "!" : assessment.urgency === "early" ? "◷" : "✓"}</span>
            <div><small>推奨される評価速度</small><h3>{urgencyText[assessment.urgency]}</h3>
              <p>{assessment.urgencyFactors.length ? `要因：${assessment.urgencyFactors.join("、")}` : "現在の入力から高緊急度所見は検出されていません。"}</p>
            </div>
          </div>
          <p className="reference-note">判定は一般的な目安です。施設基準値と臨床状況を優先してください。</p>
        </>
      ) : null}
    </section>
  );
}
