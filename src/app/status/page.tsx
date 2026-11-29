import { redirect } from "next/navigation";
import { LabelsProvider } from "@/lib/use-labels";
import { resolveLabels } from "@/lib/labels";
import { StatusScreen } from "@/components/status-screen";
import { pathFor, requireSession } from "@/server/auth/guards";

export default async function StatusPage() {
  const session = await requireSession();
  if (session.profile.mustChangePassword) redirect("/change-password");
  if (session.profile.role === "app_admin" || session.org?.status === "approved") {
    redirect(pathFor(session));
  }
  const status = session.org?.status;
  if (status !== "pending" && status !== "rejected" && status !== "suspended") {
    redirect("/login");
  }

  return (
    <LabelsProvider labels={resolveLabels(session.org?.labels)}>
      <StatusScreen status={status} orgName={session.org?.name ?? "This organization"} />
    </LabelsProvider>
  );
}
