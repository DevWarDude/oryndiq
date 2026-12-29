"use client";

import Link from "next/link";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { notifySessionChange } from "@/features/auth/session-events";
import {
  parseEmailLinkFragment,
  type EmailLinkResult,
} from "@/features/auth/email-link";

import {
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  Eye,
  EyeOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";

import { ApiError, getApiErrorMessage } from "@/lib/api/client";

import {
  confirmEmail,
  forgotPassword,
  login,
  register,
  resendVerification,
  resetPassword,
} from "@/features/auth/api";

import {
  validateAuthForm,
  type AuthFieldErrors,
  type AuthFieldName,
  type AuthMode,
} from "@/features/auth/validation";

type AuthLink = {
  href: string;
  label: string;
};

type FormDefinition = {
  title: string;
  description: string;
  submitLabel: string;
  fields: AuthFieldName[];
  successTitle: string;
  successDescription: string;
  successLink?: AuthLink;
  links: AuthLink[];
};

const definitions: Record<AuthMode, FormDefinition> = {
  login: {
    title: "Welcome back",
    description: "Sign in to your Oryndiq workspace.",
    submitLabel: "Sign in",
    fields: ["email", "password"],
    successTitle: "You're signed in",
    successDescription: "Your account has been authenticated successfully.",
    links: [
      { href: "/forgot-password", label: "Forgot password?" },
      { href: "/register", label: "Create an account" },
      { href: "/resend-verification", label: "Resend verification email" },
    ],
  },

  register: {
    title: "Create your account",
    description: "Get started with meaningful website analytics.",
    submitLabel: "Create account",
    fields: ["email", "password", "confirmPassword"],
    successTitle: "Check your email",
    successDescription:
      "Check your inbox for a verification link before signing in.",
    links: [
      { href: "/login", label: "Already have an account? Sign in" },
      { href: "/resend-verification", label: "Resend verification email" },
    ],
  },

  "verify-email": {
    title: "Verify your email",
    description:
      "Open the verification link in your email to activate your account.",
    submitLabel: "Verify email",
    fields: ["userId", "token"],
    successTitle: "Email verified",
    successDescription:
      "Your email address has been verified. You can now sign in.",
    successLink: {
      href: "/login",
      label: "Continue to sign in",
    },
    links: [
      {
        href: "/resend-verification",
        label: "Request another verification email",
      },
      { href: "/login", label: "Back to sign in" },
    ],
  },

  "resend-verification": {
    title: "Resend verification",
    description: "Request another email to verify your account.",
    submitLabel: "Send verification email",
    fields: ["email"],
    successTitle: "Request received",
    successDescription:
      "If an unverified account exists, we will send a verification link. Check your inbox.",
    links: [{ href: "/login", label: "Back to sign in" }],
  },

  "forgot-password": {
    title: "Forgot your password?",
    description: "Enter your email address to request password recovery.",
    submitLabel: "Send reset instructions",
    fields: ["email"],
    successTitle: "Check your inbox",
    successDescription:
      "If an eligible account exists, we will send a password reset link. Check your inbox.",
    links: [{ href: "/login", label: "Back to sign in" }],
  },

  "reset-password": {
    title: "Set a new password",
    description: "Choose a new password using the reset link in your email.",
    submitLabel: "Reset password",
    fields: ["userId", "token", "newPassword", "confirmPassword"],
    successTitle: "Password updated",
    successDescription:
      "Your password has been reset. Sign in using your new password.",
    successLink: {
      href: "/login",
      label: "Continue to sign in",
    },
    links: [
      { href: "/forgot-password", label: "Request a new reset link" },
      { href: "/login", label: "Back to sign in" },
    ],
  },
};

type FieldDefinition = {
  label: string;
  type: string;
  autoComplete: string;
  placeholder?: string;
  maxLength: number;
};

const fields: Record<AuthFieldName, FieldDefinition> = {
  email: {
    label: "Email address",
    type: "email",
    autoComplete: "email",
    placeholder: "you@example.com",
    maxLength: 256,
  },

  password: {
    label: "Password",
    type: "password",
    placeholder: "••••••••••••",
    autoComplete: "current-password",
    maxLength: 128,
  },

  confirmPassword: {
    label: "Confirm password",
    type: "password",
    placeholder: "••••••••••••",
    autoComplete: "new-password",
    maxLength: 128,
  },

  userId: {
    label: "User ID",
    type: "text",
    autoComplete: "off",
    placeholder: "Copy the user ID from your email",
    maxLength: 36,
  },

  token: {
    label: "Security token",
    type: "password",
    autoComplete: "off",
    placeholder: "Paste the token from your email",
    maxLength: 4096,
  },

  newPassword: {
    label: "New password",
    type: "password",
    placeholder: "••••••••••••",
    autoComplete: "new-password",
    maxLength: 128,
  },
};

function getFormError(mode: AuthMode, error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "rate-limited" && error.retryAfterSeconds !== null) {
      return `${error.message} Try again in approximately ${error.retryAfterSeconds} seconds.`;
    }

    if (
      error.status === 400 &&
      error.code !== "csrf" &&
      (mode === "verify-email" || mode === "reset-password")
    ) {
      return "This link could not be verified. Check your email or request a new link.";
    }
  }

  return getApiErrorMessage(error);
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  return <AuthFormContent key={mode} mode={mode} />;
}

