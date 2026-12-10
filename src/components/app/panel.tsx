import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Rounded card surface used across the app. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn("rounded-2xl border bg-card p-5 shadow-soft sm:p-6", className)}
      {...props}
    />
  );
}
