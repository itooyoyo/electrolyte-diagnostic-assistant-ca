import Image from "next/image";
import type { CalciumStatus } from "@/lib/types";

export function CalciumNavigatorCharacter({ status = "normal" }: { status?: CalciumStatus }) {
  return (
    <div className={`navigator ${status}`}>
      <span className="character-aura" aria-hidden="true" />
      <Image
        src="/guide-character.png"
        alt="Medical Hub救急シリーズの診療ガイド"
        width={520}
        height={467}
        priority={status === "normal"}
      />
      <span className="calcium-node" aria-hidden="true">Ca</span>
    </div>
  );
}
