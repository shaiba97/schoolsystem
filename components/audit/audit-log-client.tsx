"use client";

import * as React from "react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import type { PlatformAuditList } from "@/lib/api/platform-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatTimestamp(value: string) {
  return new Date(value).toISOString().replace("T", " ").slice(0, 16);
}

const ACTION_LABELS: Record<string, string> = {
  "tenant.status.changed": "Status changed",
  "tenant.module.changed": "Portal switched",
  "tenant.flag.changed": "Feature flag switched",
  "tenant.provisioned": "School provisioned",
  "tenant.unarchived": "School restored",
  "tenant.tier_change_requested": "Tier change requested",
  "platform.tier.created": "Tier created",
  "platform.tier.updated": "Tier updated",
  "platform.tier.deleted": "Tier deleted",
  "platform.payment.recorded": "Payment recorded",
  "platform.receipt.issued": "Receipt issued",
  "platform.expense.logged": "Expense logged",
  "platform.currency.updated": "Exchange rate changed",
  "platform.subscription.renewed": "Subscription renewed",
  "platform.subscription.terminated": "Subscription terminated",
  "platform.subscription.upgraded": "Subscription upgraded",
  "announcement.created": "Announcement published",
  "announcement.updated": "Announcement updated",
};

function humanValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "on" : "off";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/**
 * Turns an audit entry into a sentence an operator can read without
 * decoding JSON. A flag change reads "Feature flag payments.bankak turned on"
 * rather than {"key":"payments.bankak","enabled":true}.
 */
function describeChange(entry: {
  action: string;
  oldValues: unknown;
  newValues: unknown;
}) {
  const next = (entry.newValues ?? {}) as Record<string, unknown>;
  const old = (entry.oldValues ?? {}) as Record<string, unknown>;

  switch (entry.action) {
    case "tenant.status.changed": {
      const from = humanValue(old.status);
      const to = humanValue(next.status);
      return from === to ? `Status set to ${to}` : `Status ${from} to ${to}`;
    }
    case "tenant.module.changed":
      return `Portal ${humanValue(next.module)} turned ${next.enabled ? "on" : "off"}`;
    case "tenant.flag.changed":
      return `Flag ${humanValue(next.key)} turned ${next.enabled ? "on" : "off"}`;
    case "tenant.provisioned":
      return `Provisioned with plan ${humanValue(next.planCode)}, ${humanValue(next.modules)} portals`;
    case "tenant.unarchived":
      return "School restored from the archive";
    case "tenant.tier_change_requested":
      return `School requested tier ${humanValue(next.requestedPlan)} for ${humanValue(next.requestedYears)} years (${humanValue(next.requestedTermTotal)} total)${next.note ? ` · "${next.note}"` : ""}`;
    case "platform.tier.created":
      return `Tier ${humanValue(next.code)} created`;
    case "platform.tier.updated":
      return `Yearly price set to ${humanValue(next.price)}, ${humanValue(next.durationDays)} day term`;
    case "platform.tier.deleted":
      return `Tier ${humanValue(old.code)} deleted`;
    case "platform.payment.recorded":
      return `${humanValue(next.amount)} ${humanValue(next.currency)} received by ${humanValue(next.method).toLowerCase().replace(/_/g, " ")}`;
    case "platform.receipt.issued":
      return `Receipt ${humanValue(next.number)} issued for ${humanValue(next.amount)} ${humanValue(next.currency)}`;
    case "platform.expense.logged":
      return `${humanValue(next.title)} · ${humanValue(next.amount)} ${humanValue(next.currency)}`;
    case "platform.currency.updated":
      return `Rate ${humanValue(next.previousRateToUsd)} to ${humanValue(next.rateToUsd)}`;
    case "platform.subscription.renewed":
      return `Term extended to ${humanValue(next.expiresAt)}${
        next.years ? ` for ${humanValue(next.years)} years` : ""
      }`;
    case "platform.subscription.terminated":
      return "Subscription ended and the school was locked";
    case "platform.subscription.upgraded":
      return `Moved to tier ${humanValue(next.planCode)}`;
    case "announcement.created":
      return `Published "${humanValue(next.title)}"`;
    case "announcement.updated":
      return `Updated to "${humanValue(next.title)}"`;
    default: {
      const parts = Object.entries(next).map(([key, value]) => {
        const previous = old[key];
        if (previous === undefined) return `${key} set to ${humanValue(value)}`;
        return `${key} ${humanValue(previous)} to ${humanValue(value)}`;
      });
      return parts.length ? parts.join("; ") : "—";
    }
  }
}

