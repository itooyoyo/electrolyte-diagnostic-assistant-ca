"use client";

import { useEffect, useMemo, useState } from "react";
import { sourceCategories } from "@/data/references/sourceCategories";
import { buildOrderGuidance, formatOrderNames, formatOrdersByPriority } from "@/lib/orders/orderLogic";
import type { DifferentialAssessment, DifferentialInput } from "@/lib/differentialTypes";
import type { OrderPriority, SuggestedOrder } from "@/lib/orders/types";

const storageKey = "calcium-order-preferences";
const priorityLabels: Record<OrderPriority, string> = {
  urgent: "A. 今すぐ確認",
  next: "B. 次に確認",
  conditional: "C. 臨床状況に応じて確認",
};

function OrderRow({ order, checked, onToggle }: { order: SuggestedOrder; checked: boolean; onToggle: () => void }) {
  return (
    <article className={`order-row ${order.measured ? "measured" : ""}`}>
      <label>
        <input type="checkbox" checked={checked} onChange={onToggle} />
        <span className="order-check" aria-hidden="true">✓</span>
        <span className="order-name">{order.label}</span>
      </label>
      <div className="order-badges">
        {order.measured && <span>測定済み</span>}
        {order.repeatRecommended && <b>再検を検討</b>}
      </div>
      <p>{order.purpose}</p>
      <details className="order-why"><summary>なぜ？</summary><p>{order.explanation}</p><small>{order.impact}</small>{order.caution && <strong>{order.caution}</strong>}</details>
      <div className="order-sources">{order.sources.map((source) => <span key={source}>{sourceCategories[source as keyof typeof sourceCategories]}</span>)}</div>
    </article>
  );
}

export function OrderGuidance({ input, assessment, onNewCase }: {
  input: DifferentialInput;
  assessment: DifferentialAssessment;
  onNewCase: () => void;
}) {
  const result = useMemo(() => buildOrderGuidance(input, assessment), [input, assessment]);
  const [checked, setChecked] = useState<string[]>([]);
  const [unmeasuredOnly, setUnmeasuredOnly] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;
    try {
      const value = JSON.parse(saved) as { checked?: string[]; unmeasuredOnly?: boolean };
      const timer = window.setTimeout(() => {
        setChecked(value.checked ?? []);
        setUnmeasuredOnly(value.unmeasuredOnly ?? false);
      }, 0);
      return () => window.clearTimeout(timer);
    } catch {
      window.localStorage.removeItem(storageKey);
    }
  }, []);

  const save = (nextChecked: string[], nextUnmeasuredOnly: boolean) => {
    setChecked(nextChecked);
    setUnmeasuredOnly(nextUnmeasuredOnly);
    window.localStorage.setItem(storageKey, JSON.stringify({ checked: nextChecked, unmeasuredOnly: nextUnmeasuredOnly }));
  };
  const toggle = (id: string) => save(checked.includes(id) ? checked.filter((item) => item !== id) : [...checked, id], unmeasuredOnly);
  const active = result.orders.filter((order) => !order.measured || !unmeasuredOnly);
  const measured = result.orders.filter((order) => order.measured);
  const copy = async (kind: "names" | "priority" | "note") => {
    const value = kind === "names" ? formatOrderNames(result.orders) : kind === "priority" ? formatOrdersByPriority(result.orders) : result.chartNote;
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    window.setTimeout(() => setCopied(""), 1800);
  };
  const resetAll = () => {
    window.localStorage.removeItem(storageKey);
    window.localStorage.removeItem("calcium-character-preferences");
    window.localStorage.removeItem("calcium-treatment-character-visible");
    window.dispatchEvent(new Event("calcium:new-case"));
    setChecked([]);
    setUnmeasuredOnly(false);
    setCopied("");
    onNewCase();
  };

  return (
    <section className={`order-guidance ${result.redFlag ? "has-red-flag" : ""}`} aria-labelledby="order-guidance-title">
      {result.redFlag && <div className="order-emergency"><strong>緊急対応を優先</strong><span>検査オーダーの整理より、患者評価・心電図監視・初期対応を先行してください。</span></div>}
      <div className="order-heading">
        <div><span>ORDER GUIDANCE</span><h3 id="order-guidance-title">次に確認する検査</h3><p>電子カルテへの送信は行いません。検査名の確認・チェック・コピーのみです。</p></div>
        <label className="order-filter"><input type="checkbox" checked={unmeasuredOnly} onChange={() => save(checked, !unmeasuredOnly)} /><span>未測定のみ表示</span></label>
      </div>

      <details className="order-rationale" open><summary>判定根拠</summary><p>{result.rationale}</p>{assessment.priority.slice(0, 3).map((item) => <details key={item.name}><summary>{item.name}：なぜ表示？</summary><p>{item.rationale}</p>{item.caution && <strong>{item.caution}</strong>}</details>)}</details>

      {(["urgent", "next", "conditional"] as OrderPriority[]).map((priority) => {
        const orders = active.filter((order) => order.priority === priority && (!unmeasuredOnly || !order.measured));
        if (!orders.length) return null;
        return <details className={`order-group ${priority}`} key={priority} open={priority === "urgent"}><summary>{priorityLabels[priority]}<small>{orders.length}項目</small></summary><div className="order-list">{orders.map((order) => <OrderRow key={order.id} order={order} checked={checked.includes(order.id)} onToggle={() => toggle(order.id)} />)}</div></details>;
      })}

      {unmeasuredOnly && measured.length > 0 && <details className="order-group measured-group"><summary>測定済み・結果あり<small>{measured.length}項目</small></summary><div className="order-list">{measured.map((order) => <OrderRow key={order.id} order={order} checked={checked.includes(order.id)} onToggle={() => toggle(order.id)} />)}</div></details>}

      {result.pearls.length > 0 && <details className="order-pearls"><summary>Clinical Pearl</summary>{result.pearls.map((pearl) => <p key={pearl}>• {pearl}</p>)}</details>}
      <details className="order-references"><summary>参考資料・出典区分</summary><div>{Object.values(sourceCategories).map((source) => <span key={source}>{source}</span>)}</div><p>具体的な文献名・発行年・URLは、今回提供された資料に記載がないため追加していません。</p></details>

      <div className="order-copy-actions">
        <button type="button" onClick={() => copy("names")}>検査名のみコピー</button>
        <button type="button" onClick={() => copy("priority")}>優先度付きコピー</button>
        <button type="button" onClick={() => copy("note")}>診療録用文章コピー</button>
        <button type="button" className="new-case" onClick={resetAll}>新しい症例を開始</button>
        {copied && <span role="status">コピーしました</span>}
      </div>
    </section>
  );
}
