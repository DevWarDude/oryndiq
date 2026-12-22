"use client";

import { ChevronDown, Settings, Download, Info } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export function InteractionsPreview() {
  return (
    <section className="mt-12 space-y-5">
      <header>
        <p className="font-mono text-xs uppercase tracking-widest text-primary">
          Design study 03
        </p>

        <h2 className="mt-2 text-2xl font-bold tracking-tight">
          Interaction and feedback
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          Accessible overlays and consistent application feedback.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-panel border border-border bg-card p-5">
          <h3 className="text-sm font-bold">Dialogs</h3>

          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Focused interactions with clear actions.
          </p>

          <div className="mt-5">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">Open dialog</Button>
              </DialogTrigger>

              <DialogContent>
                <DialogTitle>Website preferences</DialogTitle>

                <DialogDescription>
                  This is a preview of Oryndiq's dialog component. No website
                  data will be changed.
                </DialogDescription>

                <div className="mt-6 rounded-panel border border-border bg-subtle p-4">
                  <p className="text-sm font-semibold">example.com</p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Illustrative website
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>

                  <DialogClose asChild>
                    <Button onClick={() => toast.success("Preview completed")}>
                      Confirm
                    </Button>
                  </DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </article>

        <article className="rounded-panel border border-border bg-card p-5">
          <h3 className="text-sm font-bold">Dropdown menus</h3>

          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Compact and accessible action menus.
          </p>

          <div className="mt-5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  Website actions
                  <ChevronDown className="size-4" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="start">
                <DropdownMenuLabel>Preview actions</DropdownMenuLabel>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onSelect={() => toast.info("Settings preview selected")}
                >
                  <Settings />
                  Settings
                </DropdownMenuItem>

                <DropdownMenuItem
                  onSelect={() => toast.info("Export preview selected")}
                >
                  <Download />
                  Export data
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem disabled>
                  <Info />
                  Unavailable action
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </article>

        <article className="rounded-panel border border-border bg-card p-5">
          <h3 className="text-sm font-bold">Notifications</h3>

          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Immediate and understandable feedback.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() =>
                toast.success("Success preview", {
                  description: "The operation was successful.",
                })
              }
            >
              Success
            </Button>

            <Button
              variant="outline"
              onClick={() =>
                toast.error("Error preview", {
                  description: "Please try again.",
                })
              }
            >
              Error
            </Button>

            <Button
              variant="outline"
              onClick={() =>
                toast.info("Information preview", {
                  description: "No action is required.",
                })
              }
            >
              Info
            </Button>
          </div>
        </article>
      </div>
    </section>
  );
}
