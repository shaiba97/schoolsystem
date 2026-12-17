"use client";

import * as React from "react";
import { Landmark, Pencil, Plus, Trash2 } from "lucide-react";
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

type BankAccount = {
  id: string;
  bank: string;
  currency: string;
  holder: string;
  accountNumber: string;
  bban: string;
  isDefault: boolean;
};

const INITIAL: BankAccount[] = [
  {
    id: "acc-1",
    bank: "Al Rajhi Bank",
    currency: "SAR",
    holder: "Edara Technologies LLC",
    accountNumber: "304000010006080941283",
    bban: "SA0380000000608010167519",
    isDefault: true,
  },
  {
    id: "acc-2",
    bank: "Emirates NBD",
    currency: "AED / USD",
    holder: "Edara Technologies LLC",
    accountNumber: "1014829104201",
    bban: "",
    isDefault: false,
  },
];

type Draft = {
  bank: string;
  currency: string;
  holder: string;
  accountNumber: string;
  bban: string;
};

const EMPTY_DRAFT: Draft = {
  bank: "",
  currency: "",
  holder: "",
  accountNumber: "",
  bban: "",
};

export function AccountsPanel() {
  const [accounts, setAccounts] = React.useState<BankAccount[]>(INITIAL);
  const [editing, setEditing] = React.useState<BankAccount | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [deleting, setDeleting] = React.useState<BankAccount | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-headline text-title-md text-on-surface">
          Platform Receiving Bank Accounts
        </h2>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex h-[38px] items-center gap-2 rounded-sm bg-primary-btn px-4 font-label text-label-md text-on-primary-btn hover:bg-primary"
        >
          <Plus size={16} aria-hidden />
          Add bank account
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-sm border border-border bg-surface-card p-8 text-center">
          <Landmark size={24} aria-hidden className="text-on-surface-muted" />
          <p className="font-label text-label-lg text-on-surface">
            No receiving accounts yet
          </p>
          <p className="font-body text-body-sm text-on-surface-muted">
            Add the bank accounts schools send payments to.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => (
            <article
              key={account.id}
              className={
                account.isDefault
                  ? "flex flex-col gap-1 rounded-sm border border-primary p-4"
                  : "flex flex-col gap-1 rounded-sm border border-border p-4"
              }
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-label text-label-lg text-on-surface">
                  {account.bank} ({account.currency})
                </span>
                {account.isDefault ? (
                  <span className="rounded-full bg-primary px-2 py-0.5 font-label text-label-sm text-on-primary">
                    Default
                  </span>
                ) : null}
              </div>
              <span className="font-body text-body-sm text-on-surface">
                Holder: {account.holder}
              </span>
              <span
                dir="ltr"
                className="font-label text-body-sm tabular-nums text-on-surface"
              >
                Acc: {account.accountNumber}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">
                BBAN (Optional): {account.bban || "—"}
              </span>
              <div className="mt-2 flex items-center gap-3 border-t border-border pt-2">
                {!account.isDefault ? (
                  <button
                    type="button"
                    onClick={() =>
                      setAccounts((current) =>
                        current.map((row) => ({
                          ...row,
                          isDefault: row.id === account.id,
                        })),
                      )
                    }
                    className="font-label text-label-sm text-on-surface underline"
                  >
                    Set default
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setEditing(account)}
                  className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface underline"
                >
                  <Pencil size={12} aria-hidden />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(account)}
                  className="inline-flex items-center gap-1 font-label text-label-sm text-error underline"
                >
                  <Trash2 size={12} aria-hidden />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {creating || editing ? (
        <AccountDialog
          account={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSave={(draft) => {
            if (editing) {
              setAccounts((current) =>
                current.map((row) =>
                  row.id === editing.id ? { ...row, ...draft } : row,
                ),
              );
            } else {
              setAccounts((current) => [
                ...current,
                {
                  id: `acc-${Date.now()}`,
                  ...draft,
                  isDefault: current.length === 0,
                },
              ]);
            }
            setCreating(false);
            setEditing(null);
          }}
        />
      ) : null}

      {deleting ? (
        <Dialog open onOpenChange={(open) => (open ? undefined : setDeleting(null))}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete bank account?</DialogTitle>
              <DialogDescription>
                {deleting.bank} ({deleting.currency}) will be removed from the
                receiving accounts list.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccounts((current) =>
                    current.filter((row) => row.id !== deleting.id),
                  );
                  setDeleting(null);
                }}
                className="h-[38px] rounded-sm bg-error px-3 font-label text-label-md text-on-error"
              >
                Delete account
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

function AccountDialog({
  account,
  onClose,
  onSave,
}: {
  account: BankAccount | null;
  onClose: () => void;
  onSave: (draft: Draft) => void;
}) {
  const [form, setForm] = React.useState<Draft>(
    account
      ? {
          bank: account.bank,
          currency: account.currency,
          holder: account.holder,
          accountNumber: account.accountNumber,
          bban: account.bban,
        }
      : EMPTY_DRAFT,
  );
  const [error, setError] = React.useState<string | null>(null);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit() {
    if (!form.bank.trim() || !form.holder.trim() || !form.accountNumber.trim()) {
      setError("Bank name, account holder, and account number are required.");
      return;
    }
    onSave({
      bank: form.bank.trim(),
      currency: form.currency.trim() || "USD",
      holder: form.holder.trim(),
      accountNumber: form.accountNumber.trim(),
      bban: form.bban.trim(),
    });
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-headline text-title-md">
            {account ? "Edit bank account" : "Add bank account"}
          </DialogTitle>
          <DialogDescription>
            The platform receiving account shown to schools on payment
            instructions. BBAN is optional.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <Label htmlFor="bank-name">Bank name</Label>
            <Input
              id="bank-name"
              value={form.bank}
              onChange={(e) => update("bank", e.target.value)}
              placeholder="Al Rajhi Bank"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="bank-currency">Currency label</Label>
            <Input
              id="bank-currency"
              value={form.currency}
              onChange={(e) => update("currency", e.target.value)}
              placeholder="SAR"
            />
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <Label htmlFor="bank-holder">Account holder name</Label>
            <Input
              id="bank-holder"
              value={form.holder}
              onChange={(e) => update("holder", e.target.value)}
              placeholder="Edara Technologies LLC"
            />
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <Label htmlFor="bank-number">Account number</Label>
            <Input
              id="bank-number"
              dir="ltr"
              value={form.accountNumber}
              onChange={(e) => update("accountNumber", e.target.value)}
              placeholder="304000010006080941283"
            />
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <Label htmlFor="bank-bban">BBAN (optional)</Label>
            <Input
              id="bank-bban"
              dir="ltr"
              value={form.bban}
              onChange={(e) => update("bban", e.target.value)}
              placeholder="SA0380000000608010167519"
            />
          </div>
        </div>

        {error ? (
          <p role="alert" className="font-body text-body-sm text-error">
            {error}
          </p>
        ) : null}

        <DialogFooter>
          <button
            type="button"
            onClick={onClose}
            className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            className="h-[38px] rounded-sm bg-primary-btn px-4 font-label text-label-md text-on-primary-btn hover:bg-primary"
          >
            Save account
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
