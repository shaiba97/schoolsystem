"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BadgeDollarSign,
  Banknote,
  Building2,
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Plus,
  Ticket,
  Handshake,
  SlidersHorizontal,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { MessageKey } from "@/lib/i18n/messages";
import { useI18n } from "@/lib/i18n/locale-provider";
import { LanguageToggle } from "@/components/portal/language-toggle";

export type PlatformRole = "SUPER_ADMIN" | "SUPPORT";

export type NavItem = { href: string; labelKey: MessageKey; icon: typeof LayoutDashboard };

export type NavSection = {
  titleKey: MessageKey;
  roles: PlatformRole[];
  items: NavItem[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    titleKey: "nav.section.overview",
    roles: ["SUPER_ADMIN", "SUPPORT"],
    items: [{ href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard }],
  },
  {
    titleKey: "nav.section.schools",
    roles: ["SUPER_ADMIN", "SUPPORT"],
    items: [
      { href: "/tenants", labelKey: "nav.schoolDirectory", icon: Building2 },
      { href: "/tenants/new", labelKey: "nav.provisionSchool", icon: Plus },
    ],
  },
  {
    titleKey: "nav.section.support",
    roles: ["SUPER_ADMIN", "SUPPORT"],
    items: [{ href: "/inquiries", labelKey: "nav.inquiries", icon: Inbox }],
  },
  {
    titleKey: "nav.section.platformOperations",
    roles: ["SUPER_ADMIN"],
    items: [
      { href: "/plans", labelKey: "nav.plans", icon: BadgeDollarSign },
      { href: "/financials", labelKey: "nav.financials", icon: Banknote },
      { href: "/coupons", labelKey: "nav.coupons", icon: Ticket },
      { href: "/partners", labelKey: "nav.partners", icon: Handshake },
      { href: "/rollouts", labelKey: "nav.rollouts", icon: SlidersHorizontal },
      { href: "/announcements", labelKey: "nav.announcements", icon: Megaphone },
      { href: "/audit", labelKey: "nav.audit", icon: ScrollText },
    ],
  },
  {
    titleKey: "nav.section.system",
    roles: ["SUPER_ADMIN", "SUPPORT"],
    items: [{ href: "/health", labelKey: "nav.health", icon: Activity }],
  },
];

function sectionVisible(section: NavSection, roles: PlatformRole[] | null): boolean {
  if (!roles) return false;
  return section.roles.some((role) => roles.includes(role));
}

function NavLinks({ roles }: { roles: PlatformRole[] | null }) {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <>
      {NAV_SECTIONS.filter((section) => sectionVisible(section, roles)).map((section) => (
        <div key={section.titleKey}>
          <p className="px-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            {t(section.titleKey)}
          </p>
          <div className="mt-1 flex flex-col gap-1">
            {section.items.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/tenants/new" && pathname.startsWith(`${item.href}/`));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon size={18} aria-hidden />
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}

export function Sidebar() {
  const [roles, setRoles] = React.useState<PlatformRole[] | null>(null);

  React.useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("sys_roles");
      setRoles(raw ? (JSON.parse(raw) as PlatformRole[]) : []);
    } catch {
      setRoles([]);
    }
  }, []);

  const { t } = useI18n();

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-e bg-background p-4 md:flex print:hidden">
      <div className="flex items-center gap-2 px-2">
        <ShieldCheck size={18} className="text-muted-foreground" aria-hidden />
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {t("nav.platformConsole")}
        </p>
      </div>
      <nav aria-label="Platform console" className="mt-4 flex flex-1 flex-col gap-4 overflow-y-auto">
        <NavLinks roles={roles} />
      </nav>
      <div className="flex items-center justify-between gap-2 border-t pt-3">
        <LanguageToggle />
        <LogoutButton />
      </div>
    </aside>
  );
}

export function MobileNav({ roles, onNavigate }: { roles: PlatformRole[] | null; onNavigate: () => void }) {
  return (
    <div className="flex flex-col gap-4" onClick={onNavigate}>
      <NavLinks roles={roles} />
    </div>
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
        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        className,
      )}
    >
      <LogOut size={18} aria-hidden />
      {t("common.signOut")}
    </button>
  );
}
