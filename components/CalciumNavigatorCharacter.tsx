import Image from "next/image";
import type { CalciumStatus } from "@/lib/types";

export function CalciumNavigatorCharacter({ status = "normal" }: { status?: CalciumStatus }) {
  return (
    <div className={`navigator ${status}`}>
      <span className="character-aura" aria-hidden="true" />
      <Image
        src="/medical-ai-commander.png"
        alt="Medical Hub救急シリーズの診療ガイド"
        width={953}
        height={1651}
        priority={status === "normal"}
      />
    </div>
  );
}
