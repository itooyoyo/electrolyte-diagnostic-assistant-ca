import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "電解質異常診断支援（Ca）｜Medical Hub",
  description: "補正Ca、症状、緊急度、初期検査を整理する医療従事者向け診療支援ツール",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ja"><body>{children}</body></html>;
}
