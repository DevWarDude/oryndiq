"use client";

import { useRef, useState, type ReactElement, type FormEvent } from "react";

import { useQueryClient } from "@tanstack/react-query";

import {
  Globe,
  LoaderCircle,
  Pencil,
  PauseCircle,
  PlayCircle,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";

import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { ApiError, getApiErrorMessage } from "@/lib/api/client";

import { useCurrentUser } from "@/features/auth/components/session-gate";

import type { Site } from "../api";

import { saveSiteChange, type SiteChange } from "../mutations";

import {
  validateCreateSite,
  validateSiteName,
  type SiteFieldErrors,
} from "../validation";

type DialogProps = {
  trigger: ReactElement;
  onSaved?: () => void;
} & (
  | {
      action: "create";
      site?: never;
    }
  | {
      action: "rename" | "pause" | "resume";
      site: Site;
    }
);

const definitions = {
  create: {
    title: "Add a website",
    description: "Connect a website to your Oryndiq workspace.",
    submitLabel: "Add website",
    success: "Website added successfully.",
    icon: Globe,
  },
  rename: {
    title: "Rename website",
    description: "Change the display name of this website.",
    submitLabel: "Save changes",
    success: "Website renamed successfully.",
    icon: Pencil,
  },
  pause: {
    title: "Pause tracking?",
    description:
      "New tracking events will no longer be collected. Your existing analytics data will be preserved.",
    submitLabel: "Pause tracking",
    success: "Website tracking paused.",
    icon: PauseCircle,
  },
  resume: {
    title: "Resume tracking?",
    description: "Allow this website to collect tracking events again.",
    submitLabel: "Resume tracking",
    success: "Website tracking resumed.",
    icon: PlayCircle,
  },
} as const;

function readField(data: FormData, name: string): string {
  const value = data.get(name);

  return typeof value === "string" ? value : "";
}

export function SiteActionDialog(props: DialogProps) {
  const user = useCurrentUser();
  const client = useQueryClient();

  const definition = definitions[props.action];

  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const [errors, setErrors] = useState<SiteFieldErrors>({});

  const [error, setError] = useState<string | null>(null);

  const submitting = useRef(false);

  function handleOpenChange(next: boolean) {
    if (submitting.current) {
      return;
    }

    if (next) {
      setError(null);
      setErrors({});
    }

    setOpen(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting.current) {
      return;
    }

    const data = new FormData(event.currentTarget);

    setErrors({});
    setError(null);

    let change: SiteChange;

    switch (props.action) {
      case "create": {
        const result = validateCreateSite({
          name: readField(data, "name"),
          domain: readField(data, "domain"),
        });

        if (!result.valid) {
          setErrors(result.errors);
          return;
        }

        change = {
          kind: "create",
          input: result.values,
        };

        break;
      }

      case "rename": {
        const name = readField(data, "name").trim();
        const nameError = validateSiteName(name);

        if (nameError) {
          setErrors({ name: nameError });
          return;
        }

        change = {
          kind: "rename",
          siteId: props.site.id,
          name,
        };

        break;
      }

      case "pause":
      case "resume":
        change = {
          kind: props.action,
          siteId: props.site.id,
        };

        break;
    }

    submitting.current = true;
    setPending(true);

    try {
      await saveSiteChange(client, user.id, change);

      toast.success(definition.success);

      setOpen(false);
      props.onSaved?.();
    } catch (failure) {
      if (
        props.action === "create" &&
        failure instanceof ApiError &&
        failure.status === 409
      ) {
        setErrors({
          domain: "This domain is already registered in your workspace.",
        });
      } else {
        setError(getApiErrorMessage(failure));
      }
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{props.trigger}</DialogTrigger>

      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[460px]">
        <div className="space-y-4">
          <div className="flex size-12 items-center justify-center rounded-xl border border-border bg-accent text-primary">
            <definition.icon className="size-6" aria-hidden="true" />
          </div>

          <div>
            <DialogTitle className="text-xl font-bold tracking-tight">
              {definition.title}
            </DialogTitle>

            <DialogDescription className="mt-2 text-sm leading-6 text-muted-foreground">
              {definition.description}
            </DialogDescription>
          </div>
        </div>

        <form
          method="post"
          noValidate
          onSubmit={handleSubmit}
          aria-busy={pending}
          className="mt-2 space-y-5"
        >
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <fieldset disabled={pending} className="min-w-0 space-y-5">
            {(props.action === "create" || props.action === "rename") && (
              <FormField
                id="site-name"
                name="name"
                label="Website name"
                placeholder="My portfolio"
                defaultValue={props.site?.name ?? ""}
                maxLength={100}
                autoComplete="off"
                error={errors.name}
                required
                className="min-h-11"
              />
            )}

            {props.action === "create" && (
              <FormField
                id="site-domain"
                name="domain"
                label="Domain"
                placeholder="example.com"
                description="Enter the hostname without https:// or a path. The domain cannot be changed later."
                maxLength={253}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                error={errors.domain}
                required
                className="min-h-11"
              />
            )}

            {props.site && (
              <div className="rounded-lg border border-border bg-subtle p-4">
                <p className="break-words text-sm font-bold">
                  {props.site.name}
                </p>

                <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                  {props.site.domain}
                </p>
              </div>
            )}
          </fieldset>

          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={pending} className="gap-2">
              {pending && (
                <LoaderCircle
                  className="size-4 motion-safe:animate-spin"
                  aria-hidden="true"
                />
              )}

              {pending ? "Saving..." : definition.submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
