import { redirect } from "next/navigation";
import { HomeScreen } from "@/components/home-screen";
import { requireSession } from "@/server/auth/guards";

export default async function HomePage() {
  const session = await requireSession();
  if (session.profile.role === "app_admin") redirect("/admin");
  return <HomeScreen name={session.profile.fullName} orgName={session.org?.name ?? "Your organization"} />;
}
