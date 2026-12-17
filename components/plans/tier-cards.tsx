"use client";

import * as React from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { PlatformTier } from "@/lib/api/plan-types";
import { monthlyEquivalent } from "@/lib/api/plan-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PORTALS = [
  "ADMIN",
  "ACADEMIC",
  "FINANCIAL",
  "TEACHER",
  "GUARDIAN",
  "STUDENT",
  "TRANSPORT",
  "RECEPTION",
];

/** Human labels for the feature keys the catalogue grants. */
const FEATURE_LABELS: Record<string, string> = {
  standardAttendance: "Standard attendance",
  timetable: "Timetable",
  examinations: "Examinations",
  reportCards: "Basic report cards",
  guardianPortal: "Guardian portal",
  whatsappAttendance: "WhatsApp attendance",
  smsAttendance: "SMS attendance",
  financialInstallments: "Financial installments",
  payroll: "Payroll",
  busTracking: "Real-time bus tracking",
  gccTaxReceipts: "ZATCA / GCC tax receipts",
  bespokeConfiguration: "Bespoke configuration",
  databaseIsolation: "Database isolation",
  dedicatedSla: "Dedicated SLA",
};

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const USD_CENTS = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function priceLabel(tier: PlatformTier) {
  if (tier.price === 0) return "Quote based";
  return `${USD.format(tier.price)} a year`;
}

