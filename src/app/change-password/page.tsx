import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/change-password-form";
import { SignOutButton } from "@/components/sign-out-button";
import { requireSession } from "@/server/auth/guards";

export default async function ChangePasswordPage() {
  const session = await requireSession();
  if (!session.profile.mustChangePassword && session.profile.role !== "app_admin" && session.org?.status !== "approved") {
    redirect("/status");
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Change password</h1>
      </header>
      <ChangePasswordForm forced={session.profile.mustChangePassword} />
      <SignOutButton />
    </main>
  );
}
