"use client";

import * as React from "react";
import { Handshake, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Partner = {
  id: string;
  name: string;
  slug: string;
  region: string;
  commissionRate: number;
  schoolsReferred: number;
  status: "active" | "paused";
};

const SEED: Partner[] = [
  {
    id: "p1",
    name: "EduBridge SA",
    slug: "EDUBRIDGE-SA",
    region: "Saudi Arabia",
    commissionRate: 10,
    schoolsReferred: 7,
    status: "active",
  },
  {
    id: "p2",
    name: "Levant Partners",
    slug: "LEVANT-JO",
    region: "Jordan",
    commissionRate: 8,
    schoolsReferred: 3,
    status: "active",
  },
];

export function PartnersClient() {
  const { t } = useI18n();
  const [rows, setRows] = React.useState<Partner[]>(SEED);

  function remove(id: string) {
    setRows((prev) => prev.filter((row) => row.id !== id));
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">{t("partners.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("partners.subtitle")}</p>
        </div>
        <Button size="sm">
          <Plus className="size-4" aria-hidden /> {t("partners.create")}
        </Button>
      </header>

      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-start">
            <tr>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("partners.col.name")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("partners.col.slug")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("partners.col.region")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("partners.col.commission")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("partners.col.referred")}
              </th>
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("partners.col.status")}
              </th>
              <th className="px-4 py-2.5" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">
                  <span className="inline-flex items-center gap-2">
                    <Handshake className="size-3.5 text-muted-foreground" aria-hidden />
                    {row.name}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-muted-foreground">
                  <bdi dir="ltr">{row.slug}</bdi>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{row.region}</td>
                <td className="px-4 py-3 font-mono">{row.commissionRate}%</td>
                <td className="px-4 py-3 font-mono text-muted-foreground">
                  {row.schoolsReferred}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={row.status === "active" ? "default" : "secondary"}>
                    {row.status === "active"
                      ? t("partners.status.active")
                      : t("partners.status.paused")}
                  </Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-end">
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

      <p className="text-xs text-muted-foreground">{t("partners.backendNote")}</p>
    </div>
  );
}