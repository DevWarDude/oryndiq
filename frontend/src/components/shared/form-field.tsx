import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FormFieldProps = Omit<ComponentProps<typeof Input>, "id"> & {
  id: string;
  label: string;
  description?: string;
  error?: string;
};

export function FormField({
  id,
  label,
  description,
  error,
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
      <Label htmlFor={id} className="text-sm font-semibold text-foreground">
        {label}

        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </Label>

      <Input
        {...props}
        id={id}
        required={required}
        aria-invalid={error ? true : invalid}
        aria-describedby={accessibleDescription || undefined}
        className={cn(
          "min-h-10 bg-card px-3 text-base sm:text-sm",
          "transition-colors placeholder:text-muted-foreground",
          className,
        )}
      />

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
