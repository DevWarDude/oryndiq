"use client";

import { useRef, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { LogOut, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

import { ApiError, getApiErrorMessage } from "@/lib/api/client";

import { logout } from "@/features/auth/api";

import { notifySessionChange } from "@/features/auth/session-events";

export function LogoutButton() {
  const client = useQueryClient();
  const submitting = useRef(false);

  const [pending, setPending] = useState(false);

  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    if (submitting.current) {
      return;
    }

    submitting.current = true;
    setPending(true);
    setError(null);

    try {
      try {
        await logout();
      } catch (failure) {
        if (!(failure instanceof ApiError) || failure.status !== 401) {
          throw failure;
        }

        // An unauthorized response means no active session.
      }

      await client.cancelQueries();

      client.clear();

      notifySessionChange();

      window.location.replace("/login");
    } catch (failure) {
      setError(getApiErrorMessage(failure));

      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        aria-busy={pending}
        onClick={handleLogout}
        className="min-h-10 gap-2"
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="size-4" aria-hidden="true" />
        )}

        {pending ? "Signing out..." : "Sign out"}
      </Button>

      {error && (
        <p
          role="alert"
          className="max-w-xs text-xs leading-relaxed text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}
