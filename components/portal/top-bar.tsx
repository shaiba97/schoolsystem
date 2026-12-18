"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, ChevronRight, LogOut, Search, User } from "lucide-react";
import { LanguageToggle } from "@/components/portal/language-toggle";
import { NAV_ITEMS, LogoutButton } from "@/components/portal/sidebar";
import { useI18n } from "@/lib/i18n/locale-provider";

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");

  React.useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  React.useEffect(() => {
    setMenuOpen(false);
    setNotificationsOpen(false);
  }, [pathname]);

  const activeItem = NAV_ITEMS.find((item) =>
    pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const crumb = activeItem ? t(activeItem.labelKey) : pathname.replace(/^\//, "");

  async function signOut() {
    try {
      await fetch("/api/session/logout", { method: "POST" });
    } catch {
      // Cookie may already be gone; still land on login.
    } finally {
      try {
        window.sessionStorage.removeItem("sys_roles");
      } catch {
        // Storage unavailable — nothing to clear.
      }
      setMenuOpen(false);
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <header className="sticky top-0 z-30 hidden h-14 items-center justify-between gap-4 border-b border-border bg-surface-card px-6 md:flex print:hidden">
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-1 text-on-surface-muted"
      >
        <span className="font-label text-label-md">{t("shell.platform")}</span>
        <ChevronRight size={16} aria-hidden className="rtl:rotate-180" />
        <span className="truncate font-label text-label-md text-on-surface">{crumb}</span>
      </nav>

      <div className="flex items-center gap-3">
        <div className="relative hidden items-center lg:flex lg:w-[300px]">
          <Search
            size={18}
            aria-hidden
            className="pointer-events-none absolute start-3 text-on-surface-muted"
          />
          <input
            type="search"
            placeholder={t("shell.searchPlaceholder")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-[38px] w-full rounded-sm border border-border bg-surface ps-9 pe-3 font-body text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-border-strong focus:outline-none"
          />
        </div>

        <LanguageToggle />

        <button
          type="button"
          aria-label={t("shell.notifications")}
          className="relative flex size-[38px] items-center justify-center rounded-sm border border-border bg-surface-card text-on-surface hover:border-border-strong"
        >
          <Bell size={18} aria-hidden />
          <span
            aria-hidden
            className="absolute -end-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 font-label text-label-sm text-on-error tabular-nums"
          >
            9
          </span>
        </button>

        {notificationsOpen && (
          <div
            role="menu"
            className="absolute end-0 top-[calc(100%+4px)] z-50 w-64 rounded-sm border border-border bg-surface-card py-4"
          >
            <div className="px-3 py-2 border-b border-border">
              <span className="font-label text-label-sm text-on-surface">Recent notifications</span>
            </div>
            <div className="flex flex-col gap-2 px-3 py-2 max-h-80 overflow-y-auto text-sm text-on-surface-muted">
              <div className="flex items-center gap-2 px-3 py-1 rounded-sm bg-surface-subtle hover:bg-surface">
                <span className="size-2 rounded-half bg-primary" />
                <span>New school added</span>
                <span className="text-on-surface-muted ml-2 text-xs">2 min ago</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1 rounded-sm bg-surface-subtle hover:bg-surface">
                <span className="size-2 rounded-half bg-success" />
                <span>Payment received</span>
                <span className="text-on-surface-muted ml-2 text-xs">15 min ago</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1 rounded-sm bg-surface-subtle hover:bg-surface">
                <span className="size-2 rounded-half bg-warning" />
                <span>System update</span>
                <span className="text-on-surface-muted ml-2 text-xs">30 min ago</span>
              </div>
            </div>
            <div className="px-3 py-2 text-center text-on-surface-muted">
              <span className="font-label text-label-sm">Mark all as read</span>
            </div>
          </div>
        )}

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex h-[38px] items-center gap-2 rounded-sm border border-border bg-surface-card px-3 hover:border-border-strong"
          >
            <span className="flex size-6 items-center justify-center rounded-full bg-primary font-label text-label-sm text-on-primary">
              TM
            </span>
            <span className="hidden font-label text-label-md text-on-surface xl:inline">
              {t("shell.userName")}
            </span>
            <ChevronDown size={16} aria-hidden className="text-on-surface-muted" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute end-0 top-[calc(100%+4px)] z-50 w-48 rounded-sm border border-border bg-surface-card py-1"
            >
              <Link
                role="menuitem"
                href="/profile"
                className="flex items-center gap-2 px-3 py-2 font-label text-label-md text-on-surface hover:bg-surface-subtle"
              >
                <User size={16} aria-hidden />{t("shell.profile")}
              </Link>
              <button
                role="menuitem"
                type="button"
                onClick={() => void signOut()}
                className="flex w-full items-center gap-2 px-3 py-2 text-start font-label text-label-md text-on-surface hover:bg-surface-subtle"
              >
                <LogOut size={16} aria-hidden />{t("shell.signOut")}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export { LogoutButton };
