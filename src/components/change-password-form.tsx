"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError } from "@/components/form-field";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/validators";
import { changePasswordAction } from "@/server/actions/auth";

export function ChangePasswordForm({ forced }: { forced: boolean }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string>();
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: ChangePasswordInput) {
    setFormError(undefined);
    const result = await changePasswordAction(values);
    if (result?.ok === false) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Password updated");
    router.refresh();
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      {forced ? (
        <p className="rounded-lg bg-amber-100 px-3 py-3 text-base text-amber-950">
          Set a new password before continuing. A temporary password is shown only once.
        </p>
      ) : null}
      <FormError message={formError} />
      <Field label="Current password" error={form.formState.errors.currentPassword?.message}>
        <Input type="password" autoComplete="current-password" {...form.register("currentPassword")} />
      </Field>
      <Field
        label="New password"
        hint="At least 10 characters."
        error={form.formState.errors.newPassword?.message}
      >
        <Input type="password" autoComplete="new-password" {...form.register("newPassword")} />
      </Field>
      <Field label="Confirm new password" error={form.formState.errors.confirmPassword?.message}>
        <Input type="password" autoComplete="new-password" {...form.register("confirmPassword")} />
      </Field>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving…" : "Update password"}
      </Button>
    </form>
  );
}
