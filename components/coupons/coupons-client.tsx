"use client";

import * as React from "react";
import { Plus, Tag, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Coupon = {
  id: string;
  code: string;
  kind: "percent" | "fixed";
  value: number;
  scope: "all" | "plan" | "region";
  scopeLabel: string;
  status: "active" | "paused" | "expired";
  redemptions: number;
  maxRedemptions: number | null;
  expiresAt: string | null;
  partnerName: string | null;
  partnerCommissionPercent: number | null;
};

const SEED: Coupon[] = [
  {
    id: "c1",
    code: "LAUNCH20",
    kind: "percent",
    value: 20,
    scope: "all",
    scopeLabel: "All plans",
    status: "active",
    redemptions: 12,
    maxRedemptions: 500,
    expiresAt: "2026-06-30",
    partnerName: null,
    partnerCommissionPercent: null,
  },
  {
    id: "c2",
    code: "MENA15",
    kind: "percent",
    value: 15,
    scope: "region",
    scopeLabel: "MENA region",
    status: "active",
    redemptions: 34,
    maxRedemptions: null,
    expiresAt: null,
    partnerName: "Acme Partners",
    partnerCommissionPercent: 10,
  },
  {
    id: "c3",
    code: "RENEW500",
    kind: "fixed",
    value: 500,
    scope: "plan",
    scopeLabel: "Pro plan",
    status: "paused",
    redemptions: 2,
    maxRedemptions: 50,
    expiresAt: "2026-12-31",
    partnerName: null,
    partnerCommissionPercent: null,
  },
];

export function CouponsClient() {
  const { t } = useI18n();
  const [rows, setRows] = React.useState<Coupon[]>(SEED);

  function toggleStatus(id: string) {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id
          ? { ...row, status: row.status === "active" ? "paused" : "active" }
          : row,
      ),
    );
  }

  function remove(id: string) {
    setRows((prev) => prev.filter((row) => row.id !== id));
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">{t("coupons.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("coupons.subtitle")}</p>
        </div>
        <Button size="sm">
          <Plus className="size-4" aria-hidden /> {t("coupons.create")}
        </Button>
      </header>

      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-start">
            <tr>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("coupons.col.code")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("coupons.col.value")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("coupons.col.scope")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("coupons.col.status")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("coupons.col.redemptions")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("coupons.col.expires")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("coupons.col.partner")}
              </th>
              <th className="px-4 py-2.5" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-4 py-3 font-mono font-medium">
                  <span className="inline-flex items-center gap-2">
                    <Tag className="size-3.5 text-muted-foreground" aria-hidden />
                    <bdi dir="ltr">{row.code}</bdi>
                  </span>
                </td>
                <td className="px-4 py-3">
                  {row.kind === "percent" ? `${row.value}%` : `${row.value}`}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{row.scopeLabel}</td>
                <td className="px-4 py-3">
                  <Badge variant={row.status === "active" ? "default" : "secondary"}>
                    {row.status === "active"
                      ? t("coupons.status.active")
                      : row.status === "paused"
                        ? t("coupons.status.paused")
                        : t("coupons.status.expired")}
                  </Badge>
                </td>
                <td className="px-4 py-3 font-mono text-muted-foreground">
                  {row.redemptions}
                  {row.maxRedemptions ? ` / ${row.maxRedemptions}` : ""}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {row.expiresAt ? <bdi dir="ltr">{row.expiresAt}</bdi> : t("coupons.noExpiry")}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {row.partnerName ? (
                    <span className="inline-flex items-center gap-1">
                      {row.partnerName}
                      {row.partnerCommissionPercent != null ? (
                        <span className="font-mono text-xs">
                          ({row.partnerCommissionPercent}%)
                        </span>
                      ) : null}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleStatus(row.id)}
                  >
                    {row.status === "active" ? (
                      <ToggleRight className="size-4" aria-hidden />
                    ) : (
                      <ToggleLeft className="size-4" aria-hidden />
                    )}
                    {row.status === "active" ? t("coupons.pause") : t("coupons.resume")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={() => remove(row.id)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">{t("coupons.backendNote")}</p>
    </div>
  );
}