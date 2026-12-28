"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { LoaderCircle } from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";

import { getApiErrorMessage } from "@/lib/api/client";

import type { CurrentUser } from "@/features/auth/api";

import { SESSION_QUERY_KEY, verifySession } from "@/features/auth/session";

import { subscribeToSessionChanges } from "@/features/auth/session-events";

const CurrentUserContext = createContext<CurrentUser | null>(null);

export function useCurrentUser(): CurrentUser {
  const user = useContext(CurrentUserContext);

  if (!user) {
    throw new Error("useCurrentUser requires an authenticated session.");
  }

  return user;
}

function SessionStatus({
  title,
  description,
  retry,
}: {
  title: string;
  description: string;
  retry?: () => void;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6 text-foreground">
      <section className="w-full max-w-sm text-center">
        <div className="mb-8 flex justify-center">
          <BrandLogo />
        </div>

        {!retry && (
          <LoaderCircle
            className="mx-auto mb-4 size-6 animate-spin text-primary"
            aria-hidden="true"
          />
        )}

        <div role={retry ? "alert" : "status"}>
          <h1 className="text-xl font-bold tracking-tight">{title}</h1>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        </div>

        {retry && (
          <Button type="button" onClick={retry} className="mt-6">
            Try again
          </Button>
        )}
      </section>
    </main>
  );
}

export function SessionGate({ children }: { children: ReactNode }) {
  const client = useQueryClient();

  const {
    data: user,
    error,
    isError,
    isPending,
    isFetching,
    isSuccess,
    isFetchedAfterMount,
    refetch,
  } = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: ({ signal }) => verifySession(client, signal),

    staleTime: 0,
    gcTime: 0,
    retry: false,
    networkMode: "always",

    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });

  useEffect(() => {
    if (isFetchedAfterMount && isSuccess && !isFetching && user === null) {
      window.location.replace("/login");
    }
  }, [isFetchedAfterMount, isSuccess, isFetching, user]);

  useEffect(() => {
    const reload = () => window.location.reload();

    const unsubscribe = subscribeToSessionChanges(reload);

    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        reload();
      }
    }

    window.addEventListener("pageshow", handlePageShow);

    return () => {
      unsubscribe();

      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  if (!isFetchedAfterMount || isPending || isFetching) {
    return (
      <SessionStatus
        title="Checking your session"
        description="Verifying access to your Oryndiq workspace."
      />
    );
  }

  if (isError) {
    return (
      <SessionStatus
        title="Unable to verify your session"
        description={getApiErrorMessage(error)}
        retry={() => {
          void refetch();
        }}
      />
    );
  }

  if (!user) {
    return (
      <SessionStatus
        title="Redirecting to sign in"
        description="Please sign in to access your workspace."
      />
    );
  }

  return (
    <CurrentUserContext.Provider key={user.id} value={user}>
      {children}
    </CurrentUserContext.Provider>
  );
}
