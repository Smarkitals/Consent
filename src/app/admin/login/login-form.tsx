"use client";

import { useState, useTransition } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { devError, devLog, isDev } from "@/lib/dev-log";

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const safeNext =
    nextPath &&
    nextPath.startsWith("/admin") &&
    !nextPath.startsWith("//") &&
    nextPath !== "/admin/login"
      ? nextPath
      : "/admin/dashboard";

  return (
    <Card className="w-full max-w-md border-[var(--border-soft)] bg-white/90 shadow-sm">
      <CardHeader className="space-y-1 pb-2">
        <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Sign in</CardTitle>
        <CardDescription className="text-[var(--text-muted)]">
          Supabase email and password. Your staff profile is provisioned automatically.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            startTransition(async () => {
              const supabase = createSupabaseBrowserClient();
              const { data, error: signError } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
              });
              if (signError) {
                devError("[admin-auth:login-form] sign-in failed", signError);
                setError(
                  isDev
                    ? signError.message
                    : "We could not sign you in. Check your email and password, then try again."
                );
                return;
              }
              devLog("[admin-auth:login-form] sign-in ok", {
                email: data.user?.email,
                redirectTo: safeNext,
              });
              try {
                await fetch("/api/admin/auth/record-login", { method: "POST", credentials: "include" });
              } catch {
                /* login still succeeds if audit endpoint is unavailable */
              }
              window.location.assign(safeNext);
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="email" className="text-[var(--text-charcoal)]">
              Email
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border-[var(--border-soft)] bg-white"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-[var(--text-charcoal)]">
              Password
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border-[var(--border-soft)] bg-white"
            />
          </div>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" variant="forest" className="w-full" disabled={pending}>
            {pending ? "Signing in…" : "Continue"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
