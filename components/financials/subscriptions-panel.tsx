"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  History,
  Plus,
} from "lucide-react";
import type {
  PlatformSubscriptionFinancial,
} from "@/lib/api/platform-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RecordPaymentDialog } from "@/components/financials/record-payment-dialog";
import type { PlatformCurrencyRow } from "@/lib/api/platform-types";

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const LOCAL = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const STATUS_VARIANT = {
  PAID: "default",
  PARTIAL: "secondary",
  OVERDUE: "destructive",
  UNPRICED: "outline",
} as const;

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toISOString().slice(0, 10);
}

export type PaymentInput = {
  tenantId: string;
  licenseId?: string;
  amount: number;
  currency: string;
  method: "BANK_TRANSFER" | "CHEQUE" | "CASH" | "BANK_API";
  paidAt: string;
  reference?: string;
  notes?: string;
};

export function SubscriptionsPanel({
  rows,
  currencies,
  isSuperAdmin,
  onRecordPayment,
  onIssueReceipt,
}: {
  rows: PlatformSubscriptionFinancial[];
  currencies: PlatformCurrencyRow[];
  isSuperAdmin: boolean;
  onRecordPayment: (input: PaymentInput) => void;
  onIssueReceipt: (input: {
    tenantId: string;
    licenseId?: string;
    amount?: number;
    currency: string;
  }) => void;
}) {
  const router = useRouter();
  const [paying, setPaying] = React.useState<PlatformSubscriptionFinancial | null>(null);

  if (rows.length === 0) {
    return (
      <p className="pt-4 text-sm text-muted-foreground">
        No schools hold a license yet, so there is nothing to bill.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4 pt-4">
      <div className="border-t">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>School</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead className="text-right">Monthly</TableHead>
              <TableHead className="text-right">Yearly</TableHead>
              <TableHead className="text-right">Term due</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.tenantId}>
                <TableCell>
                  <span className="font-medium">{row.name}</span>
                  <p className="text-xs text-muted-foreground">
                    {row.countryCode ?? "—"} · {row.currency}
                  </p>
                </TableCell>
                <TableCell>
                  {row.tier ? (
                    <Badge variant="outline">{row.tier}</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">No license</span>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono text-sm">
                  {row.localPrice === null ? (
                    <span
                      className="text-xs text-muted-foreground"
                      title="This school bills in a currency with no configured rate"
                    >
                      no rate for {row.currency}
                    </span>
                  ) : (
                    <>
                      {LOCAL.format(row.localPrice)}
                      <span className="ml-1 text-xs text-muted-foreground">
                        {row.currency}
                      </span>
                    </>
                  )}
                </TableCell>
                <TableCell className="text-right font-mono text-sm">
                  {USD.format(row.priceUsd)}
                </TableCell>
                <TableCell className="text-right font-mono text-sm">
                  {row.termYears ? (
                    <>
                      {row.termYears}{" "}
                      {row.termYears === 1 ? "year" : "years"}
                      <p className="text-xs font-normal text-muted-foreground">
                        {row.localTermTotal === null
                          ? "—"
                          : LOCAL.format(row.localTermTotal)}
                      </p>
                    </>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDate(row.startedAt)} → {formatDate(row.expiresAt)}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANT[row.status]}>{row.status}</Badge>
                  {row.paymentType ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {row.paymentType.replace(/_/g, " ").toLowerCase()}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    {isSuperAdmin ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setPaying(row)}
                      >
                        <Plus size={14} aria-hidden />
                        Payment
                      </Button>
                    ) : null}
                    {isSuperAdmin && row.licenseId ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          onIssueReceipt({
                            tenantId: row.tenantId,
                            licenseId: row.licenseId ?? undefined,
                            // What has been paid is what the receipt says. With
                            // nothing paid, the server prices the receipt from
                            // the term the school bought.
                            ...(row.paidAmount > 0 ? { amount: row.paidAmount } : {}),
                            currency: row.currency,
                          })
                        }
                      >
                        <FileText size={14} aria-hidden />
                        Receipt
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        router.push(`/financials/subscriptions/${row.tenantId}`);
                      }}
                    >
                      <History size={14} aria-hidden />
                      History
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {paying ? (
        <RecordPaymentDialog
          subscription={paying}
          currencies={currencies}
          onClose={() => setPaying(null)}
          onSubmit={(input) => {
            onRecordPayment(input);
            setPaying(null);
          }}
        />
      ) : null}


    </div>
  );
}
