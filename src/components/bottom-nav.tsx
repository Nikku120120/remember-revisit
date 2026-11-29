"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLabels } from "@/lib/use-labels";
import { cn } from "cn";

const itemClass =
  "flex min-h-14 flex-1 flex-col items-center justify-center px-1 text-center text-sm font-medium";

export function BottomNav({ role }: { role: "app_admin" | "admin" | "staff" }) {
  const pathname = usePathname();
  const labels = useLabels();
  const items =
    role === "app_admin"
      ? [
          { href: "/admin", label: "Organizations" },
          { href: "/settings", label: "Settings" },
        ]
      : [
          { href: "/home", label: "Home" },
          { href: null, label: "Follow-ups" },
          { href: null, label: labels.customers },
          { href: "/settings", label: "Settings" },
        ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      aria-label="Primary"
    >
      <ul className="mx-auto flex max-w-lg">
        {items.map((item) => (
          <li key={item.label} className="flex-1">
            {item.href ? (
              <Link
                href={item.href}
                className={cn(
                  itemClass,
                  pathname === item.href ? "text-primary" : "text-muted-foreground",
                )}
                aria-current={pathname === item.href ? "page" : undefined}
              >
                {item.label}
              </Link>
            ) : (
              <button type="button" className={cn(itemClass, "text-muted-foreground/70")} disabled>
                {item.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
