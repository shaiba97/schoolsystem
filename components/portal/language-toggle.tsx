"use client";

import * as React from "react";
import { useI18n } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n();

  return (
    <div
      className={cn(
        "inline-flex rounded-sm border border-border bg-surface-card",
        className,
      )}
      role="group"
      aria-label="Language toggle"
    >
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={cn(
          "h-[38px] rounded-s-sm px-3 font-label text-label-md transition-colors",
          locale === "en"
            ? "bg-primary text-on-primary"
            : "text-on-surface-muted hover:text-on-surface",
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale("ar")}
        aria-pressed={locale === "ar"}
        className={cn(
          "h-[38px] rounded-e-sm px-3 font-arabic text-arabic-sm transition-colors",
          locale === "ar"
            ? "bg-primary text-on-primary"
            : "text-on-surface-muted hover:text-on-surface",
        )}
      >
        AR
      </button>
    </div>
  );
}
