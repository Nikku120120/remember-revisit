import { SettingsScreen } from "@/components/settings-screen";
import { requireSession } from "@/server/auth/guards";

export default async function SettingsPage() {
  const session = await requireSession();
  return (
    <SettingsScreen
      fullName={session.profile.fullName}
      username={session.profile.username}
      role={session.profile.role}
      orgName={session.org?.name ?? null}
    />
  );
}
