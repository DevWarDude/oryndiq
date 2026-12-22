"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import { Menu, X } from "lucide-react";

export function MobileNavigation({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");

    function handleChange(event: MediaQueryListEvent) {
      if (event.matches) {
        setOpen(false);
      }
    }

    desktop.addEventListener("change", handleChange);

    return () => {
      desktop.removeEventListener("change", handleChange);
    };
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open navigation"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-panel border border-border bg-card text-foreground transition-colors hover:bg-accent lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />

        <Dialog.Content className="fixed inset-y-0 left-0 z-50 h-dvh w-72 max-w-[calc(100%_-_2rem)] overflow-y-auto border-r border-border bg-card text-card-foreground shadow-xl">
          <Dialog.Title className="sr-only">Dashboard navigation</Dialog.Title>

          <Dialog.Description className="sr-only">
            Navigate between workspace and analytics sections.
          </Dialog.Description>

          <Dialog.Close
            aria-label="Close navigation"
            className="absolute top-5 right-4 inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-5" aria-hidden="true" />
          </Dialog.Close>

          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
