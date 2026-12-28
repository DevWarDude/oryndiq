"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { DropdownMenu as DropdownPrimitive } from "radix-ui";

import { Sun, Moon, Monitor, Check } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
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

  const activeTheme = mounted ? (forcedTheme ?? theme ?? "system") : "system";

  const ActiveIcon =
    themes.find((option) => option.value === activeTheme)?.icon ?? Monitor;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Change appearance"
          title="Change appearance"
          disabled={!mounted || Boolean(forcedTheme)}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
        >
          <ActiveIcon className="size-[18px]" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownPrimitive.RadioGroup
          value={activeTheme}
          onValueChange={setTheme}
        >
          {themes.map((option) => (
            <DropdownPrimitive.RadioItem
              key={option.value}
              value={option.value}
              className="flex min-h-10 cursor-default select-none items-center gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
            >
              <option.icon
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />

              <span className="flex-1">{option.label}</span>

              <DropdownPrimitive.ItemIndicator>
                <Check className="size-4 text-primary" aria-hidden="true" />
              </DropdownPrimitive.ItemIndicator>
            </DropdownPrimitive.RadioItem>
          ))}
        </DropdownPrimitive.RadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
