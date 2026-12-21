import ClerkSignUpPanel from "@/components/ClerkSignUpPanel";
import AuthPageHeader from "@/components/AuthPageHeader";
import AuthLanguageSwitcher from "@/components/AuthLanguageSwitcher";

export default function SignUpPage() {
  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-6 md:px-8 md:py-8 bg-background">
      <AuthLanguageSwitcher />
      <div className="w-full max-w-md">
        <AuthPageHeader />
        <ClerkSignUpPanel />
      </div>
    </div>
  );
}
