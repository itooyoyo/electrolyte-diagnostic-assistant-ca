"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const storageKey = "calcium-character-preferences";

export function CharacterGuide({ message, placement = "hero" }: { message: string; placement?: "hero" | "diagnostic" }) {
  const [visible, setVisible] = useState(true);
  const [messageVisible, setMessageVisible] = useState(true);

  useEffect(() => {
    const reset = () => {
      setVisible(true);
      setMessageVisible(true);
    };
    window.addEventListener("calcium:new-case", reset);
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return () => window.removeEventListener("calcium:new-case", reset);
    try {
      const preferences = JSON.parse(saved) as { visible?: boolean; messageVisible?: boolean };
      const timer = window.setTimeout(() => {
        setVisible(preferences.visible ?? true);
        setMessageVisible(preferences.messageVisible ?? true);
      }, 0);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener("calcium:new-case", reset);
      };
    } catch {
      window.localStorage.removeItem(storageKey);
      return () => window.removeEventListener("calcium:new-case", reset);
    }
  }, []);

  const save = (nextVisible: boolean, nextMessageVisible: boolean) => {
    setVisible(nextVisible);
    setMessageVisible(nextMessageVisible);
    window.localStorage.setItem(storageKey, JSON.stringify({ visible: nextVisible, messageVisible: nextMessageVisible }));
  };

  return (
    <aside className={`character-guide character-guide-${placement} ${visible ? "" : "is-hidden"}`} aria-label="医療AIナビゲーター">
      <div className="character-guide-controls">
        <button type="button" aria-pressed={!visible} onClick={() => save(!visible, messageVisible)}>{visible ? "AIを非表示" : "AIを表示"}</button>
        {visible && <button type="button" aria-pressed={!messageVisible} onClick={() => save(visible, !messageVisible)}>{messageVisible ? "セリフOFF" : "セリフON"}</button>}
      </div>
      {visible && <>
        {messageVisible && <p className="character-bubble"><strong>診療ガイド</strong><span>{message}</span></p>}
        <Image
          className="character-3head"
          src="/medical-ai-commander-3head.png"
          alt="ブラックアーマーと青いバイザーを備えた小型の医療AIナビゲーター"
          width={953}
          height={1650}
          priority={placement === "hero"}
        />
      </>}
    </aside>
  );
}
