import type { FormState } from "@/lib/types";

interface Props { form: FormState; onChange: (form: FormState) => void }
const fields = [
  ["totalCalcium", "総Ca", "mg/dL", "例：9.2", true],
  ["albumin", "Alb", "g/dL", "例：3.5", true],
  ["ionizedCalcium", "イオン化Ca", "mmol/L", "施設の単位を確認", false],
  ["egfr", "eGFR", "mL/min/1.73m²", "任意", false],
  ["creatinine", "血清Cr", "mg/dL", "任意", false],
] as const;

export function CalciumInputPanel({ form, onChange }: Props) {
  return (
    <section id="step1" className="panel">
      <div className="step-title"><span>STEP 1</span><div><h2>Ca異常の確認</h2><p>総CaとAlbから補正Caを算出します</p></div></div>
      <div className="field-grid">
        {fields.map(([key, label, unit, placeholder, required]) => (
          <label className={required ? "required field" : "field"} key={key}>
            <span>{label}<small>{unit}</small></span>
            <input type="number" inputMode="decimal" step="any" value={form[key]} placeholder={placeholder}
              aria-invalid={Boolean(key in (form as object) && false)}
              onChange={(e) => onChange({ ...form, [key]: e.target.value })} />
          </label>
        ))}
      </div>
      <p className="field-note">イオン化Caは施設基準値・単位を確認し、補正Caと別に評価してください。</p>
    </section>
  );
}
