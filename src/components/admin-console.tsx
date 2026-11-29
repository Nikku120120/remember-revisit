"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError } from "@/components/form-field";
import { formatWhen } from "@/lib/dates";
import { createMemberSchema } from "@/lib/validators";
import {
  createOrgAdminAction,
  resetPasswordAction,
  setOrgStatusAction,
} from "@/server/actions/admin";
import type { OrgStatus } from "@/server/db/schema";

export type OrgCard = {
  id: string;
  name: string;
  city: string;
  phone: string;
  status: OrgStatus;
  createdAt: string;
  admins: { userId: string; fullName: string; username: string; isActive: boolean }[];
};

const filters: { id: "all" | OrgStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "suspended", label: "Suspended" },
];

const statusClass: Record<OrgStatus, string> = {
  pending: "bg-amber-100 text-amber-950",
  approved: "bg-emerald-100 text-emerald-950",
  rejected: "bg-red-100 text-red-950",
  suspended: "bg-stone-200 text-stone-900",
};

export function AdminConsole({
  orgs,
  status,
  page,
  pageCount,
}: {
  orgs: OrgCard[];
  status: "all" | OrgStatus;
  page: number;
  pageCount: number;
}) {
  const router = useRouter();
  const [revealed, setRevealed] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const form = useForm({
    resolver: zodResolver(createMemberSchema),
    defaultValues: { orgId: orgs[0]?.id ?? "", fullName: "", username: "" },
  });

  async function changeStatus(orgId: string, next: OrgStatus) {
    setError(undefined);
    const result = await setOrgStatusAction({ orgId, status: next });
    if (!result.ok) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Organization updated");
    router.refresh();
  }

  async function reset(userId: string) {
    setError(undefined);
    const result = await resetPasswordAction({ userId });
    if (!result.ok) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    setRevealed(result.temporaryPassword);
    toast.success("Temporary password created");
  }

  async function createAdmin(values: { orgId: string; fullName: string; username: string }) {
    setError(undefined);
    const result = await createOrgAdminAction(values);
    if (!result.ok) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    setRevealed(result.temporaryPassword);
    form.reset({ orgId: values.orgId, fullName: "", username: "" });
    toast.success("Admin created");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <FormError message={error} />
      {revealed ? (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-4" role="status">
          <h2 className="text-lg font-semibold text-amber-950">Temporary password</h2>
          <p className="mt-2 break-all font-mono text-lg text-amber-950">{revealed}</p>
          <p className="mt-2 text-sm text-amber-950">
            Shown once. Hand it over in person or by phone. Ask them to prove who they are first. They must choose a new password at the next sign-in.
          </p>
          <Button type="button" variant="outline" className="mt-3" onClick={() => setRevealed(null)}>
            Hide password
          </Button>
        </section>
      ) : null}

      <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Filter by status">
        {filters.map((filter) => {
          const href = filter.id === "all" ? "/admin" : `/admin?status=${filter.id}`;
          const active = status === filter.id;
          return (
            <Link
              key={filter.id}
              href={href}
              className={`inline-flex h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium ${active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
              aria-current={active ? "true" : undefined}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      {orgs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-base text-muted-foreground">
          No organizations in this list.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {orgs.map((org) => (
            <li key={org.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{org.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {org.city} · {org.phone}
                  </p>
                  <p className="text-sm text-muted-foreground">{formatWhen(org.createdAt)}</p>
                </div>
                <Badge className={statusClass[org.status]}>{org.status}</Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {org.status !== "approved" ? (
                  <Button type="button" onClick={() => changeStatus(org.id, "approved")}>
                    Approve
                  </Button>
                ) : null}
                {org.status !== "rejected" ? (
                  <Button type="button" variant="outline" onClick={() => changeStatus(org.id, "rejected")}>
                    Reject
                  </Button>
                ) : null}
                {org.status !== "suspended" ? (
                  <Button type="button" variant="outline" onClick={() => changeStatus(org.id, "suspended")}>
                    Suspend
                  </Button>
                ) : null}
              </div>
              <ul className="mt-4 flex flex-col gap-3">
                {org.admins.length === 0 ? (
                  <li className="text-sm text-muted-foreground">No admins yet.</li>
                ) : (
                  org.admins.map((admin) => (
                    <li key={admin.userId} className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">{admin.fullName}</p>
                        <p className="text-sm text-muted-foreground">
                          {admin.username}
                          {admin.isActive ? "" : " · inactive"}
                        </p>
                      </div>
                      <Button type="button" variant="outline" className="h-11 px-3" onClick={() => reset(admin.userId)}>
                        Reset password
                      </Button>
                    </li>
                  ))
                )}
              </ul>
            </li>
          ))}
        </ul>
      )}

      {pageCount > 1 ? (
        <div className="flex items-center justify-between">
          <Link
            className={page <= 1 ? "pointer-events-none text-muted-foreground" : "font-medium text-primary"}
            href={pageLink(status, page - 1)}
            aria-disabled={page <= 1}
          >
            Previous
          </Link>
          <span className="text-sm text-muted-foreground">
            Page {page} of {pageCount}
          </span>
          <Link
            className={page >= pageCount ? "pointer-events-none text-muted-foreground" : "font-medium text-primary"}
            href={pageLink(status, page + 1)}
            aria-disabled={page >= pageCount}
          >
            Next
          </Link>
        </div>
      ) : null}

      <form className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4" onSubmit={form.handleSubmit(createAdmin)}>
        <h2 className="text-lg font-semibold">Create an organization admin</h2>
        <p className="text-sm text-muted-foreground">
          The temporary password is shown once. The platform owner should confirm who they are handing it to.
        </p>
        <Field label="Organization" error={form.formState.errors.orgId?.message}>
          <select
            className="h-12 rounded-lg border border-input bg-background px-3 text-base"
            {...form.register("orgId")}
          >
            {orgs.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Full name" error={form.formState.errors.fullName?.message}>
          <Input {...form.register("fullName")} />
        </Field>
        <Field label="Username" error={form.formState.errors.username?.message}>
          <Input autoComplete="off" {...form.register("username")} />
        </Field>
        <Button type="submit" disabled={form.formState.isSubmitting || orgs.length === 0}>
          {form.formState.isSubmitting ? "Creating…" : "Create admin"}
        </Button>
      </form>
    </div>
  );
}

function pageLink(status: "all" | OrgStatus, page: number) {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin?${query}` : "/admin";
}
