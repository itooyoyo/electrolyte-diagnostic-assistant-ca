import { management } from "@/lib/constants";
import type { Assessment } from "@/lib/types";

export function InitialManagement({ assessment }: { assessment: Assessment }) {
  const items = assessment.status ? management[assessment.status] : [];
  return (
    <section className="section action-section">
      <div className="step-title"><span>NEXT ACTION</span><div><h2>初期対応</h2><p>診断・処方ではなく、初期評価の確認項目です</p></div></div>
      {items.length ? <ol className="action-list">{items.map((item) => <li key={item}>{item}</li>)}</ol> : <p className="waiting">評価結果に応じた初期対応をここに表示します。</p>}
    </section>
  );
}
