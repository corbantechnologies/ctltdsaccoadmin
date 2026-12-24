import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { pendingRequests, subscribePending } from "@/lib/pendingRequests";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--primary)_25%,transparent)] disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-[var(--primary-hover,var(--primary))]",
        destructive: "bg-red-600 text-white hover:bg-red-700",
        outline: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 hover:text-stone-900",
        secondary: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 hover:text-stone-900",
        ghost: "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
        link: "text-[var(--primary)] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5 py-2",
        sm: "h-8 px-3 text-[13px]",
        lg: "h-10 px-5",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

// Every button shows a spinner while the work it started runs: after a click
// (or form submit) while the button is disabled and an API request is in
// flight, or until a promise returned by onClick settles. Pages that show
// their own spinner keep it. Pass loading to control it directly.
function useWorking(disabled, onClick) {
  const clickedAt = React.useRef(0);
  const [promisePending, setPromisePending] = React.useState(false);
  const [inFlight, setInFlight] = React.useState(0);

  React.useEffect(() => subscribePending(setInFlight), []);

  const handleClick = React.useCallback(
    (e) => {
      clickedAt.current = Date.now();
      setInFlight(pendingRequests());
      const r = onClick?.(e);
      if (r && typeof r.then === "function") {
        setPromisePending(true);
        Promise.resolve(r).catch(() => {}).finally(() => setPromisePending(false));
      }
      return r;
    },
    [onClick]
  );

  const recent = clickedAt.current > 0 && Date.now() - clickedAt.current < 120000;
  return { working: promisePending || (!!disabled && recent && inFlight > 0), handleClick };
}

function hasOwnSpinner(children) {
  let found = false;
  const walk = (nodes) =>
    React.Children.forEach(nodes, (c) => {
      if (found || !React.isValidElement(c)) return;
      if (/animate-spin/.test(c.props?.className || "")) found = true;
      else if (c.props?.children) walk(c.props.children);
    });
  walk(children);
  return found;
}

function Button({ className, variant, size, asChild = false, loading, disabled, onClick, children, ...props }) {
  const Comp = asChild ? Slot : "button";
  const { working, handleClick } = useWorking(disabled, onClick);
  const own = hasOwnSpinner(children);
  const spin = !asChild && !own && (loading ?? working);

  if (asChild) {
    return (
      <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} disabled={disabled} onClick={onClick} {...props}>
        {children}
      </Comp>
    );
  }
  return (
    <Comp
      data-slot="button"
      aria-busy={spin || undefined}
      className={cn(buttonVariants({ variant, size, className }), spin && "[&>svg:not(.animate-spin)]:hidden")}
      disabled={disabled || !!loading}
      onClick={handleClick}
      {...props}
    >
      {spin && <Loader2 className="animate-spin" />}
      {children}
    </Comp>
  );
}

export { Button, buttonVariants };
