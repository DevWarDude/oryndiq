import type { ComponentProps, ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FormFieldProps = Omit<ComponentProps<typeof Input>, "id"> & {
  id: string;
  label: string;
  description?: string;
  error?: string;
  labelAction?: ReactNode;
  trailing?: ReactNode;
};

export function FormField({
  id,
  label,
  description,
  error,
  labelAction,
  trailing,
  required,
  className,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  ...props
}: FormFieldProps) {
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;

  const accessibleDescription = [
    describedBy,
    description ? descriptionId : undefined,
    error ? errorId : undefined,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={id} className="text-sm font-semibold text-foreground">
          {label}

          {required && (
            <span aria-hidden="true" className="text-destructive">
              *
            </span>
          )}
        </Label>
        {labelAction}
      </div>

      <div className="relative">
        <Input
          {...props}
          id={id}
          required={required}
          aria-invalid={error ? true : invalid}
          aria-describedby={accessibleDescription || undefined}
          className={cn(
            "min-h-10 bg-card px-3 text-base sm:text-sm",
            "transition-colors placeholder:text-muted-foreground",
            trailing && "pr-12",
            className,
          )}
        />
        {trailing && (
          <div className="absolute inset-y-0 right-1 flex items-center">
            {trailing}
          </div>
        )}
      </div>

      {description && (
        <p
          id={descriptionId}
          className="text-xs leading-relaxed text-muted-foreground"
        >
          {description}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          className="text-xs font-medium leading-relaxed text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}
