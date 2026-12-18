"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, ChevronRight, LogOut, Search, User } from "lucide-react";
import { LanguageToggle } from "@/components/portal/language-toggle";
import { NAV_ITEMS, LogoutButton } from "@/components/portal/sidebar";
import { useI18n } from "@/lib/i18n/locale-provider";
import { systemApiFetch } from "@/lib/api/client";
import { useSocket } from "@/lib/socket/use-socket";

type SearchResult = {
  category: "school" | "coupon" | "inquiry";
  id: string;
  title: string;
  subtitle?: string;
  href: string;
};

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  status: string;
  createdAt: string;
  readAt?: string | null;
};

function debounce<T extends (...args: any[]) => void>(fn: T, delay: number) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const { socket } = useSocket();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const notifRef = React.useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = React.useState(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const searchRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [notifLoading, setNotifLoading] = React.useState(false);

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const fetchNotifications = React.useCallback(async () => {
    setNotifLoading(true);
    try {
      const data = await systemApiFetch<NotificationItem[]>("/notifications/me");
      setNotifications(Array.isArray(data) ? data : []);
    } catch {
      // keep existing
    } finally {
      setNotifLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  // Socket updates
  React.useEffect(() => {
    if (!socket) return;
    const handler = (payload: any) => {
      const item: NotificationItem = {
        id: payload?.id ?? crypto.randomUUID(),
        title: payload?.title ?? t("shell.newNotification"),
        body: payload?.body ?? "",
        status: "UNREAD",
        createdAt: new Date().toISOString(),
        readAt: null,
      };
      setNotifications((prev) => [item, ...prev]);
    };
    socket.on("notification:new", handler);
    socket.on("notification.created", handler);
    return () => {
      socket.off("notification:new", handler);
      socket.off("notification.created", handler);
    };
  }, [socket]);

  // Debounced search
  const runSearch = React.useCallback(
    debounce(async (q: string) => {
      if (!q.trim()) {
        setSearchResults([]);
        setSearchLoading(false);
        setSearchError(null);
        return;
      }
      setSearchLoading(true);
      setSearchError(null);
      try {
        const data = await systemApiFetch<{ items: SearchResult[] }>(
          `/platform/search?q=${encodeURIComponent(q)}&limit=8`,
        );
        setSearchResults(Array.isArray(data?.items) ? data.items : []);
      } catch (e: any) {
        setSearchError(e?.message || t("shell.searchFailed"));
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 300),
    [],
  );

  React.useEffect(() => {
    void runSearch(searchTerm);
  }, [searchTerm, runSearch]);

  // Click outside
  React.useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
      if (!notifRef.current?.contains(event.target as Node)) setNotificationsOpen(false);
      if (!searchRef.current?.contains(event.target as Node)) setSearchOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  React.useEffect(() => {
    setMenuOpen(false);
    setNotificationsOpen(false);
    setSearchOpen(false);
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

  async function markAsRead(id: string) {
    try {
      await systemApiFetch(`/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)),
      );
    } catch {
      // ignore
    }
  }

  async function markAllRead() {
    try {
      await systemApiFetch("/notifications/read-all", { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: new Date().toISOString() })));
    } catch {
      // ignore
    }
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, searchResults.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && searchResults[activeIndex]) {
        const r = searchResults[activeIndex];
        setSearchTerm("");
        setSearchOpen(false);
        if (r.category === "school") {
          router.push(`/tenants/${r.id}`);
        } else if (r.category === "coupon") {
          router.push(`/partner-coupons`);
        } else if (r.category === "inquiry") {
          router.push(`/inquiries`);
        }
      }
    } else if (e.key === "Escape") {
      setSearchOpen(false);
      inputRef.current?.blur();
    }
  }

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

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
        <div className="relative hidden items-center lg:flex lg:w-[300px]" ref={searchRef}>
          <Search
            size={18}
            aria-hidden
            className="pointer-events-none absolute start-3 text-on-surface-muted"
          />
          <input
            ref={inputRef}
            type="search"
            placeholder={t("shell.searchPlaceholder")}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSearchOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={handleSearchKeyDown}
            className="h-[38px] w-full rounded-sm border border-border bg-surface ps-9 pe-3 font-body text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-border-strong focus:outline-none"
            aria-label={t("shell.searchPlaceholder")}
            aria-expanded={searchOpen}
            aria-autocomplete="list"
          />
          {searchOpen && searchTerm.trim() && (
            <div
              role="listbox"
              className="absolute top-[calc(100%+4px)] z-50 w-full rounded-sm border border-border bg-surface-card py-1 shadow-lg"
            >
              {searchLoading && (
                <div className="px-3 py-2 text-sm text-on-surface-muted">{t("shell.searching")}</div>
              )}
              {searchError && (
                <div className="px-3 py-2 text-sm text-error">{searchError}</div>
              )}
              {!searchLoading && !searchError && searchResults.length === 0 && (
                <div className="px-3 py-2 text-sm text-on-surface-muted">{t("shell.noResults")}</div>
              )}
              {!searchLoading && !searchError && searchResults.length > 0 && (
                <>
                  <ul className="max-h-80 overflow-y-auto">
                    {searchResults.map((r, idx) => (
                      <li key={r.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={idx === activeIndex}
                          className={`flex w-full items-center gap-2 px-3 py-2 text-start text-sm hover:bg-surface-subtle ${
                            idx === activeIndex ? "bg-surface-subtle" : ""
                          }`}
                          onClick={() => {
                            setSearchTerm("");
                            setSearchOpen(false);
                            if (r.category === "school") {
                              router.push(`/tenants/${r.id}`);
                            } else if (r.category === "coupon") {
                              router.push(`/partner-coupons`);
                            } else if (r.category === "inquiry") {
                              router.push(`/inquiries`);
                            }
                          }}
                        >
                          <span className="truncate font-label text-on-surface">
                            {r.title}
                            {r.subtitle && <span className="ms-auto text-xs text-on-surface-muted">{r.subtitle}</span>}
                          </span>
                          <span className="ms-auto text-xs text-on-surface-muted">{r.category}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-xs text-on-surface-muted">{t("shell.searchResults")} {searchResults.length}</p>
                </>
              )}
            </div>
          )}
        </div>

        <LanguageToggle />

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotificationsOpen((v) => !v)}
            aria-expanded={notificationsOpen}
            aria-haspopup="menu"
            aria-label={t("shell.notifications")}
            className="relative flex size-[38px] items-center justify-center rounded-sm border border-border bg-surface-card text-on-surface hover:border-border-strong"
          >
            <Bell size={18} aria-hidden />
            {unreadCount > 0 && (
              <span
                aria-hidden
                className="absolute -end-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 font-label text-label-sm text-on-error tabular-nums"
              >
                {unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div
              role="menu"
              className="absolute end-0 top-[calc(100%+4px)] z-50 w-80 rounded-sm border border-border bg-surface-card py-2 shadow-lg"
            >
              <div className="flex items-center justify-between px-3 py-2 border-b border-border">
                <span className="font-label text-label-sm text-on-surface">
                  {t("shell.notificationsTitle")}
                </span>
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  className="text-xs text-primary hover:underline"
                >
                  {t("shell.markAllRead")}
                </button>
              </div>
              <div className="flex flex-col gap-1 px-2 py-2 max-h-80 overflow-y-auto">
                {notifLoading && (
                  <div className="px-3 py-2 text-sm text-on-surface-muted">{t("common.loading")}</div>
                )}
                {!notifLoading && notifications.length === 0 && (
                  <div className="px-3 py-2 text-sm text-on-surface-muted">
                    {t("shell.noNotifications")}
                  </div>
                )}
                {!notifLoading &&
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        if (!n.readAt) void markAsRead(n.id);
                      }}
                      className={`flex flex-col gap-1 px-3 py-2 rounded-sm text-start hover:bg-surface-subtle ${
                        !n.readAt ? "bg-surface-subtle/50" : ""
                      }`}
                    >
                      <span className="font-label text-label-sm text-on-surface">{n.title}</span>
                      <span className="text-xs text-on-surface-muted">{n.body}</span>
                      <span className="text-xs text-on-surface-muted">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>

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
