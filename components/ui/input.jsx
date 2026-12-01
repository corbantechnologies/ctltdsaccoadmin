import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-9 w-full min-w-0 px-3 py-2 file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-stone-700 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus-visible:outline-none focus-visible:border-[var(--primary)] focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] aria-invalid:border-red-500 aria-invalid:ring-red-100 disabled:cursor-not-allowed disabled:bg-stone-50 disabled:opacity-60",
        className
      )}
      {...props} />
  );
}

export { Input }
