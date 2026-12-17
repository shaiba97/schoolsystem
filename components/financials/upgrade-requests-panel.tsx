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

function formatDate(value: string) {
  try {
    return new Date(value).toISOString().slice(0, 10);
  } catch {
    return value;
  }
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

      <div className="overflow-x-auto rounded-sm border border-border">
        <table className="w-full border-collapse text-start text-body-sm">
          <thead className="border-b border-border bg-surface-subtle">
            <tr>
              <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                School
              </th>
              <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                Requested plan
              </th>
              <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">
                Amount
              </th>
              <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                Requested date
              </th>
              <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                Status
              </th>
              <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {requests.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-on-surface-muted">
                  No pending upgrade requests.
                </td>
              </tr>
            ) : (
              requests.map((request) => (
                <tr key={request.id} className="hover:bg-surface-subtle">
                  <td className="px-3 py-3 font-label text-on-surface">
                    {request.tenantName ?? request.tenantId ?? "—"}
                  </td>
                  <td className="px-3 py-3 text-on-surface">
                    {request.requestedPlanName ??
                      request.requestedPlanCode ??
                      "—"}
                    {request.requestedYears ? ` (${request.requestedYears}y)` : ""}
                  </td>
                  <td className="px-3 py-3 text-end font-label tabular-nums text-on-surface">
                    {USD2.format(
                      request.requestedTermTotal ??
                        request.requestedYearlyPrice ??
                        0,
                    )}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-on-surface-muted">
                    {formatDate(request.requestedAt)}
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-full bg-warning-container px-2 py-1 font-label text-label-sm text-on-warning-container">
                      Pending
                    </span>
                  </td>
                  <td className="px-3 py-3 text-end">
                    <button
                      type="button"
                      onClick={() => setReview(request)}
                      className="h-[32px] rounded-sm bg-primary-btn px-3 font-label text-label-sm text-on-primary-btn hover:bg-primary"
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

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
          {review ? (
            <div className="flex flex-col gap-3 font-body text-body-sm">
              <div className="rounded-sm border border-border p-3">
                <div className="font-label text-label-lg text-on-surface">
                  {review.tenantName ?? review.tenantId ?? "—"}
                </div>
                <div className="text-on-surface-muted">
                  Requested {review.requestedPlanName ?? review.requestedPlanCode ?? "—"} ·{" "}
                  {USD2.format(
                    review.requestedTermTotal ??
                      review.requestedYearlyPrice ??
                      0,
                  )}
                </div>
              </div>
              {review.note ? (
                <div className="rounded-sm border border-border bg-surface-subtle p-3 text-on-surface-muted">
                  {review.note}
                </div>
              ) : null}
              <div className="rounded-sm border border-border p-3">
                <div className="font-label text-label-md text-on-surface">
                  Request details
                </div>
                <div className="mt-1 text-on-surface-muted">
                  Requested by {review.requestedBy ?? "—"} ·{" "}
                  <span className="tabular-nums">{formatDate(review.requestedAt)}</span>
                </div>
              </div>
            </div>
          ) : null}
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