export function AuditLogClient() {
  const { t } = useI18n();
  const [action, setAction] = React.useState("");
  const [appliedAction, setAppliedAction] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<PlatformAuditList | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (appliedAction) params.set("action", appliedAction);
      params.set("page", String(page));
      params.set("limit", "25");

      try {
        const result = await systemApiFetch<PlatformAuditList>(
          `/platform/audit?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!cancelled) setData(result);
      } catch (err) {
        if (cancelled) return;
        setData(null);
        setError(
          err instanceof ApiError ? err.message : t("audit.loadError"),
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
  }, [appliedAction, page]);

  // The backend filters on the action name; the label filter lets an
  // operator type what they see ("status changed") as well.
  const needle = appliedAction.trim().toLowerCase();
  const visible = data
    ? data.items.filter((entry) => {
        if (!needle) return true;
        const label = (ACTION_LABELS[entry.action] ?? entry.action).toLowerCase();
        return entry.action.toLowerCase().includes(needle) || label.includes(needle);
      })
    : [];

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Audit Log</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Track all platform actions and changes across schools.
          </p>
        </div>
      </header>

      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setAppliedAction(action.trim());
        }}
      >
        <div className="sm:max-w-xs sm:flex-1">
          <label htmlFor="audit-action" className="sr-only">
            {t("audit.filterLabel")}
          </label>
          <Input
            id="audit-action"
            value={action}
            onChange={(event) => setAction(event.target.value)}
            placeholder={t("audit.filterPlaceholder")}
          />
        </div>
        <Button type="submit" variant="outline" size="sm">
          {t("audit.apply")}
        </Button>
        {appliedAction ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setAction("");
              setAppliedAction("");
              setPage(1);
            }}
          >
            {t("audit.clear")}
          </Button>
        ) : null}
      </form>

      {error ? (
        <div className="border-t border-destructive/40 pt-4">
          <p className="text-sm font-medium text-destructive">{error}</p>
        </div>
      ) : null}

      {!error && loading && !data ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      ) : null}

      {!error && data && data.items.length === 0 ? (
        <div className="flex flex-col items-start gap-2 border-t pt-8">
          <p className="text-sm font-medium">{t("audit.emptyTitle")}</p>
          <p className="text-sm text-muted-foreground">
            {t("audit.emptyHint")}
          </p>
        </div>
      ) : null}

      {!error && data && data.items.length > 0 ? (
        <>
          <div className="border-t">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("audit.col.when")}</TableHead>
                  <TableHead>{t("audit.col.actor")}</TableHead>
                  <TableHead>{t("audit.col.action")}</TableHead>
                  <TableHead>{t("audit.col.school")}</TableHead>
                  <TableHead>{t("audit.col.change")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {formatTimestamp(entry.createdAt)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {entry.actorName ?? t("audit.system")}
                    </TableCell>
                    <TableCell className="text-sm">
                      {ACTION_LABELS[entry.action] ?? entry.action}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {entry.tenantName ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-[28rem] whitespace-normal text-xs text-muted-foreground">
                      {describeChange(entry)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between border-t pt-3 text-sm">
            <p className="text-muted-foreground">
              {data.total} {t("audit.entries")}, {t("common.pageOf", { page: data.page, totalPages: data.pageCount })}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={data.page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                {t("common.previous")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={data.page >= data.pageCount || loading}
                onClick={() => setPage((current) => current + 1)}
              >
                {t("common.next")}
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
