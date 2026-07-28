import type { CalciumStatus } from "@/lib/types";

export function CalciumNavigatorCharacter({ status = "normal" }: { status?: CalciumStatus }) {
  return (
    <div className={`navigator ${status}`} role="img" aria-label="カルシウム評価を案内する医療ナビゲーター">
      <div className="antenna" />
      <div className="helmet">
        <div className="visor"><i /><i /></div>
        <div className="mask">+</div>
      </div>
      <div className="body"><div className="core">Ca</div></div>
    </div>
  );
}
