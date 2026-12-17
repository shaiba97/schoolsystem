"use client";

import type { PlatformFinancialsOverview } from "@/lib/api/platform-types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const LOCAL = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function Metric({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "positive" | "negative";
}) {
  return (
    <div className="flex flex-col gap-1 rounded-sm border border-border bg-surface-card p-4">
      <p className="font-label text-label-sm uppercase tracking-wider text-on-surface-muted">
        {label}
      </p>
      <p
        className={`font-stat text-stat-lg tabular-nums ${
          tone === "negative" ? "text-error" : "text-on-surface"
        }`}
      >
        {value}
      </p>
      {hint ? <p className="font-body text-body-sm text-on-surface-muted">{hint}</p> : null}
    </div>
  );
}

export function OverviewPanel({
  overview,
}: {
  overview: PlatformFinancialsOverview | null;
}) {
  if (!overview) {
    return (
      <p className="pt-4 text-sm text-muted-foreground">
        No financial data has been recorded yet.
      </p>
    );
  }

  const { totals, countries } = overview;
  const negative = totals.netProfit < 0;

  return (
    <div className="flex flex-col gap-8 pt-4">
      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="Platform revenue"
          value={USD.format(totals.revenue)}
          hint={`${totals.paymentCount} payments received`}
        />
        <Metric
          label="Platform expenses"
          value={USD.format(totals.expenses)}
          hint={`${totals.expenseCount} costs logged`}
        />
        <Metric
          label="Net profit"
          value={USD.format(totals.netProfit)}
          hint={`${totals.marginPct}% margin`}
          tone={negative ? "negative" : undefined}
        />
        <Metric
          label="Markets with income"
          value={String(countries.filter((row) => row.localIncome > 0).length)}
          hint={`${countries.length} countries with activity`}
        />
      </section>

      <section>
        <h2 className="font-headline text-title-md text-on-surface">Country breakdown</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Local income and costs in each market&apos;s own currency, with the net
          converted to USD at the current rate. A market appears once money moves
          in its currency, and a global cost is not charged to any single market.
        </p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {countries.map((country) => (
            <li key={country.countryCode} className="flex flex-col gap-1 rounded-sm border border-border bg-surface-card p-4">
              <div className="flex items-baseline gap-2">
                <span className="font-label text-label-lg text-on-surface">{country.countryName}</span>
                <span className="font-body text-body-sm text-on-surface-muted">
                  {country.currency}
                </span>
              </div>
              <p className="font-stat text-label-lg text-on-surface tabular-nums">
                {LOCAL.format(country.localIncome)}
                <span className="ml-1 font-body text-body-sm text-on-surface-muted">income</span>
              </p>
              <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                {LOCAL.format(country.localExpenses)} expenses
              </p>
              <p
                className={`font-label text-label-md tabular-nums ${
                  country.netProfitUsd < 0 ? "text-error" : "text-success"
                }`}
              >
                {USD.format(country.netProfitUsd)} net
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-headline text-title-md text-on-surface">Consolidated P&L</h2>
        <div className="mt-3 border-t">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Market</TableHead>
                <TableHead>Currency</TableHead>
                <TableHead className="text-right">Revenue (USD)</TableHead>
                <TableHead className="text-right">Costs (USD)</TableHead>
                <TableHead className="text-right">Net (USD)</TableHead>
                <TableHead className="text-right">Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {countries.map((country) => (
                <TableRow key={country.countryCode}>
                  <TableCell className="text-sm">
                    {country.countryName}
                    <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                      {country.countryCode}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {country.currency}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {USD.format(country.localIncome / country.rateToUsd)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {USD.format(country.localExpenses / country.rateToUsd)}
                  </TableCell>
                    <TableCell
                      className={`text-right font-mono text-sm ${
                        country.netProfitUsd < 0 ? "text-destructive" : ""
                      }`}
                    >
                      {USD.format(country.netProfitUsd)}
                    </TableCell>
                  <TableCell className="text-right font-mono text-sm text-muted-foreground">
                    {country.marginPct}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
