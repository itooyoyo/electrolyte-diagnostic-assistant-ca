import { AppHeader } from "@/components/AppHeader";
import { HeroSection } from "@/components/HeroSection";
import { ClinicalPearls } from "@/components/ClinicalPearls";
import { Disclaimer } from "@/components/Disclaimer";
import { DifferentialNavigator } from "@/components/DifferentialNavigator";
import { TreatmentGuide } from "@/components/treatment/TreatmentGuide";
import { ClinicalWorkflow } from "@/components/workflow/ClinicalWorkflow";
import { ActionCenter } from "@/components/action-center/ActionCenter";

export default function Home() {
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
          <a href="#step1"><span>01</span><strong>Initial Assessment</strong><small>数値・Red Flag・初期対応</small></a>
          <a href="#step1"><span>02</span><strong>Differential Navigator</strong><small>PTH分岐・原因鑑別</small></a>
          <a href="#treatment-guide"><span>03</span><strong>Treatment Guide</strong><small>高Ca・低Ca治療支援</small></a>
          <a href="#clinical-workflow"><span>04</span><strong>Clinical Workflow</strong><small>評価から紹介まで8 Step</small></a>
        </section>

        <ActionCenter />
        <ClinicalWorkflow />
        <DifferentialNavigator />
        <TreatmentGuide />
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
