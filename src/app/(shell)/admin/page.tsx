import { redirect } from "next/navigation";
import { AdminConsole, type OrgCard } from "@/components/admin-console";
import { requireSession } from "@/server/auth/guards";
import { listOrganizations } from "@/server/data/members";
import type { OrgStatus } from "@/server/db/schema";

const statuses: OrgStatus[] = ["pending", "approved", "rejected", "suspended"];

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const session = await requireSession();
  if (session.profile.role !== "app_admin") redirect("/home");
  const params = await searchParams;
  const status = statuses.find((item) => item === params.status) ?? "all";
  const page = Number(params.page ?? "1");
  const result = await listOrganizations(session, {
    status: status === "all" ? undefined : status,
    page: Number.isFinite(page) ? page : 1,
  });
  const orgs: OrgCard[] = result.items.map((item) => ({
    id: item.id,
    name: item.name,
    city: item.city,
    phone: item.phone,
    status: item.status,
    createdAt: item.createdAt.toISOString(),
    admins: item.admins,
  }));

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-6 pb-28">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Organizations</h1>
        <p className="mt-2 text-base text-muted-foreground">
          Approve a new organization before its admins can add people or records. Reset a password only after you know who you are giving it to.
        </p>
      </header>
      <AdminConsole orgs={orgs} status={status} page={result.page} pageCount={result.pageCount} />
    </main>
  );
}