export function TierCards({
  tiers,
  isSuperAdmin,
  onUpdate,
  onDelete,
}: {
  tiers: PlatformTier[];
  isSuperAdmin: boolean;
  onUpdate: (id: string, input: Record<string, unknown>) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = React.useState<PlatformTier | null>(null);
  const [deleting, setDeleting] = React.useState<PlatformTier | null>(null);

  if (tiers.length === 0) {
    return (
      <p className="pt-4 text-sm text-muted-foreground">
        No tiers are defined yet. Run the plan seed to load the catalogue.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4 pt-4">
      <ul className="grid gap-4 md:grid-cols-2">
        {tiers.map((tier) => (
          <li key={tier.id} className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-headline text-title-md text-on-surface">{tier.name}</h3>
                <p className="font-body text-body-sm text-on-surface-muted">{tier.target}</p>
              </div>
              <span className="inline-flex rounded-full bg-surface-muted px-2 py-0.5 font-label text-label-sm text-on-surface-muted">
                {tier.code}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              {tier.price > 0 ? (
                <>
                  <p className="font-stat text-stat-lg text-on-surface tabular-nums">
                    {USD_CENTS.format(monthlyEquivalent(tier.price))}
                    <span className="ml-1 font-body text-body-sm text-on-surface-muted">
                      / month
                    </span>
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    {USD.format(tier.price)} billed yearly · a year is the shortest
                    term
                  </p>
                </>
              ) : (
                <>
                  <p className="font-stat text-stat-lg text-on-surface">Quote based</p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    The agreed yearly rate is carried by the licence that quotes it
                  </p>
                </>
              )}
            </div>

            <div>
              <p className="mb-1 font-label text-label-sm uppercase tracking-wider text-on-surface-muted">
                Portals
              </p>
              <div className="flex flex-wrap gap-1">
                {PORTALS.map((portal) => {
                  const included = tier.includedModules.includes(portal);
                  return (
                    <span
                      key={portal}
                      className={`inline-flex rounded-full px-2 py-0.5 font-label text-label-sm ${
                        included
                          ? "bg-success-container text-on-success-container"
                          : "bg-surface-muted text-on-surface-muted opacity-60"
                      }`}
                    >
                      {portal.toLowerCase()}
                    </span>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1 font-label text-label-sm uppercase tracking-wider text-on-surface-muted">
                Features
              </p>
              <div className="flex flex-wrap gap-1">
                {Object.entries(tier.features).map(([key, value]) => (
                  <span
                    key={key}
                    className="inline-flex rounded-full bg-surface-subtle px-2 py-0.5 font-label text-label-sm text-on-surface"
                  >
                    {FEATURE_LABELS[key] ?? key}
                    {typeof value === "number" ? `: ${value}` : ""}
                  </span>
                ))}
              </div>
            </div>

            {isSuperAdmin ? (
              <div className="mt-auto flex gap-2 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => setEditing(tier)}
                  className="inline-flex h-[32px] items-center gap-1 rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:bg-surface-subtle"
                >
                  <Pencil size={14} aria-hidden />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(tier)}
                  className="inline-flex h-[32px] items-center gap-1 rounded-sm border border-error bg-surface-card px-3 font-label text-label-md text-error hover:bg-error-container"
                >
                  <Trash2 size={14} aria-hidden />
                  Delete
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {editing ? (
        <EditTierDialog
          tier={editing}
          onClose={() => setEditing(null)}
          onSubmit={(input) => {
            onUpdate(editing.id, input);
            setEditing(null);
          }}
        />
      ) : null}

      {deleting ? (
        <DeleteTierDialog
          tier={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            onDelete(deleting.id);
            setDeleting(null);
          }}
        />
      ) : null}
    </div>
  );
}

function DeleteTierDialog({
  tier,
  onClose,
  onConfirm,
}: {
  tier: PlatformTier;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete {tier.name}</DialogTitle>
          <DialogDescription>
            The {tier.code} tier is removed from the catalogue. A tier that any
            school still holds cannot be deleted - move those schools to another
            tier first.
          </DialogDescription>
        </DialogHeader>

        <dl className="grid gap-1 border-t pt-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Tier</dt>
            <dd className="font-mono text-xs">{tier.code}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Price</dt>
            <dd className="text-sm">{priceLabel(tier)}</dd>
          </div>
        </dl>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm}>
            Delete tier
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditTierDialog({
  tier,
  onClose,
  onSubmit,
}: {
  tier: PlatformTier;
  onClose: () => void;
  onSubmit: (input: Record<string, unknown>) => void;
}) {
  const [price, setPrice] = React.useState(String(tier.price));
  const [durationDays, setDurationDays] = React.useState(String(tier.durationDays));
  const [target, setTarget] = React.useState(tier.target ?? "");
  const [modules, setModules] = React.useState<string[]>(tier.includedModules);

  const yearly = Number(price) || 0;
  const monthly = monthlyEquivalent(yearly);

  function toggle(module: string) {
    setModules((current) =>
      current.includes(module)
        ? current.filter((entry) => entry !== module)
        : [...current, module],
    );
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit {tier.name}</DialogTitle>
          <DialogDescription>
            Price, term, audience line, and the portals this tier grants.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tier-price">Yearly price (USD)</Label>
            <Input
              id="tier-price"
              type="number"
              min="0"
              step="1"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              What the school pays for a year, whatever its size.{" "}
              {yearly > 0 ? (
                <>
                  That is {USD_CENTS.format(monthly)} a month. Zero means the tier is
                  priced on request.
                </>
              ) : (
                "Zero means the tier is priced on request."
              )}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tier-duration">One term (days)</Label>
            <Input
              id="tier-duration"
              type="number"
              min="1"
              step="1"
              value={durationDays}
              onChange={(event) => setDurationDays(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              365 gives a year. A two year renewal runs twice this long. The
              licence ends on its end date and the school is locked until it is
              renewed.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tier-target">Audience line</Label>
            <Input
              id="tier-target"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            />
          </div>

          <div>
            <p className="text-xs font-medium">Included portals</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {PORTALS.map((portal) => (
                <Button
                  key={portal}
                  type="button"
                  size="sm"
                  variant={modules.includes(portal) ? "default" : "outline"}
                  onClick={() => toggle(portal)}
                >
                  {portal.toLowerCase()}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() =>
              onSubmit({
                price: yearly,
                durationDays: Number(durationDays) || 365,
                target: target.trim() || null,
                includedModules: modules,
              })
            }
          >
            Save tier
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
