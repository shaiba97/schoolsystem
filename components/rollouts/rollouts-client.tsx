"use client";

import * as React from "react";
import { Flag } from "lucide-react";
import { useI18n, type MessageKey } from "@/lib/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Rollout = {
  id: string;
  feature: string;
  labelKey: string;
  gate: "global" | "plan" | "region";
  gateLabel: string;
  enabled: boolean;
  rolloutPercent: number;
};

const SEED: Rollout[] = [
  {
    id: "r1",
    feature: "guardianPortal",
    labelKey: "rollouts.feature.guardianPortal",
    gate: "global",
    gateLabel: "Global",
    enabled: true,
    rolloutPercent: 100,
  },
  {
    id: "r2",
    feature: "whatsappAttendance",
    labelKey: "rollouts.feature.whatsappAttendance",
    gate: "region",
    gateLabel: "Sudan only",
    enabled: true,
    rolloutPercent: 100,
  },
  {
    id: "r3",
    feature: "busTracking",
    labelKey: "rollouts.feature.busTracking",
    gate: "plan",
    gateLabel: "Pro+ plans",
    enabled: false,
    rolloutPercent: 0,
  },
  {
    id: "r4",
    feature: "gccTaxReceipts",
    labelKey: "rollouts.feature.gccTaxReceipts",
    gate: "region",
    gateLabel: "GCC region",
    enabled: true,
    rolloutPercent: 50,
  },
];

export function RolloutsClient() {
  const { t } = useI18n();
  const [rows, setRows] = React.useState<Rollout[]>(SEED);

  function toggle(id: string, value: boolean) {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, enabled: value } : row)),
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-on-surface">Rollouts</h1>
          <p className="font-body text-body-sm text-on-surface-muted">Manage platform feature rollouts and staged deployments.</p>
        </div>
      </header>

      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-start">
            <tr>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("rollouts.col.feature")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("rollouts.col.gate")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("rollouts.col.percent")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("rollouts.col.status")}
              </th>
              <th className="px-4 py-2.5" aria-label="Toggle" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">
                  <span className="inline-flex items-center gap-2">
                    <Flag className="size-3.5 text-muted-foreground" aria-hidden />
                    {t(row.labelKey as MessageKey)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="secondary">{row.gateLabel}</Badge>
                </td>
                <td className="px-4 py-3 font-mono text-muted-foreground">
                  {row.rolloutPercent}%
                </td>
                <td className="px-4 py-3">
                  <Badge variant={row.enabled ? "default" : "secondary"}>
                    {row.enabled ? t("rollouts.enabled") : t("rollouts.disabled")}
                  </Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggle(row.id, !row.enabled)}
                  >
                    {row.enabled ? t("rollouts.disable") : t("rollouts.enable")}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">{t("rollouts.backendNote")}</p>
    </div>
  );
}