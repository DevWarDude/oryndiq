"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";

const themes = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;

function subscribe() {
  return () => undefined;
}

export function ThemeSwitcher() {
  const { theme, setTheme, forcedTheme } = useTheme();

  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <div
      role="group"
      aria-label="Appearance"
      className="inline-flex items-center gap-1 rounded-panel border border-line bg-subtle p-1"
    >
      {themes.map((option) => {
        const isActive = mounted && theme === option.value;

        return (
          <button
            key={option.value}
            type="button"
            disabled={!mounted || Boolean(forcedTheme)}
            aria-pressed={isActive}
            onClick={() => setTheme(option.value)}
            className={`min-h-9 rounded-md px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed ${
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-surface hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
