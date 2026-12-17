"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import type { PlatformTier } from "@/lib/api/plan-types";
import { monthlyEquivalent } from "@/lib/api/plan-types";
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

const PORTAL_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  ACADEMIC: "Academic Affairs",
  FINANCIAL: "Financial Affairs",
  TEACHER: "Teacher",
  GUARDIAN: "Guardian",
  STUDENT: "Student",
  TRANSPORT: "Transportation",
  RECEPTION: "Reception",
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
  counts,
  isSuperAdmin,
  onUpdate,
  onDelete,
}: {
  tiers: PlatformTier[];
  counts: Record<string, number>;
  isSuperAdmin: boolean;
  onUpdate: (id: string, input: Record<string, unknown>) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = React.useState<PlatformTier | null>(null);
  const [deleting, setDeleting] = React.useState<PlatformTier | null>(null);

  if (tiers.length === 0) {
    return (
      <div className="rounded-sm border border-border bg-surface-card p-8 text-center">
        <p className="font-label text-label-lg text-on-surface">
          No plan tiers yet
        </p>
        <p className="mt-1 font-body text-body-sm text-on-surface-muted">
          Create a tier to make it available to schools.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tiers.map((tier) => {
          const portals = tier.includedModules.map(
            (module) => PORTAL_LABELS[module] ?? module,
          );
          const featureLevels =
            typeof tier.features.levels === "number"
              ? tier.features.levels
              : typeof tier.features.educationalLevels === "number"
                ? tier.features.educationalLevels
                : 5;
          const monthly = tier.monthlyPrice || monthlyEquivalent(tier.price);
          return (
            <article
              key={tier.id}
              className="flex flex-col justify-between gap-4 rounded-sm border border-border bg-surface-card p-5"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-headline text-title-md text-on-surface">
                    {tier.name}
                  </h3>
                  <span
                    className={
                      tier.isActive
                        ? "rounded-full bg-success-container px-2 py-1 font-label text-label-sm text-on-success-container"
                        : "rounded-full bg-surface-muted px-2 py-1 font-label text-label-sm text-on-surface-muted"
                    }
                  >
                    {tier.isActive ? "Active" : "Archived"}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {tier.target ?? "General purpose school package."}
                </p>
                <div className="flex items-baseline gap-2 pt-1">
                  <span className="font-stat text-headline-lg tabular-nums text-on-surface">
                    {tier.price > 0 ? USD.format(Math.round(monthly)) : "Quote"}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    {tier.price > 0
                      ? `/mo · ${USD.format(tier.price)}/yr`
                      : "based"}
                  </span>
                </div>
                <div className="flex flex-col gap-1 border-t border-border pt-2 font-body text-body-sm">
                  <div>
                    <strong className="font-label text-on-surface">
                      Levels ({featureLevels}):
                    </strong>{" "}
                    <span className="text-on-surface-muted">
                      Kindergarten, Elementary, Intermediate, Secondary,
                      University
                    </span>
                  </div>
                  <div>
                    <strong className="font-label text-on-surface">
                      Portals ({portals.length}):
                    </strong>{" "}
                    <span className="text-on-surface-muted">
                      {portals.length > 0 ? portals.join(", ") : "None"}
                    </span>
                  </div>
                  <div className="tabular-nums text-on-surface-muted">
                    {counts[tier.id] ?? 0} active schools
                  </div>
                </div>
              </div>

              {isSuperAdmin ? (
                <div className="flex gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => setEditing(tier)}
                    className="h-[38px] flex-1 rounded-sm border border-border font-label text-label-md text-on-surface hover:border-border-strong"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(tier)}
                    className="inline-flex h-[38px] items-center gap-1 rounded-sm border border-border px-3 font-label text-label-md text-error"
                  >
                    <Trash2 size={14} aria-hidden />
                    Delete
                  </button>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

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
    </>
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

        <dl className="grid gap-1 border-t border-border pt-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-on-surface-muted">Tier</dt>
            <dd className="font-label text-label-md">{tier.code}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-on-surface-muted">Price</dt>
            <dd className="font-label text-label-md">{priceLabel(tier)}</dd>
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
            <p className="text-xs text-on-surface-muted">
              What the school pays for a year, whatever its size.{" "}
              {yearly > 0 ? (
                <>
                  That is {USD_CENTS.format(monthly)} a month. Zero means the
                  tier is priced on request.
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
            <p className="font-label text-label-md text-on-surface">
              Included portals
            </p>
            <p className="mb-1 font-body text-body-sm text-on-surface-muted">
              At least one portal is required.
            </p>
            <div className="flex flex-wrap gap-2">
              {PORTALS.map((portal) => (
                <button
                  key={portal}
                  type="button"
                  onClick={() => toggle(portal)}
                  className={
                    modules.includes(portal)
                      ? "flex items-center gap-2 rounded-sm border border-primary px-2 py-1 font-body text-body-sm"
                      : "flex items-center gap-2 rounded-sm border border-border px-2 py-1 font-body text-body-sm text-on-surface-muted"
                  }
                >
                  <span
                    aria-hidden
                    className={
                      modules.includes(portal)
                        ? "size-2 rounded-full bg-primary"
                        : "size-2 rounded-full border border-border-strong"
                    }
                  />
                  {PORTAL_LABELS[portal] ?? portal}
                </button>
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
            disabled={modules.length === 0}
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
