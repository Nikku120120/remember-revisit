import { redirect } from "next/navigation";
import { LabelsProvider } from "@/lib/use-labels";
import { resolveLabels } from "@/lib/labels";
import { BottomNav } from "@/components/bottom-nav";
import { requireSession } from "@/server/auth/guards";

export default async function ShellLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  if (session.profile.mustChangePassword) redirect("/change-password");
  if (session.profile.role !== "app_admin" && session.org?.status !== "approved") {
    redirect("/status");
  }

  return (
    <LabelsProvider labels={resolveLabels(session.org?.labels)}>
      <div className="flex flex-1 flex-col">{children}</div>
      <BottomNav role={session.profile.role} />
    </LabelsProvider>
  );
}
