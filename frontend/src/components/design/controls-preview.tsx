import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";

function ControlsPanel({ theme }: { theme: "light" | "dark" }) {
  return (
    <section
      data-theme={theme}
      aria-label={`${theme} component preview`}
      className="min-w-0 rounded-panel border border-border bg-card p-5 text-foreground sm:p-6"
    >
      <div className="mb-6">
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {theme} appearance
        </p>

        <h3 className="mt-2 text-lg font-bold tracking-tight">
          Interactive components
        </h3>
      </div>

      <div className="space-y-8">
        <div className="space-y-3">
          <p className="text-sm font-semibold">Buttons</p>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button">Continue</Button>

            <Button type="button" variant="outline">
              Cancel
            </Button>

            <Button type="button" variant="secondary">
              Export
            </Button>

            <Button type="button" variant="ghost">
              Settings
            </Button>

            <Button type="button" variant="destructive">
              Delete
            </Button>

            <Button type="button" disabled>
              Unavailable
            </Button>
          </div>
        </div>

        <div className="space-y-5 border-t border-border pt-6">
          <p className="text-sm font-semibold">Form controls</p>

          <FormField
            id={`${theme}-website`}
            label="Website name"
            placeholder="My website"
            description="A recognizable name for your website."
            autoComplete="off"
            required
          />

          <FormField
            id={`${theme}-email`}
            label="Email address"
            type="email"
            defaultValue="invalid-email"
            error="Enter a valid email address."
            autoComplete="off"
          />

          <FormField
            id={`${theme}-identifier`}
            label="Tracking identifier"
            defaultValue="site-preview"
            description="This identifier cannot be edited."
            disabled
            className="font-mono text-xs"
          />
        </div>
      </div>
    </section>
  );
}

export function ControlsPreview() {
  return (
    <section className="mt-12 space-y-5">
      <header>
        <p className="font-mono text-xs uppercase tracking-widest text-primary">
          Design study 02
        </p>

        <h2 className="mt-2 text-2xl font-bold tracking-tight">
          Buttons and form controls
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          Consistent interactions across both appearances.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <ControlsPanel theme="light" />
        <ControlsPanel theme="dark" />
      </div>
    </section>
  );
}
