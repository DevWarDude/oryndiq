"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { useCurrentUser } from "@/features/auth/components/session-gate";

import {
  rangeStorageKey,
  resolveAnalyticsPeriod,
  type AnalyticsPeriod,
  type RangePreference,
} from "../range";

type PeriodContextValue = {
  period: AnalyticsPeriod;
  choosePeriod: (preference: RangePreference) => void;
};

const PeriodContext = createContext<PeriodContextValue | null>(null);

function loadPreference(userId: string): RangePreference {
  try {
    const stored = window.sessionStorage.getItem(rangeStorageKey(userId));

    return resolveAnalyticsPeriod(stored ? JSON.parse(stored) : null)
      .preference;
  } catch {
    return resolveAnalyticsPeriod(null).preference;
  }
}

export function AnalyticsPeriodProvider({ children }: { children: ReactNode }) {
  const user = useCurrentUser();

  const [preference, setPreference] = useState<RangePreference>(() =>
    loadPreference(user.id),
  );

  const period = resolveAnalyticsPeriod(preference);

  function choosePeriod(next: RangePreference) {
    const resolved = resolveAnalyticsPeriod(next);

    setPreference(resolved.preference);

    try {
      window.sessionStorage.setItem(
        rangeStorageKey(user.id),
        JSON.stringify(resolved.preference),
      );
    } catch {
      // Keep the selection in memory if storage is unavailable.
    }
  }

  return (
    <PeriodContext.Provider value={{ period, choosePeriod }}>
      {children}
    </PeriodContext.Provider>
  );
}

export function useAnalyticsPeriod() {
  const context = useContext(PeriodContext);

  if (!context) {
    throw new Error("Analytics period requires AnalyticsPeriodProvider.");
  }

  return context;
}
