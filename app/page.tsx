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
          <p className="eyebrow">ABOUT</p>
          <h2>カルシウム異常の初期評価を、ひとつの流れに</h2>
          <p>成人のカルシウム異常について、補正Ca、症状、緊急度、初期検査を整理する医療従事者向け診療支援ツールです。</p>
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

        <InitialManagement assessment={assessment} />
        <RecommendedTests assessment={assessment} />
        <ClinicalPearls />
        <Disclaimer />
      </main>
      <footer>Medical Hub · Calcium Disorder Navigator <span>入力データは保存・送信されません</span></footer>
    </>
  );
}
