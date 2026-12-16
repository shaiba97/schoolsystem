"use client";

import * as React from "react";
import { useI18n } from "@/lib/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n();
  const next = locale === "en" ? "ar" : "en";
  const label = locale === "en" ? "EN · LTR" : "AR · RTL";

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn("font-mono text-xs", className)}
      onClick={() => setLocale(next)}
      aria-label={locale === "en" ? "Switch to Arabic" : "Switch to English"}
    >
      {label}
    </Button>
  );
}
