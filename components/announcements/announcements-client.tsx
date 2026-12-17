"use client";

import * as React from "react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import type { MessageKey } from "@/lib/i18n/messages";
import type { PlatformAnnouncement } from "@/lib/api/platform-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

const SEVERITIES: Array<{ value: "INFO" | "WARNING" | "CRITICAL"; labelKey: MessageKey }> = [
  { value: "INFO", labelKey: "announcements.severity.info" },
  { value: "WARNING", labelKey: "announcements.severity.warning" },
  { value: "CRITICAL", labelKey: "announcements.severity.critical" },
];

const SEVERITY_VARIANT: Record<
  PlatformAnnouncement["severity"],
  "secondary" | "destructive" | "outline"
> = {
  INFO: "secondary",
  WARNING: "outline",
  CRITICAL: "destructive",
};

export function AnnouncementsClient() {
  const { t } = useI18n();
  const [rows, setRows] = React.useState<PlatformAnnouncement[] | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [severity, setSeverity] = React.useState<"INFO" | "WARNING" | "CRITICAL">("INFO");

  React.useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("sys_roles");
      const roles = raw ? (JSON.parse(raw) as string[]) : [];
      setIsSuperAdmin(roles.includes("SUPER_ADMIN"));
    } catch {
      setIsSuperAdmin(false);
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await systemApiFetch<PlatformAnnouncement[]>(
          "/platform/announcements",
          { signal: controller.signal },
        );
        if (!cancelled) setRows(result);
      } catch (err) {
        if (cancelled) return;
        setRows(null);
        setError(
          err instanceof ApiError ? err.message : t("announcements.loadError"),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  async function publish() {
    setPending("create");
    setError(null);
    try {
      await systemApiFetch<PlatformAnnouncement>("/platform/announcements", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), body: body.trim(), severity }),
      });
      setTitle("");
      setBody("");
      setSeverity("INFO");
      const refreshed = await systemApiFetch<PlatformAnnouncement[]>(
        "/platform/announcements",
      );
      setRows(refreshed);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("announcements.publishError"));
    } finally {
      setPending(null);
    }
  }

  async function setActive(id: string, isActive: boolean) {
    setPending(id);
    setError(null);
    try {
      await systemApiFetch<PlatformAnnouncement>(`/platform/announcements/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      });
      const refreshed = await systemApiFetch<PlatformAnnouncement[]>(
        "/platform/announcements",
      );
      setRows(refreshed);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("announcements.saveError"));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Announcements</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Publish and manage platform-wide announcements to all schools.
          </p>
        </div>
      </header>

      {error ? (
        <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {isSuperAdmin ? (
        <section className="border-t pt-4">
          <h2 className="text-sm font-semibold">{t("announcements.publishTitle")}</h2>
          <div className="mt-3 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="announcement-title">{t("announcements.field.title")}</Label>
              <Input
                id="announcement-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Scheduled maintenance on Friday"
                maxLength={200}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="announcement-body">{t("announcements.field.message")}</Label>
              <Textarea
                id="announcement-body"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="What schools need to know, and what they should do."
                rows={3}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="announcement-severity">{t("announcements.field.severity")}</Label>
              <select
                id="announcement-severity"
                value={severity}
                onChange={(event) =>
                  setSeverity(event.target.value as "INFO" | "WARNING" | "CRITICAL")
                }
                className="flex h-9 w-full max-w-xs rounded-lg border border-input bg-background px-3 py-1 text-sm shadow-sm"
              >
                {SEVERITIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Button
                type="button"
                disabled={
                  pending === "create" || title.trim().length < 3 || body.trim().length < 3
                }
                onClick={() => void publish()}
              >
                {pending === "create" ? t("announcements.publishing") : t("announcements.publish")}
              </Button>
            </div>
          </div>
        </section>
      ) : (
        <p className="border-t pt-4 text-xs text-muted-foreground">
          {t("announcements.readOnly")}
        </p>
      )}

      <section>
        <h2 className="text-sm font-semibold">{t("announcements.publishedTitle")}</h2>
        {loading && !rows ? (
          <div className="mt-3 flex flex-col gap-2" aria-busy="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-16 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        ) : null}

        {rows && rows.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            {t("announcements.none")}
          </p>
        ) : null}

        {rows && rows.length > 0 ? (
          <ul className="mt-3 divide-y border-t">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-col gap-2 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{row.title}</span>
                  <Badge variant={SEVERITY_VARIANT[row.severity]}>{row.severity}</Badge>
                  {!row.isActive ? <Badge variant="outline">{t("announcements.withdrawn")}</Badge> : null}
                  <span className="ml-auto font-mono text-xs text-muted-foreground">
                    {new Date(row.publishedAt).toISOString().slice(0, 10)}
                  </span>
                </div>
                <p className="max-w-[70ch] text-sm text-muted-foreground">{row.body}</p>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    {row.author ?? t("announcements.platform")}
                  </span>
                  {isSuperAdmin ? (
                    <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                      {row.isActive ? t("announcements.published") : t("announcements.withdrawn")}
                      <Switch
                        checked={row.isActive}
                        disabled={pending === row.id}
                        onCheckedChange={(next: boolean) => void setActive(row.id, next)}
                        aria-label={`Toggle ${row.title}`}
                      />
                    </label>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
