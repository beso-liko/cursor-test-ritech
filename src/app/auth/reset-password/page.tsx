"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createBrowserClient } from "@/lib/supabase/client";
import AuthPageHeader from "@/components/AuthPageHeader";
import AuthLanguageSwitcher from "@/components/AuthLanguageSwitcher";
import { useLanguage } from "@/components/LanguageProvider";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [ready, setReady] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The /auth/callback route already exchanged the code and established a
  // session before redirecting here. We just verify the session is present.
  useEffect(() => {
    const supabase = createBrowserClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        setSessionError(t("auth.reset.sessionError"));
      }
      setReady(true);
    });
  }, [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirm) {
      setError(t("auth.reset.error.mismatch"));
      return;
    }

    if (password.length < 6) {
      setError(t("auth.reset.error.short"));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = createBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(updateError.message);
        setLoading(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError(t("auth.reset.error.unexpected"));
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-6 md:px-8 md:py-8">
      <AuthLanguageSwitcher />
      <div className="w-full max-w-sm">
        <AuthPageHeader />
        <p className="text-center text-sm text-muted-foreground -mt-4 mb-8">
          {t("auth.reset.subtitle")}
        </p>

        {!ready ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : sessionError ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-xl px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{sessionError}</span>
            </div>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => router.push("/auth/forgot-password")}
            >
              {t("auth.reset.requestNew")}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="password">{t("auth.reset.password")}</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm">{t("auth.reset.confirm")}</Label>
              <Input
                id="confirm"
                type="password"
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-xl px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t("auth.reset.submitting")}
                </>
              ) : (
                t("auth.reset.submit")
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
