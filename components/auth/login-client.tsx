"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useI18n } from "@/lib/i18n/locale-provider";
import type { MessageKey } from "@/lib/i18n/messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type LoginState = "default" | "error" | "loading";

async function postLogin(
  email: string,
  password: string,
  t: (key: MessageKey) => string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const response = await fetch("/api/session/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (response.ok) {
    const data = await response.json().catch(() => ({}));
    const role =
      data && typeof data === "object"
        ? (data as { profile?: { role?: string } }).profile?.role
        : undefined;
    try {
      window.sessionStorage.setItem(
        "sys_roles",
        JSON.stringify(role ? [role] : []),
      );
    } catch {
      // Storage unavailable — nav gates deny by default, login still works.
    }
    return { ok: true };
  }
  const data = await response.json().catch(() => undefined);
  const message =
    typeof data === "object" && data && "message" in data
      ? String((data as { message: unknown }).message)
      : t("login.failed");
  return { ok: false, message };
}

export function LoginClient() {
  const router = useRouter();
  const { t, locale, setLocale } = useI18n();
  const [email, setEmail] = React.useState("tariq.mansoor@edara.io");
  const [password, setPassword] = React.useState("••••••••••••");
  const [showPassword, setShowPassword] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const [previewState, setPreviewState] = React.useState<LoginState>("default");

  const isLoading = pending || previewState === "loading";
  const showError = previewState === "error" || (error !== "" && previewState === "default");

  async function submit() {
    setPending(true);
    setError("");
    try {
      const result = await postLogin(email.trim(), password, t);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(t("login.unavailable"));
    } finally {
      setPending(false);
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError(t("login.validationRequired"));
      return;
    }
    void submit();
  }

  function handlePreviewState(state: LoginState) {
    setPreviewState(state);
    if (state === "default") setError("");
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-surface p-8">
      {/* Top minimal bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-sm bg-primary font-headline text-label-lg text-on-primary">
            E
          </div>
          <span className="font-headline text-title-md text-on-surface">
            Edara Platform
          </span>
        </div>
        <div className="flex items-center gap-3">
          {/* State preview switcher */}
          <div
            className="inline-flex gap-1 rounded-sm border border-border bg-surface-card p-1"
            role="group"
            aria-label="State preview"
          >
            {(["default", "error", "loading"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handlePreviewState(s)}
                className={
                  previewState === s
                    ? "rounded-sm bg-primary px-2 py-1 font-label text-label-sm text-on-primary"
                    : "rounded-sm px-2 py-1 font-label text-label-sm text-on-surface-muted hover:text-on-surface"
                }
              >
                {s === "default"
                  ? "Default"
                  : s === "error"
                    ? "Error"
                    : "Loading"}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-sm border border-border bg-surface-card">
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={
                locale === "en"
                  ? "h-[38px] rounded-l-sm bg-primary px-3 font-label text-label-md text-on-primary"
                  : "h-[38px] rounded-l-sm bg-surface-card px-3 font-label text-label-md text-on-surface-muted hover:text-on-surface"
              }
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLocale("ar")}
              className={
                locale === "ar"
                  ? "h-[38px] rounded-r-sm bg-primary px-3 font-arabic text-arabic-sm text-on-primary"
                  : "h-[38px] rounded-r-sm bg-surface-card px-3 font-arabic text-arabic-sm text-on-surface-muted hover:text-on-surface"
              }
            >
              AR
            </button>
          </div>
        </div>
      </header>

      {/* Centered auth card */}
      <main className="mx-auto my-auto w-full max-w-[420px] py-12">
        <div className="flex flex-col gap-8 rounded-sm border border-border bg-surface-card p-8">
          {/* Header */}
          <div className="flex flex-col gap-1">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-sm bg-primary text-on-primary">
                <ShieldIcon />
              </div>
              <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-muted">
                Internal Operations Console
              </span>
            </div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Super admin sign in
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Restricted to Edara platform owners and authorized operations
              staff.
            </p>
          </div>

          {/* Inline error banner */}
          {showError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-sm border border-error bg-error-container p-3"
            >
              <ErrorIcon />
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-error-container">
                  Authentication failed
                </span>
                <span className="font-body text-body-sm text-on-error-container">
                  {previewState === "error"
                    ? "Invalid email or password. 2 attempts remaining before temporary lock."
                    : error}
                </span>
              </div>
            </div>
          )}

          {/* Form */}
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {/* Email */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="login-email"
                className="font-label text-label-md text-on-surface"
              >
                Work email
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-on-surface-muted">
                  <Mail size={18} aria-hidden />
                </span>
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  dir="ltr"
                  className="h-[38px] rounded-sm border-border bg-surface-card pl-9 pr-3 font-body text-body-md text-on-surface focus:border-border-strong focus:ring-0"
                />
              </div>
            </div>

            {/* Password with show/hide */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="font-label text-label-md text-on-surface"
                >
                  Password
                </label>
                <a
                  href="#reset"
                  className="font-label text-label-sm text-on-surface-muted underline hover:text-on-surface"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-on-surface-muted">
                  <Lock size={18} aria-hidden />
                </span>
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  dir="ltr"
                  className="h-[38px] rounded-sm border-border bg-surface-card pl-9 pr-9 font-body text-body-md text-on-surface focus:border-border-strong focus:ring-0"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 text-on-surface-muted hover:text-on-surface"
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden />
                  ) : (
                    <Eye size={18} aria-hidden />
                  )}
                </button>
              </div>
            </div>

            {/* Sign-in button */}
            <Button
              type="submit"
              disabled={isLoading || !email.trim() || !password}
              className="h-[38px] w-full rounded-sm bg-primary-btn text-on-primary-btn hover:bg-primary"
              onClick={(e) => {
                if (previewState === "loading") {
                  e.preventDefault();
                }
              }}
            >
              {isLoading && (
                <span className="size-[18px] animate-spin" aria-hidden>
                  <LoaderIcon />
                </span>
              )}
              <span className="font-label text-label-lg">
                {isLoading ? "Verifying credentials..." : "Sign in to console"}
              </span>
            </Button>
          </form>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-border pt-4 text-on-surface-muted">
            <span className="flex items-center gap-1 font-body text-body-sm">
              <span className="size-2 rounded-full bg-success" aria-hidden />
              All platform services operational
            </span>
            <span className="font-label text-label-sm tabular-nums">
              v4.12.0
            </span>
          </div>
        </div>
      </main>

      {/* Page footer */}
      <footer className="mx-auto w-full max-w-5xl text-center">
        <p className="font-body text-body-sm text-on-surface-muted">
          Edara Multi-Tenant School Management SaaS · Super Admin Access Only
        </p>
      </footer>
    </div>
  );
}

function ShieldIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-0.5 shrink-0 text-error"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function LoaderIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="animate-spin"
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}