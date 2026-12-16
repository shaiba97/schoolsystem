"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useI18n, type MessageKey } from "@/lib/i18n/locale-provider";

const ROUTES = [
  { href: "/dashboard", labelKey: "nav.dashboard" as MessageKey, icon: "LayoutDashboard" },
  { href: "/tenants", labelKey: "nav.schoolDirectory", icon: "Building2" },
  { href: "/tenants/provision", labelKey: "nav.provisionSchool", icon: "Plus" },
  { href: "/plans", labelKey: "nav.plans", icon: "BadgeDollarSign" },
  { href: "/financials", labelKey: "nav.financials", icon: "Banknote" },
  { href: "/coupons", labelKey: "nav.coupons", icon: "Ticket" },
  { href: "/partners", labelKey: "nav.partners", icon: "Handshake" },
  { href: "/rollouts", labelKey: "nav.rollouts", icon: "SlidersHorizontal" },
  { href: "/announcements", labelKey: "nav.announcements", icon: "Megaphone" },
  { href: "/inquiries", labelKey: "nav.inquiries", icon: "Inbox" },
  { href: "/audit", labelKey: "nav.audit", icon: "ScrollText" },
  { href: "/health", labelKey: "nav.health", icon: "Activity" },
];

export function CommandPalette() {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title={t("palette.title")}>
      <CommandInput placeholder={t("palette.placeholder")} />
      <CommandList>
        <CommandEmpty>{t("palette.empty")}</CommandEmpty>
        <CommandGroup heading={t("palette.pages")}>
          {ROUTES.map((route) => (
            <CommandItem
              key={route.href}
              onSelect={() => {
                setOpen(false);
                router.push(route.href);
              }}
            >
              {t(route.labelKey as MessageKey)}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}