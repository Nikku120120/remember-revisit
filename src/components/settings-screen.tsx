"use client";

import Link from "next/link";
import { useLabels } from "@/lib/use-labels";
import { SignOutButton } from "@/components/sign-out-button";
import type { Role } from "@/server/auth/types";

export function SettingsScreen({
  fullName,
  username,
  role,
  orgName,
}: {
  fullName: string;
  username: string;
  role: Role;
  orgName: string | null;
}) {
  const labels = useLabels();
  const roleLabel =
    role === "app_admin" ? "Platform owner" : role === "admin" ? labels.admin : labels.staff;

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-6 pb-28">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-2 text-base text-muted-foreground">
          There is no email reset. Ask another {labels.admin.toLowerCase()}, or the platform owner, for a temporary password in person.
        </p>
      </header>
      <dl className="grid gap-3 rounded-xl border border-border bg-card p-4">
        <div>
          <dt className="text-sm text-muted-foreground">Name</dt>
          <dd className="text-base font-medium">{fullName}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Username</dt>
          <dd className="text-base font-medium">{username}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Role</dt>
          <dd className="text-base font-medium">{roleLabel}</dd>
        </div>
        {orgName ? (
          <div>
            <dt className="text-sm text-muted-foreground">Organization</dt>
            <dd className="text-base font-medium">{orgName}</dd>
          </div>
        ) : null}
      </dl>
      <Link
        href="/change-password"
        className="flex h-12 items-center justify-center rounded-lg border border-border bg-background text-base font-medium"
      >
        Change password
      </Link>
      <SignOutButton />
    </main>
  );
}
