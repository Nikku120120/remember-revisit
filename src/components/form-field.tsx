import { cn } from "cn";

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2 text-base font-medium">
      <span>{label}</span>
      {children}
      {hint ? <span className="text-sm font-normal text-muted-foreground">{hint}</span> : null}
      {error ? (
        <span className="text-sm font-normal text-destructive" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className={cn("rounded-lg bg-destructive/10 px-3 py-2 text-base text-destructive")} role="alert">
      {message}
    </p>
  );
}
