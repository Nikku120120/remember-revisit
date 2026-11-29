"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError } from "@/components/form-field";
import { loginSchema, type LoginInput } from "@/lib/validators";
import { loginAction } from "@/server/actions/auth";

export function LoginForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string>();
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setFormError(undefined);
    const result = await loginAction(values);
    if (result?.ok === false) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FormError message={formError} />
      <Field label="Username" error={form.formState.errors.username?.message}>
        <Input autoComplete="username" {...form.register("username")} />
      </Field>
      <Field label="Password" error={form.formState.errors.password?.message}>
        <Input type="password" autoComplete="current-password" {...form.register("password")} />
      </Field>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-center text-base">
        <Link className="font-medium text-primary underline-offset-4 hover:underline" href="/register">
          Register your organization
        </Link>
      </p>
    </form>
  );
}
