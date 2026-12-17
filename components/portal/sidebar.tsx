"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  Headset,
  Landmark,
  Layers,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { MessageKey } from "@/lib/i18n/messages";
import { useI18n } from "@/lib/i18n/locale-provider";
import { useSocket } from "@/lib/socket/use-socket";

export type NavItem = { href: string; labelKey: MessageKey; icon: typeof LayoutDashboard };

/** Primary navigation — mirrors the Edara super admin design. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", labelKey: "shell.nav.dashboard", icon: LayoutDashboard },
  { href: "/tenants", labelKey: "shell.nav.schools", icon: Building2 },
  { href: "/plans", labelKey: "shell.nav.plans", icon: Layers },
  { href: "/financials", labelKey: "shell.nav.financials", icon: Landmark },
  { href: "/inquiries", labelKey: "shell.nav.contacts", icon: Headset },
  { href: "/profile", labelKey: "shell.nav.profile", icon: User },
];

export function isNavActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PortalNavLinks({
  onNavigate,
  collapsed = false,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav
      aria-label={t("shell.navigation")}
      className={cn("flex flex-col gap-1 p-3", collapsed && "px-2")}
    >
      {NAV_ITEMS.map((item) => {
        const active = isNavActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? t(item.labelKey) : undefined}
            className={cn(
              "flex h-[38px] items-center gap-3 rounded-sm px-3 font-label text-label-lg transition-colors",
              collapsed && "justify-center px-0",
              active
                ? "bg-primary text-on-primary"
                : "text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface",
            )}
          >
            <Icon size={18} aria-hidden className="shrink-0" />
            {!collapsed && <span>{t(item.labelKey)}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function LiveStatus({ className }: { className?: string }) {
  const { t } = useI18n();
  const { socket, connected } = useSocket();
  const live = connected || !socket;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span
        className={cn(
          "inline-block size-2 rounded-full",
          live ? "bg-success" : "bg-warning",
        )}
        role="status"
        aria-label={live ? t("shell.liveConnected") : t("shell.liveStandby")}
      />
      <span className="font-label text-label-sm text-on-surface-muted">
        {live ? t("shell.liveConnected") : t("shell.liveStandby")}
      </span>
    </div>
  );
}

export function Sidebar() {
  const [collapsed, setCollapsed] = React.useState(false);
  const { t } = useI18n();

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-e border-border bg-surface-card transition-[width] duration-150 md:flex print:hidden",
        collapsed ? "w-16" : "w-[240px]",
      )}
    >
      <div>
        <div
          className={cn(
            "flex h-14 items-center justify-between border-b border-border px-4",
            collapsed && "justify-center px-0",
          )}
        >
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary font-headline text-label-md text-on-primary">
              E
            </span>
            {!collapsed && (
              <span className="flex flex-col leading-tight">
                <span className="font-headline text-label-lg text-on-surface">
                  {t("shell.brand")}
                </span>
                <span className="font-label text-label-sm text-on-surface-muted">
                  {t("shell.superAdmin")}
                </span>
              </span>
            )}
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label={t("shell.collapse")}
              className="flex size-7 items-center justify-center rounded-sm text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface"
            >
              <PanelLeftClose size={18} aria-hidden className="rtl:rotate-180" />
            </button>
          )}
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label={t("shell.collapse")}
            className="mx-auto mt-2 flex size-7 items-center justify-center rounded-sm text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface"
          >
            <PanelLeftOpen size={18} aria-hidden className="rtl:rotate-180" />
          </button>
        )}
        <PortalNavLinks collapsed={collapsed} />
      </div>
      <div
        className={cn(
          "flex items-center border-t border-border p-4",
          collapsed && "justify-center p-3",
        )}
      >
        {collapsed ? (
          <LiveStatusDot />
        ) : (
          <LiveStatus />
        )}
      </div>
    </aside>
  );
}

function LiveStatusDot() {
  const { t } = useI18n();
  const { socket, connected } = useSocket();
  const live = connected || !socket;
  return (
    <span
      className={cn("inline-block size-2 rounded-full", live ? "bg-success" : "bg-warning")}
      role="status"
      aria-label={live ? t("shell.liveConnected") : t("shell.liveStandby")}
      title={live ? t("shell.liveConnected") : t("shell.liveStandby")}
    />
  );
}

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const { t } = useI18n();

  async function logout() {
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
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={() => void logout()}
      className={cn(
        "flex items-center gap-3 rounded-sm px-3 py-2 text-start font-label text-label-lg text-on-surface-muted transition-colors hover:bg-surface-subtle hover:text-on-surface",
        className,
      )}
    >
      <LogOut size={18} aria-hidden />
      {t("shell.signOut")}
    </button>
  );
}
