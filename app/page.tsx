"use client";

import { useMemo, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { HeroSection } from "@/components/HeroSection";
import { CalciumInputPanel } from "@/components/CalciumInputPanel";
import { SymptomChecklist } from "@/components/SymptomChecklist";
import { ResultSummary } from "@/components/ResultSummary";
import { InitialManagement } from "@/components/InitialManagement";
import { RecommendedTests } from "@/components/RecommendedTests";
import { ClinicalPearls } from "@/components/ClinicalPearls";
import { Disclaimer } from "@/components/Disclaimer";
import { assessCalcium } from "@/lib/assessment";
import type { FormState } from "@/lib/types";

const emptyForm: FormState = {
  totalCalcium: "",
  albumin: "",
  ionizedCalcium: "",
  egfr: "",
  creatinine: "",
  findings: [],
  backgrounds: [],
};

export default function Home() {
  const [form, setForm] = useState<FormState>(emptyForm);
  const assessment = useMemo(() => assessCalcium(form), [form]);

  return (
    <>
      <AppHeader />
      <main>
        <HeroSection />
        <section id="about" className="section intro">
          <div>
            <p className="eyebrow">ABOUT THIS TOOL</p>
            <h2>30秒で、初期対応の軸をつくる</h2>
          </div>
          <p>成人のカルシウム異常について、補正Ca、症状、緊急度、初期検査を整理する医療従事者向け診療支援ツールです。確定診断ではなく、救急外来・病棟で「次に何を確認するか」を揃えます。</p>
        </section>

        <section className="series-flow" aria-label="評価の3ステップ">
          <div><span>STEP 1</span><strong>数値を確認</strong><small>総Ca・Alb・イオン化Ca</small></div>
          <div><span>STEP 2</span><strong>Red Flag</strong><small>症状・心電図・循環</small></div>
          <div><span>STEP 3</span><strong>初期対応</strong><small>緊急度・対応・次の検査</small></div>
        </section>

        <div className="workspace">
          <div className="input-column">
            <CalciumInputPanel form={form} onChange={setForm} />
            <SymptomChecklist form={form} onChange={setForm} />
            <button className="reset-button" type="button" onClick={() => setForm(emptyForm)}>
              入力をリセット
            </button>
          </div>
          <ResultSummary assessment={assessment} form={form} />
        </div>

        <div className="next-actions">
          <InitialManagement assessment={assessment} />
          <RecommendedTests assessment={assessment} />
        </div>
        <ClinicalPearls />
        <Disclaimer />
      </main>
      <footer>
        <div><strong>Dr. Ito Medical Apps</strong><span>Medical Hub · Emergency Series</span></div>
        <p>Calcium Disorder Navigator · 医療従事者向け診療支援</p>
      </footer>
    </>
  );
}
