import { tests } from "@/lib/constants";
import type { Assessment, TestItem } from "@/lib/types";

function TestList({ title, items }: { title: string; items: TestItem[] }) {
  return <div><h3>{title}</h3><ul className="test-list">{items.map((item) => <li key={item.name}><b>{item.name}</b><span>{item.reason}</span></li>)}</ul></div>;
}
export function RecommendedTests({ assessment }: { assessment: Assessment }) {
  const selected = assessment.status === "high" || assessment.status === "low" ? tests[assessment.status] : undefined;
  return (
    <section className="section tests-section">
      <div className="step-title"><span>NEXT TESTS</span><div><h2>次に確認する検査</h2><p>Ca異常の方向性に応じた検査候補</p></div></div>
      {selected ? <div className="test-columns"><TestList title="優先して確認" items={selected.priority} /><TestList title="追加候補" items={selected.additional} /></div> : <p className="waiting">高Caまたは低Caの場合に検査候補を表示します。</p>}
    </section>
  );
}
