"use client";

import type { CSSProperties } from "react";
import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";

import {
  CircleCheck,
  CircleAlert,
  Info,
  TriangleAlert,
  LoaderCircle,
} from "lucide-react";

export function Toaster() {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-right"
      closeButton
      visibleToasts={3}
      duration={4000}
      icons={{
        success: <CircleCheck className="size-4 text-success" />,
        error: <CircleAlert className="size-4 text-destructive" />,
        info: <Info className="size-4 text-primary" />,
        warning: <TriangleAlert className="size-4" />,
        loading: <LoaderCircle className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          fontFamily: "var(--font-manrope)",
        } as CSSProperties
      }
      toastOptions={{
        classNames: {
          title: "font-semibold!",
          description: "text-muted-foreground!",
        },
      }}
    />
  );
}
