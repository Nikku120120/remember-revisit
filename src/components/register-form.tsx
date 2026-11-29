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
import { labelPresets, presetChoices } from "@/lib/labels";
import { registerOrgSchema, type RegisterOrgInput } from "@/lib/validators";
import { registerAction } from "@/server/actions/auth";

export function RegisterForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string>();
  const form = useForm<RegisterOrgInput>({
    resolver: zodResolver(registerOrgSchema),
    defaultValues: {
      orgName: "",
      city: "",
      phone: "",
      preset: "generic",
      fullName: "",
      username: "",
      password: "",
      confirmPassword: "",
    },
  });
  const preset = form.watch("preset");
  const labels = labelPresets[preset];

  async function onSubmit(values: RegisterOrgInput) {
    setFormError(undefined);
    const result = await registerAction(values);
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
      <Field label="Organization name" error={form.formState.errors.orgName?.message}>
        <Input autoComplete="organization" {...form.register("orgName")} />
      </Field>
      <Field label="City" error={form.formState.errors.city?.message}>
        <Input autoComplete="address-level2" {...form.register("city")} />
      </Field>
      <Field
        label="Phone"
        hint="Spaces, +91, and a leading 0 are removed."
        error={form.formState.errors.phone?.message}
      >
        <Input inputMode="tel" autoComplete="tel" {...form.register("phone")} />
      </Field>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-base font-medium">Words this organization uses</legend>
        <div className="grid gap-2">
          {presetChoices.map((choice) => {
            const choiceLabels = labelPresets[choice.id];
            return (
              <label
                key={choice.id}
                className="flex min-h-12 items-start gap-3 rounded-lg border border-border px-3 py-3 has-checked:border-primary has-checked:bg-primary/5"
              >
                <input
                  type="radio"
                  className="mt-1 size-4"
                  value={choice.id}
                  {...form.register("preset")}
                />
                <span>
                  <span className="block font-medium">{choice.name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {choiceLabels.customer} · {choiceLabels.visit} · {choiceLabels.admin}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <Field label={`Your name (${labels.admin})`} error={form.formState.errors.fullName?.message}>
        <Input autoComplete="name" {...form.register("fullName")} />
      </Field>
      <Field label="Username" error={form.formState.errors.username?.message}>
        <Input autoComplete="username" {...form.register("username")} />
      </Field>
      <Field
        label="Password"
        hint="At least 10 characters. There is no email reset."
        error={form.formState.errors.password?.message}
      >
        <Input type="password" autoComplete="new-password" {...form.register("password")} />
      </Field>
      <Field label="Confirm password" error={form.formState.errors.confirmPassword?.message}>
        <Input type="password" autoComplete="new-password" {...form.register("confirmPassword")} />
      </Field>
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Creating…" : "Register organization"}
      </Button>
      <p className="text-center text-base">
        <Link className="font-medium text-primary underline-offset-4 hover:underline" href="/login">
          Already have a username? Sign in
        </Link>
      </p>
    </form>
  );
}
