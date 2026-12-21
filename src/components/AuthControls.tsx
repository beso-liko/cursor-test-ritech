"use client";

import { SignInButton, SignUpButton, Show, UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/LanguageProvider";

export default function AuthControls() {
  const { t } = useLanguage();

  return (
    <div className="flex items-center gap-2">
      <Show when="signed-out">
        <SignInButton mode="redirect">
          <Button variant="outline" size="sm">
            {t("auth.controls.signIn")}
          </Button>
        </SignInButton>
        <SignUpButton mode="redirect">
          <Button size="sm">{t("auth.controls.signUp")}</Button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <UserButton
          appearance={{
            elements: {
              avatarBox: "w-8 h-8 ring-2 ring-background",
            },
          }}
        />
      </Show>
    </div>
  );
}
