"use client";

import * as React from "react";
import { CheckCircle2, ReceiptText } from "lucide-react";
import type { PlatformUpgradeRequest } from "@/lib/api/plan-types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const USD2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const SAR2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "SAR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function currencyFor(code: string | null) {
  if (code && code.toUpperCase() === "SAR") return SAR2;
  return USD2;
}

function formatDate(value: string) {
  try {
    return new Date(value).toISOString().slice(0, 10);
  } catch {
    return value;
  }
}

function RequestCard({
  request,
  onReview,
}: {
  request: PlatformUpgradeRequest;
  onReview: (request: PlatformUpgradeRequest) => void;
}) {
  const fmt = currencyFor(request.tenantCurrency);
  const school = request.tenantName ?? request.tenantId;
  const requestedPlan = request.requestedPlanName ?? request.requestedPlanCode ?? "—";

  return (
    <div className="overflow-hidden rounded-sm border border-border bg-surface-card">
      <div className="flex flex-col gap-3 p-4">
        {/* Header: school + requested plan + status */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate rounded-full bg-surface-subtle px-2 py-0.5 font-label text-label-sm text-on-surface-muted">
                {school}
              </span>
              {request.tenantSlug ? (
                <span className="truncate text-on-surface-muted">/{request.tenantSlug}</span>
              ) : null}
            </div>
            <div className=" mt-1 flex items-center gap-2 text-on-surface-muted">
              {request.tenantCountryCode ? (
                <span className="text-label-sm">{request.tenantCountryCode}</span>
              ) : null}
              {request.tenantTimezone ? (
                <span className="text-label-sm">{request.tenantTimezone}</span>
              ) : null}
              {request.tenantCurrency ? (
                <span className="text-label-sm">{request.tenantCurrency}</span>
              ) : null}
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
            Pending
          </span>
        </div>

        {/* Requested plan + amount */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-label text-label-md text-on-surface">{requestedPlan}</div>
            {request.requestedYears ? (
              <div className="text-on-surface-muted">{request.requestedYears} year{request.requestedYears > 1 ? "s" : ""}</div>
            ) : null}
          </div>
          <div className="shrink-0 text-right font-label tabular-nums text-on-surface">
            {fmt.format(request.requestedTermTotal ?? request.requestedYearlyPrice ?? 0)}
          </div>
        </div>

        {/* Plan before / after + discount */}
        {(request.currentPlanCode || request.discountAmount != null) && (
          <div className="grid gap-2 rounded-sm border border-border bg-surface-subtle p-3">
            <div className="text-label-sm font-label text-on-surface-muted">Plan</div>
            <div className="flex flex-col gap-2 text-body-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-on-surface-muted">Current</span>
                <span className="font-label tabular-nums text-on-surface">
                  {request.currentPlanCode ?? "—"} · {request.currentPlanName ?? ""}
                  {request.currentYearlyPrice != null ? ` · ${fmt.format(request.currentYearlyPrice)}` : ""}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-on-surface-muted">Requested</span>
                <span className="font-label tabular-nums text-on-surface">
                  {request.requestedPlanCode ?? "—"} · {request.requestedPlanName ?? ""}
                  {request.requestedYears ? ` · ${request.requestedYears}y` : ""}
                  {request.requestedYearlyPrice != null ? ` · ${fmt.format(request.requestedYearlyPrice)}` : ""}
                </span>
              </div>
              {request.discountAmount != null && (
                <div className="flex items-center justify-between gap-3 rounded-sm bg-success-container px-2.5 py-1">
                  <span className="text-label-sm text-on-success-container">Discount</span>
                  <span className="font-label tabular-nums text-on-success-container">
                    {fmt.format(request.discountAmount)}
                    {request.discountPercent != null ? ` (${request.discountPercent}%)` : ""}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Payment info */}
        {request.paidAmount != null && (
          <div className="flex items-center justify-between gap-3 rounded-sm border border-border bg-surface-subtle p-3">
            <span className="text-label-sm text-on-surface-muted">Paid to date</span>
            <span className="font-label tabular-nums text-on-surface">{fmt.format(request.paidAmount)}</span>
          </div>
        )}

        {/* Coupon */}
        {request.coupon ? (
          <div className="rounded-sm border border-success/40 bg-success-container/30 p-3">
            <div className="text-label-sm font-label text-on-success-container">Coupon: {request.coupon.code}</div>
            <div className="mt-1 text-body-sm">
              {request.coupon.kind === "percent" ? (
                <span className="text-on-surface-muted">{request.coupon.value}% off</span>
              ) : (
                <span className="text-on-surface-muted">{fmt.format(request.coupon.value)} off</span>
              )}
              {request.coupon.partnerName ? (
                <> via {request.coupon.partnerName}</>
              ) : null}
              {request.coupon.partnerCommissionPercent != null ? (
                <> · partner earns {request.coupon.partnerCommissionPercent}%</>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Note */}
        {request.note ? (
          <div className="rounded-sm border border-border bg-surface-subtle p-3 text-body-sm text-on-surface-muted">
            {request.note}
          </div>
        ) : null}

        {/* Requested at + review button */}
        <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <div className="text-on-surface-muted">
            Requested by {request.requestedBy ?? "—"} ·{" "}
            <span className="tabular-nums">{formatDate(request.requestedAt)}</span>
          </div>
          <button
            type="button"
            onClick={() => onReview(request)}
            className="h-[32px] rounded-sm bg-primary-btn px-3 font-label text-label-sm text-on-primary-btn hover:bg-primary"
          >
            Review
          </button>
        </div>
      </div>
    </div>
  );
}

export function UpgradeRequestsPanel({
  requests,
  isSuperAdmin,
  onApprove,
}: {
  requests: PlatformUpgradeRequest[];
  isSuperAdmin: boolean;
  onApprove: (id: string) => void;
}) {
  const [review, setReview] = React.useState<PlatformUpgradeRequest | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-success-container px-2.5 py-1 font-label text-label-sm text-on-success-container">
          <span className="size-1.5 rounded-full bg-success" aria-hidden />
          Live queue · {requests.length} pending
        </span>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-sm border border-border bg-surface-card p-6 text-center text-on-surface-muted">
          No pending upgrade requests.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {requests.map((request) => (
            <RequestCard key={request.id} request={request} onReview={setReview} />
          ))}
        </div>
      )}

      <Dialog open={review !== null} onOpenChange={(open) => (open ? undefined : setReview(null))}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-headline text-title-md">
              <ReceiptText size={18} aria-hidden />
              Review Upgrade Request
            </DialogTitle>
            <DialogDescription>
              Verify the school profile, plan, and payment before approving.
            </DialogDescription>
          </DialogHeader>
          {review ? <RequestCard request={review} onReview={() => {}} /> : null}
          <DialogFooter>
            <button
              type="button"
              onClick={() => setReview(null)}
              className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface"
            >
              Close
            </button>
            {isSuperAdmin && review ? (
              <button
                type="button"
                onClick={() => {
                  onApprove(review.id);
                  setReview(null);
                }}
                className="inline-flex h-[38px] items-center gap-1.5 rounded-sm bg-success px-4 font-label text-label-md text-on-success"
              >
                <CheckCircle2 size={16} aria-hidden />
                Approve &amp; Activate
              </button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
