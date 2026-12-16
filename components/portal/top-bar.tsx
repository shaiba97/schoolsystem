"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { LanguageToggle } from "@/components/portal/language-toggle";

export function TopBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 hidden border-b bg-background/95 backdrop-blur md:block print:hidden">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-6">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-muted-foreground">{pathname}</p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted"
          aria-label="Open command palette"
          disabled
          title="Command palette (coming soon)"
        >
          <Search size={14} aria-hidden />
          <span className="font-mono">⌘K</span>
        </button>
        <LanguageToggle />
      </div>
    </header>
  );
}
