import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getOptionalSession } from "@/server/auth/guards";
import { pathFor } from "@/server/auth/permissions";

export default async function LoginPage() {
  const session = await getOptionalSession();
  if (session) redirect(pathFor(session));

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col justify-center gap-6 px-4 py-10">
      <header>
        <p className="text-sm font-medium text-primary">Remember</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-base text-muted-foreground">Use the username and password you were given. There is no email sign-in.</p>
      </header>
      <LoginForm />
    </main>
  );
}
