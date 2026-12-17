"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, X } from "lucide-react";
import { PortalNavLinks, LiveStatus } from "@/components/portal/sidebar";
import { LanguageToggle } from "@/components/portal/language-toggle";
import { useI18n } from "@/lib/i18n/locale-provider";

export function MobileTopBar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface-card px-4 md:hidden print:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t("shell.openMenu")}
            aria-expanded={open}
            className="flex size-9 items-center justify-center rounded-sm border border-border text-on-surface"
          >
            <Menu size={20} aria-hidden />
          </button>
          <Link
            href="/dashboard"
            className="font-headline text-title-md text-on-surface"
          >
            {t("shell.brand")}
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="size-2 rounded-full bg-success"
            title={t("shell.liveConnected")}
            aria-hidden
          />
          <LanguageToggle />
          <button
            type="button"
            aria-label={t("shell.notifications")}
            className="relative flex size-9 items-center justify-center rounded-sm border border-border text-on-surface"
          >
            <Bell size={18} aria-hidden />
            <span
              aria-hidden
              className="absolute -end-1 -top-1 flex size-4 items-center justify-center rounded-full bg-error font-label text-[10px] text-on-error tabular-nums"
            >
              9
            </span>
          </button>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label={t("shell.closeMenu")}
            className="absolute inset-0 bg-primary/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 start-0 flex w-[260px] flex-col border-e border-border bg-surface-card">
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <span className="font-headline text-title-md text-on-surface">
                {t("shell.brand")} {t("shell.superAdmin")}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("shell.closeMenu")}
                className="flex size-7 items-center justify-center rounded-sm text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface"
              >
                <X size={18} aria-hidden />
              </button>
            </div>
            <PortalNavLinks onNavigate={() => setOpen(false)} />
            <div className="mt-auto border-t border-border p-4">
              <LiveStatus />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
