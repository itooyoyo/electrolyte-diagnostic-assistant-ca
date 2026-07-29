import { AppHeader } from "@/components/AppHeader";
import { HeroSection } from "@/components/HeroSection";
import { ClinicalPearls } from "@/components/ClinicalPearls";
import { Disclaimer } from "@/components/Disclaimer";
import { TreatmentGuide } from "@/components/treatment/TreatmentGuide";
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

        <ActionCenter />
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
