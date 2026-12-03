import { AppHeader } from "@/components/AppHeader";
import { HeroSection } from "@/components/HeroSection";
import { ClinicalPearls } from "@/components/ClinicalPearls";
import { Disclaimer } from "@/components/Disclaimer";
import { ActionCenter } from "@/components/action-center/ActionCenter";
import Link from "next/link";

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
          <Link href="/atlas">Ca・Pアトラスを開く →</Link>
          <p>同じタブ内のアトラスとの移動では入力をメモリ内に保持します。再読み込み・タブを閉じると消去されます。「新しい症例を開始」でも消去できます。保存・送信はしません。</p>
        </section>

        <ActionCenter />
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
