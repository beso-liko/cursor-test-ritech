"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createBrowserClient } from "@/lib/supabase/client";
import AuthPageHeader from "@/components/AuthPageHeader";
import AuthLanguageSwitcher from "@/components/AuthLanguageSwitcher";
import { useLanguage } from "@/components/LanguageProvider";

export default function ForgotPasswordPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createBrowserClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
        }
      );

      if (resetError) {
        setError(resetError.message);
        setLoading(false);
        return;
      }

      setSent(true);
    } catch {
      setError(t("auth.forgot.error.unexpected"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-background px-4 py-6 md:px-8 md:py-8">
      <AuthLanguageSwitcher />
      <div className="w-full max-w-sm">
        <AuthPageHeader />
        <p className="text-center text-sm text-muted-foreground -mt-4 mb-8">
          {t("auth.forgot.subtitle")}
        </p>

        {sent ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 w-full">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t("auth.forgot.sent", { email })}</span>
            </div>
            <Link
              href="/auth/login"
              className="text-sm text-primary font-medium hover:underline mt-2"
            >
              {t("auth.forgot.back")}
            </Link>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">{t("auth.login.email")}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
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
                    {t("auth.forgot.sending")}
                  </>
                ) : (
                  t("auth.forgot.submit")
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground mt-6">
              {t("auth.forgot.remembered")}{" "}
              <Link
                href="/auth/login"
                className="text-primary font-medium hover:underline"
              >
                {t("auth.forgot.back")}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
