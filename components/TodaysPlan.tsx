import type { TodaysPlan as TodaysPlanModel } from "@/lib/action-center/types";

export function TodaysPlan({ plan }: { plan: TodaysPlanModel | null }) {
  return <section id="todays-plan" className="todays-plan-section" aria-labelledby="todays-plan-title">
    <header>
      <p className="eyebrow">TODAY&apos;S PLAN</p>
      <h2 id="todays-plan-title">本症例の診療プラン</h2>
      <p>既存の鑑別・初期対応・原因別治療から、今日の優先事項だけをまとめます。</p>
    </header>
    {plan ? <article className="todays-plan-card">
      <section className="today-diagnosis"><span>最も疑う病態</span><h3>{plan.diagnosisName}</h3></section>
      <section className="today-priorities"><h3>今日やること</h3><ol>{plan.priorities.map((item) => <li key={item}>{item}</li>)}</ol></section>
      <section className="today-avoid"><h3>今日やらないこと</h3><ul>{plan.avoid.map((item) => <li key={item}>{item}</li>)}</ul></section>
      <section className="today-next"><span>次の一手</span><strong>{plan.nextStep}</strong></section>
    </article> : <p className="diagnostic-empty">鑑別と重症度を評価すると、本症例で今日優先する診療プランを表示します。</p>}
  </section>;
}
