"use client";
import { createContext, useContext, useState, type Dispatch, type SetStateAction, type ReactNode } from "react";
import { createEmptyActionCenterInput } from "@/lib/action-center/actionCenterLogic";
import type { ActionCenterInput } from "@/lib/action-center/types";

const Session = createContext<{ input: ActionCenterInput; setInput: Dispatch<SetStateAction<ActionCenterInput>> } | null>(null);

// React state only: no storage, URL serialization, or network side effect.
export function DiagnosisSession({ children }: { children: ReactNode }) {
  const [input, setInput] = useState<ActionCenterInput>(createEmptyActionCenterInput);
  return <Session.Provider value={{ input, setInput }}>{children}</Session.Provider>;
}

export function useDiagnosisSession() {
  const session = useContext(Session);
  if (!session) throw new Error("DiagnosisSession provider is required");
  return session;
}
