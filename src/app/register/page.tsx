import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/register-form";
import { getOptionalSession } from "@/server/auth/guards";
import { pathFor } from "@/server/auth/permissions";

export default async function RegisterPage() {
  const session = await getOptionalSession();
  if (session) redirect(pathFor(session));

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-8">
      <header>
        <p className="text-sm font-medium text-primary">Remember</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Register your organization</h1>
        <p className="mt-2 text-base text-muted-foreground">
          The first admin can sign in right away. The organization stays pending until the platform owner approves it.
        </p>
      </header>
      <RegisterForm />
    </main>
  );
}
