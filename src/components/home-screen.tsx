"use client";

import { useLabels } from "@/lib/use-labels";

export function HomeScreen({ name, orgName }: { name: string; orgName: string }) {
  const labels = useLabels();
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-6 pb-28">
      <header>
        <p className="text-sm font-medium text-primary">{orgName}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Hello, {name}</h1>
        <p className="mt-2 text-base text-muted-foreground">
          Phone search, today&apos;s {labels.visits.toLowerCase()}, and follow-ups arrive in the next update.
        </p>
      </header>
      <section className="rounded-xl border border-border bg-card p-4" aria-label="Coming next">
        <h2 className="text-lg font-semibold">Quick actions</h2>
        <p className="mt-2 text-base text-muted-foreground">
          New {labels.customer.toLowerCase()} and the follow-up list are not available yet.
        </p>
      </section>
    </main>
  );
}
