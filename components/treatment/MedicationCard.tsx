import { universalSafety } from "@/data/treatment/treatmentData";
import type { Medication } from "@/lib/treatment/types";

function List({ title, items }: { title: string; items: string[] }) {
  return <div><h5>{title}</h5><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></div>;
}

export function MedicationCard({ medication }: { medication: Medication }) {
  return (
    <details className="treatment-medication">
      <summary><span>{medication.name}</span><small>{medication.purpose}</small></summary>
      <div className="medication-body">
        <List title="適応となる病態" items={medication.indications} />
        {medication.referenceDose && <List title="資料由来の参考用量" items={medication.referenceDose} />}
        <div className="medication-facts">
          {medication.route && <p><b>投与経路</b>{medication.route}</p>}
          {medication.onset && <p><b>効果発現</b>{medication.onset}</p>}
          {medication.duration && <p><b>効果持続</b>{medication.duration}</p>}
        </div>
        <div className="medication-columns">
          <List title="投与前確認" items={medication.before} />
          <List title="投与中モニタリング" items={medication.monitoring} />
        </div>
        <List title="重大な注意" items={medication.cautions} />
        {medication.sourceNote && <p className="source-note">{medication.sourceNote}</p>}
        {medication.conflict && <div className="treatment-conflict"><strong>資料内で記載に相違あり</strong><p>{medication.conflict}</p></div>}
        <p className="medication-safety">{universalSafety}</p>
      </div>
    </details>
  );
}

