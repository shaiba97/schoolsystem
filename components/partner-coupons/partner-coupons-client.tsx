"use client";

import * as React from "react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import type { MessageKey } from "@/lib/i18n/messages";
import type {
  PlatformCoupon,
  PlatformPartnerPayoutRow,
} from "@/lib/api/platform-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function emptyForm() {
  return {
    code: "",
    kind: "percent" as "percent" | "fixed",
    value: "",
    partnerName: "",
    partnerRegion: "",
    partnerPhone: "",
    partnerPayout: "",
    commission: "",
    isActive: true,
  };
}

function emptyPayoutForm() {
  return { amount: "", reference: "", notes: "" };
}

function money(value: number) {
  return `$${value.toFixed(2)}`;
}

export function PartnerCouponsClient({ embedded = false }: { embedded?: boolean } = {}) {
  const { t } = useI18n();
  const [rows, setRows] = React.useState<PlatformCoupon[] | null>(null);
  const [payouts, setPayouts] = React.useState<PlatformPartnerPayoutRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PlatformCoupon | null>(null);
  const [form, setForm] = React.useState(emptyForm());
  const [payoutTarget, setPayoutTarget] = React.useState<PlatformPartnerPayoutRow | null>(
    null,
  );
  const [payoutForm, setPayoutForm] = React.useState(emptyPayoutForm());

  React.useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("sys_roles");
      const roles = raw ? (JSON.parse(raw) as string[]) : [];
      setIsSuperAdmin(roles.includes("SUPER_ADMIN"));
    } catch {
      setIsSuperAdmin(false);
    }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [coupons, payoutRows] = await Promise.all([
        systemApiFetch<PlatformCoupon[]>("/platform/coupons"),
        systemApiFetch<PlatformPartnerPayoutRow[]>(
          "/platform/financials/partners/payouts",
        ).catch(() => [] as PlatformPartnerPayoutRow[]),
      ]);
      setRows(coupons);
      setPayouts(payoutRows);
    } catch (err) {
      setRows(null);
      setError(err instanceof ApiError ? err.message : t("coupons.backendNote"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void load();
  }, [load]);

  function resetForm() {
    setForm(emptyForm());
    setEditing(null);
  }

  function openCreate() {
    resetForm();
    setDialogOpen(true);
  }

  function openEdit(row: PlatformCoupon) {
    setEditing(row);
    setForm({
      code: row.code,
      kind: row.kind,
      value: String(row.value),
      partnerName: row.partnerName ?? "",
      partnerRegion: row.partnerRegion ?? "",
      partnerPhone: row.partnerContactPhone ?? "",
      partnerPayout: row.partnerPayoutReference ?? "",
      commission:
        row.partnerCommissionPercent != null
          ? String(row.partnerCommissionPercent)
          : "",
      isActive: row.status === "active",
    });
    setDialogOpen(true);
  }

  async function submit() {
    setPending("save");
    setError(null);
    try {
      // Partner coupons apply to any plan and expire on their own after six
      // months; the form only carries the partner's discount and commission.
      const payload: Record<string, unknown> = {
        code: form.code.trim().toUpperCase(),
        kind: form.kind === "percent" ? "PERCENT" : "FIXED",
        value: Number(form.value),
        scope: "all",
        partnerName: form.partnerName.trim() || undefined,
        partnerRegion: form.partnerRegion.trim() || undefined,
        partnerContactPhone: form.partnerPhone.trim() || undefined,
        partnerPayoutReference: form.partnerPayout.trim() || undefined,
        partnerCommissionPercent:
          form.commission.trim() === "" ? null : Number(form.commission),
        isActive: form.isActive,
      };

      if (editing) {
        await systemApiFetch<PlatformCoupon>(`/platform/coupons/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await systemApiFetch<PlatformCoupon>("/platform/coupons", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setDialogOpen(false);
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("coupons.backendNote"));
    } finally {
      setPending(null);
    }
  }

  async function toggleStatus(row: PlatformCoupon) {
    setPending(row.id);
    setError(null);
    try {
      await systemApiFetch<PlatformCoupon>(`/platform/coupons/${row.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: row.status !== "active" }),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("coupons.backendNote"));
    } finally {
      setPending(null);
    }
  }

  async function remove(row: PlatformCoupon) {
    setPending(`delete-${row.id}`);
    setError(null);
    try {
      await systemApiFetch(`/platform/coupons/${row.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("coupons.backendNote"));
    } finally {
      setPending(null);
    }
  }

  function openPayout(target: PlatformPartnerPayoutRow) {
    setPayoutTarget(target);
    setPayoutForm({
      amount: target.owingUsd > 0 ? String(target.owingUsd) : "",
      reference: target.payoutReference ?? "",
      notes: "",
    });
  }

  async function submitPayout() {
    if (!payoutTarget) return;
    setPending("payout");
    setError(null);
    try {
      await systemApiFetch(
        `/platform/financials/partners/${payoutTarget.partnerId}/payouts`,
        {
          method: "POST",
          body: JSON.stringify({
            amount: Number(payoutForm.amount),
            reference: payoutForm.reference.trim() || undefined,
            notes: payoutForm.notes.trim() || undefined,
          }),
        },
      );
      setPayoutTarget(null);
      setPayoutForm(emptyPayoutForm());
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("coupons.backendNote"));
    } finally {
      setPending(null);
    }
  }

  const filtered = (rows ?? []).filter((row) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      row.code.toLowerCase().includes(q) ||
      (row.partnerName ?? "").toLowerCase().includes(q) ||
      (row.scopeLabel ?? "").toLowerCase().includes(q)
    );
  });

  const totals = {
    coupons: rows?.length ?? 0,
    active: rows?.filter((r) => r.status === "active").length ?? 0,
    redemptions: rows?.reduce((s, r) => s + r.redemptions, 0) ?? 0,
    schools: rows?.reduce((s, r) => s + r.partnerSchoolsCount, 0) ?? 0,
    owed: payouts.reduce((s, r) => s + r.owedUsd, 0),
    paid: payouts.reduce((s, r) => s + r.paidUsd, 0),
    owing: payouts.reduce((s, r) => s + r.owingUsd, 0),
  };

  return (
    <div className="flex flex-col gap-6">
      {embedded ? (
        isSuperAdmin ? (
          <div className="flex justify-end">
            <Button size="sm" onClick={openCreate}>
              {t("partnerCoupons.create" as MessageKey)}
            </Button>
          </div>
        ) : null
      ) : (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Partner Coupons
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Manage partner coupons, redemptions, and commissions.
            </p>
          </div>
          {isSuperAdmin ? (
            <Button size="sm" onClick={openCreate}>
              {t("partnerCoupons.create" as MessageKey)}
            </Button>
          ) : null}
        </header>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border p-3">
          <p className="text-xs text-muted-foreground">
            {t("coupons.title")}
          </p>
          <p className="text-2xl font-semibold tabular-nums">{totals.coupons}</p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="text-xs text-muted-foreground">{t("coupons.status.active")}</p>
          <p className="text-2xl font-semibold tabular-nums">{totals.active}</p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="text-xs text-muted-foreground">Commission owed</p>
          <p className="text-2xl font-semibold tabular-nums">{money(totals.owed)}</p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="text-xs text-muted-foreground">Still owing</p>
          <p className="text-2xl font-semibold tabular-nums">{money(totals.owing)}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("common.search")}
          className="max-w-xs"
        />
      </div>

      {error ? (
        <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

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
              <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                {t("partners.col.commission")}
              </th>
              <th className="px-4 py-2.5" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {loading && !rows ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">
                  {t("common.loading")}
                </td>
              </tr>
            ) : null}
            {!loading && filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">
                  {t("coupons.backendNote")}
                </td>
              </tr>
            ) : null}
            {filtered.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-4 py-3 font-mono font-medium">
                  <bdi dir="ltr">{row.code}</bdi>
                </td>
                <td className="px-4 py-3">
                  {row.kind === "percent" ? `${row.value}%` : row.value}
                </td>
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
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {row.expiresAt ? (
                    <bdi dir="ltr">{row.expiresAt.slice(0, 10)}</bdi>
                  ) : (
                    t("coupons.noExpiry")
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {row.partnerName ? (
                    <span className="inline-flex flex-col">
                      <span>{row.partnerName}</span>
                      {row.partnerContactPhone ? (
                        <span className="text-xs">{row.partnerContactPhone}</span>
                      ) : null}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3 font-mono">
                  {row.partnerCommissionPercent != null
                    ? `${row.partnerCommissionPercent}%`
                    : "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-end">
                  {isSuperAdmin ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleStatus(row)}
                        disabled={pending === row.id}
                      >
                        {row.status === "active"
                          ? t("coupons.pause")
                          : t("coupons.resume")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(row)}
                      >
                        {t("common.edit")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => void remove(row)}
                        disabled={pending === `delete-${row.id}`}
                      >
                        {t("common.delete")}
                      </Button>
                    </>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Partner payouts</h2>
        {payouts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No partner has referred a school yet. Once a school signs up with a
            partner coupon, the commission owed and the amount paid appear here.
          </p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted text-start">
                <tr>
                  <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                    Partner
                  </th>
                  <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                    Schools
                  </th>
                  <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                    Owed
                  </th>
                  <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                    Paid
                  </th>
                  <th className="px-4 py-2.5 text-start font-medium text-muted-foreground">
                    Owing
                  </th>
                  <th className="px-4 py-2.5" aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {payouts.map((row) => (
                  <tr key={row.partnerId} className="border-t border-border">
                    <td className="px-4 py-3">
                      <span className="font-medium">{row.partnerName}</span>
                      {row.partnerRegion ? (
                        <p className="text-xs text-muted-foreground">{row.partnerRegion}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-mono">{row.schoolsCount}</td>
                    <td className="px-4 py-3 font-mono">{money(row.owedUsd)}</td>
                    <td className="px-4 py-3 font-mono">{money(row.paidUsd)}</td>
                    <td className="px-4 py-3 font-mono font-semibold">
                      {money(row.owingUsd)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-end">
                      {isSuperAdmin ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openPayout(row)}
                        >
                          Record payout
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Commission is earned on the licence value of each referred school.
          Recording a payout also books a platform expense for the same amount.
        </p>
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t("common.edit")
                : t("partnerCoupons.create" as MessageKey)}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>{t("coupons.col.code")}</Label>
              <Input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("coupons.col.value")}</Label>
              <Input
                type="number"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Discount type</Label>
              <select
                value={form.kind}
                onChange={(e) =>
                  setForm({ ...form, kind: e.target.value as "percent" | "fixed" })
                }
                className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm shadow-sm"
              >
                <option value="percent">Percent</option>
                <option value="fixed">Fixed</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("partners.col.commission")}</Label>
              <Input
                type="number"
                value={form.commission}
                onChange={(e) => setForm({ ...form, commission: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2 border-t pt-2 text-sm font-medium">
              Partner details
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("partners.col.name")}</Label>
              <Input
                value={form.partnerName}
                onChange={(e) => setForm({ ...form, partnerName: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("partners.col.region")}</Label>
              <Input
                value={form.partnerRegion}
                onChange={(e) => setForm({ ...form, partnerRegion: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Phone</Label>
              <Input
                value={form.partnerPhone}
                onChange={(e) => setForm({ ...form, partnerPhone: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Payout reference</Label>
              <Input
                value={form.partnerPayout}
                onChange={(e) => setForm({ ...form, partnerPayout: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm({ ...form, isActive: v })}
              />
              <Label>{t("common.status")}</Label>
            </div>
            <p className="sm:col-span-2 text-xs text-muted-foreground">
              New partner coupons expire automatically after six months.
            </p>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => void submit()}
              disabled={pending === "save" || !form.code.trim() || !form.value.trim()}
            >
              {pending === "save" ? t("common.loading") : t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(payoutTarget)}
        onOpenChange={(open) => {
          if (!open) setPayoutTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record payout{payoutTarget ? ` - ${payoutTarget.partnerName}` : ""}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <p className="text-sm text-muted-foreground">
              Owed {payoutTarget ? money(payoutTarget.owedUsd) : money(0)} · Paid{" "}
              {payoutTarget ? money(payoutTarget.paidUsd) : money(0)} · Owing{" "}
              {payoutTarget ? money(payoutTarget.owingUsd) : money(0)}
            </p>
            <div className="flex flex-col gap-1.5">
              <Label>Amount (USD)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={payoutForm.amount}
                onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Reference</Label>
              <Input
                value={payoutForm.reference}
                onChange={(e) => setPayoutForm({ ...payoutForm, reference: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Notes</Label>
              <Input
                value={payoutForm.notes}
                onChange={(e) => setPayoutForm({ ...payoutForm, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPayoutTarget(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => void submitPayout()}
              disabled={pending === "payout" || !(Number(payoutForm.amount) > 0)}
            >
              {pending === "payout" ? t("common.loading") : t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <p className="text-xs text-muted-foreground">
        {t("coupons.backendNote")}
      </p>
    </div>
  );
}
