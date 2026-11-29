"use client";

import { useLabels } from "@/lib/use-labels";
import { SignOutButton } from "@/components/sign-out-button";

const copy = {
  pending: "Awaiting approval",
  rejected: "Not approved",
  suspended: "Suspended",
} as const;

export function StatusScreen({
  status,
  orgName,
}: {
  status: "pending" | "rejected" | "suspended";
  orgName: string;
}) {
  const labels = useLabels();
  const detail =
    status === "pending"
      ? `You can sign in, but you cannot add ${labels.customer} records or ${labels.visit} records until the platform owner approves ${orgName}.`
      : status === "rejected"
        ? `${orgName} was not approved. Sign out, or contact the platform owner if this was a mistake.`
        : `${orgName} is suspended. The platform owner can restore access.`;

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col justify-center gap-6 px-4 py-10">
      <div>
        <p className="text-sm font-medium text-primary">Remember</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{copy[status]}</h1>
        <p className="mt-3 text-base text-muted-foreground">{detail}</p>
      </div>
      <SignOutButton />
    </main>
  );
}
