"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n/locale-provider";
import type { MessageKey } from "@/lib/i18n/messages";
import { LanguageToggle } from "@/components/portal/language-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PlatformRole = "SUPER_ADMIN" | "SUPPORT";

type LoginResult =
  | { ok: true; role: PlatformRole }
  | { ok: false; message: string };

async function postLogin(
  email: string,
  password: string,
  t: (key: MessageKey) => string,
): Promise<LoginResult> {
  const response = await fetch("/api/session/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (response.ok) {
    const data = await response.json().catch(() => ({}));
    const role =
      data && typeof data === "object" && (data as { profile?: { role?: string } }).profile?.role;
    try {
      window.sessionStorage.setItem("sys_roles", JSON.stringify(role ? [role] : []));
    } catch {
      // Storage unavailable — nav gates deny by default, login still works.
    }
    return { ok: true, role: role === "SUPPORT" ? "SUPPORT" : "SUPER_ADMIN" };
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
  const { t } = useI18n();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");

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

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-6 p-4">
      <div className="flex justify-end">
        <LanguageToggle />
      </div>
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <ShieldCheck size={20} aria-hidden />
        </span>
        <h1 className="text-lg font-semibold tracking-tight">{t("login.platformConsole")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("login.providerAccess")}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("login.adminSignIn")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="login-email">{t("login.emailRequired")}</Label>
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="root@platform.dev"
                autoComplete="username"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="login-password">{t("login.passwordRequired")}</Label>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button
              type="submit"
              className="w-full"
              disabled={pending || !email.trim() || !password}
            >
              {pending ? t("login.signingInDots") : t("login.signIn")}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {t("login.adminsOnly")}
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
