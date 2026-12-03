import type { Metadata } from "next";
import "./globals.css";
import { AtlasNavigation } from "@/components/AtlasNavigation";
import { DiagnosisSession } from "@/components/DiagnosisSession";

export const metadata: Metadata = {
  title: "Ca・Pアトラス｜Ca診断支援",
  description: "Ca・P代謝の統合病態マップ・専門解説と、独立したCa異常診断支援",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ja"><body><DiagnosisSession><AtlasNavigation />{children}</DiagnosisSession></body></html>;
}
