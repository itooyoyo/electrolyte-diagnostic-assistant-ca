import { backgrounds, findings } from "@/lib/constants";
import type { FormState } from "@/lib/types";

interface Props { form: FormState; onChange: (form: FormState) => void }
export function SymptomChecklist({ form, onChange }: Props) {
  const toggle = (key: "findings" | "backgrounds", id: string) => {
    const next = form[key].includes(id) ? form[key].filter((x) => x !== id) : [...form[key], id];
    onChange({ ...form, [key]: next });
  };
  return (
    <section className="panel">
      <div className="step-title"><span>STEP 2</span><div><h2>症状・緊急所見</h2><p>該当する項目を選択してください</p></div></div>
      <div className="check-grid">
        {findings.map((item) => <label className="check" key={item.id}><input type="checkbox" checked={form.findings.includes(item.id)} onChange={() => toggle("findings", item.id)} /><span>{item.label}</span></label>)}
      </div>
      <details>
        <summary>薬剤・背景を確認する</summary>
        <div className="check-grid background-list">
          {backgrounds.map((item) => <label className="check" key={item.id}><input type="checkbox" checked={form.backgrounds.includes(item.id)} onChange={() => toggle("backgrounds", item.id)} /><span>{item.label}</span></label>)}
        </div>
      </details>
    </section>
  );
}