function AuthFormContent({ mode }: { mode: AuthMode }) {
  const definition = definitions[mode];

  const isEmailLinkMode = mode === "verify-email" || mode === "reset-password";

  const [emailLink, setEmailLink] = useState<EmailLinkResult | null>(null);

  const credentials =
    emailLink?.kind === "ready" ? emailLink.credentials : null;

  useEffect(() => {
    if (!isEmailLinkMode) {
      return;
    }

    let active = true;

    queueMicrotask(() => {
      if (!active) {
        return;
      }

      const fragment = window.location.hash;
      const result = parseEmailLinkFragment(fragment);

      if (fragment) {
        window.history.replaceState(
          window.history.state,
          "",
          window.location.pathname + window.location.search,
        );
      }

      setEmailLink(result);
    });

    return () => {
      active = false;
    };
  }, [isEmailLinkMode]);

  const queryClient = useQueryClient();

  const submitting = useRef(false);

  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);

  const [showPasswords, setShowPasswords] = useState<
    Partial<Record<AuthFieldName, boolean>>
  >({});

  const [errors, setErrors] = useState<AuthFieldErrors>({});

  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting.current || (isEmailLinkMode && !credentials)) {
      return;
    }

    const form = event.currentTarget;

    const formData = new FormData(form);

    if (credentials) {
      formData.set("userId", credentials.userId);
      formData.set("token", credentials.token);
    }

    const result = validateAuthForm(mode, formData);

    setErrors(result.errors);
    setFormError(null);

    if (!result.valid) {
      const firstField = Object.keys(result.errors)[0];

      document.getElementById(`auth-${firstField}`)?.focus();

      return;
    }

    const values = result.values;

    submitting.current = true;
    setPending(true);

    try {
      switch (mode) {
        case "login":
          await queryClient.cancelQueries();
          queryClient.clear();

          await login({
            email: values.email,
            password: values.password,
          });
          queryClient.clear();
          form.reset();
          notifySessionChange();
          window.location.replace("/dashboard");
          return;

        case "register":
          await register({
            email: values.email,
            password: values.password,
          });
          break;

        case "verify-email":
          await confirmEmail({
            userId: values.userId,
            token: values.token,
          });
          break;

        case "resend-verification":
          await resendVerification(values.email);
          break;

        case "forgot-password":
          await forgotPassword(values.email);
          break;

        case "reset-password":
          await resetPassword({
            userId: values.userId,
            token: values.token,
            newPassword: values.newPassword,
          });
          break;
      }

      form.reset();
      setShowPasswords({});

      if (isEmailLinkMode) {
        setEmailLink({ kind: "missing" });
      }

      setSuccess(true);
    } catch (error) {
      setFormError(getFormError(mode, error));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  if (success) {
    return (
      <section className="space-y-6">
        <div className="flex size-12 items-center justify-center rounded-full bg-accent text-success">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </div>

        <div role="status">
          <h1 className="text-3xl font-extrabold tracking-[-0.04em]">
            {definition.successTitle}
          </h1>

          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            {definition.successDescription}
          </p>
        </div>

        {definition.successLink && (
          <Link
            href={definition.successLink.href}
            className="flex min-h-11 items-center justify-center gap-2 rounded-panel bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
          >
            {definition.successLink.label}

            <ArrowRight className="size-4" />
          </Link>
        )}

        {mode !== "login" && (
          <Link
            href="/login"
            className="block text-center text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Back to sign in
          </Link>
        )}
      </section>
    );
  }

  if (isEmailLinkMode && emailLink === null) {
    return (
      <section role="status" className="space-y-3 py-8">
        <h1 className="text-2xl font-bold tracking-tight">
          Opening your link...
        </h1>

        <p className="text-sm text-muted-foreground">Getting things ready.</p>
      </section>
    );
  }

  if (isEmailLinkMode && !credentials) {
    const recovery = mode === "reset-password";

    return (
      <section className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {emailLink?.kind === "invalid"
              ? "This link is invalid"
              : "Open the link in your email"}
          </h1>

          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            {recovery
              ? "Open your password reset email to continue, or request a new link."
              : "Open your verification email to continue, or request a new link."}
          </p>
        </div>

        <Link
          href={recovery ? "/forgot-password" : "/resend-verification"}
          className="flex min-h-12 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          {recovery ? "Request a new reset link" : "Resend verification email"}
        </Link>

        <Link
          href="/login"
          className="block text-center text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Back to sign in
        </Link>
      </section>
    );
  }

  return (
    <section>
      <header className="mb-8">
        <p className="mb-3 font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-primary">
          Account access
        </p>

        <h1 className="text-3xl leading-tight font-extrabold tracking-[-0.045em] sm:text-4xl">
          {definition.title}
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {credentials
            ? mode === "verify-email"
              ? "Confirm your email address to activate your Oryndiq account."
              : "Choose a new password to regain access to your workspace."
            : definition.description}
        </p>
      </header>

      <form
        method="post"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={pending}
        className="space-y-5"
      >
        {formError && (
          <p
            role="alert"
            className="rounded-panel border border-destructive/30 bg-destructive/5 p-3 text-sm leading-relaxed text-destructive"
          >
            {formError}
          </p>
        )}

        <fieldset disabled={pending} className="min-w-0 space-y-5">
          {definition.fields
            .filter(
              (name) => !credentials || (name !== "userId" && name !== "token"),
            )
            .map((name) => {
              const field = fields[name];

              const isPassword =
                name === "password" ||
                name === "newPassword" ||
                name === "confirmPassword";

              const description =
                name === "newPassword" ||
                (name === "password" && mode === "register")
                  ? "Use between 15 and 128 characters."
                  : undefined;

              return (
                <FormField
                  key={name}
                  id={`auth-${name}`}
                  name={name}
                  label={field.label}
                  labelAction={
                    name === "password" && mode === "login" ? (
                      <Link
                        href="/forgot-password"
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Forgot password?
                      </Link>
                    ) : undefined
                  }
                  trailing={
                    isPassword ? (
                      <button
                        type="button"
                        aria-label={
                          showPasswords[name]
                            ? `Hide ${field.label.toLowerCase()}`
                            : `Show ${field.label.toLowerCase()}`
                        }
                        onClick={() =>
                          setShowPasswords((previous) => ({
                            ...previous,
                            [name]: !previous[name],
                          }))
                        }
                        className="flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        {showPasswords[name] ? (
                          <EyeOff className="size-4" aria-hidden="true" />
                        ) : (
                          <Eye className="size-4" aria-hidden="true" />
                        )}
                      </button>
                    ) : undefined
                  }
                  type={isPassword && showPasswords[name] ? "text" : field.type}
                  autoComplete={
                    name === "password" && mode === "register"
                      ? "new-password"
                      : field.autoComplete
                  }
                  placeholder={field.placeholder}
                  maxLength={field.maxLength}
                  description={description}
                  error={errors[name]}
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  className="min-h-12 rounded-lg"
                />
              );
            })}
        </fieldset>

        <Button
          type="submit"
          disabled={pending}
          className="min-h-12 w-full gap-2 rounded-lg font-semibold shadow-sm"
        >
          {pending ? (
            <>
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              Please wait...
            </>
          ) : (
            <>
              {definition.submitLabel}

              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-7 border-t border-border pt-6 text-center">
        {mode === "login" ? (
          <>
            <p className="text-sm text-muted-foreground">
              New to Oryndiq?{" "}
              <Link
                href="/register"
                className="font-bold text-primary hover:underline"
              >
                Create an account
              </Link>
            </p>

            <Link
              href="/resend-verification"
              className="mt-4 inline-block text-xs font-medium text-muted-foreground hover:text-primary"
            >
              Need another verification email?
            </Link>
          </>
        ) : (
          <div className="space-y-3">
            {definition.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block text-sm font-semibold text-primary hover:underline"
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
