"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Small-screen counterpart of the dashboard/admin sidebars. `children` are the very
 * same nav links the sidebar renders, so both can never drift apart.
 */
export function PanelMobileNav({ children, className }: { children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-md"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open && (
        <>
          <div aria-hidden className="fixed inset-0 top-16 z-20 bg-black/30" onClick={() => setOpen(false)} />
          <div
            id="mobile-menu"
            className={cn("absolute inset-x-0 top-16 z-30 border-b border-border bg-white shadow-md", className)}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setOpen(false);
            }}
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
}
