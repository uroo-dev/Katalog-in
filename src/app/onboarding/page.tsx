import { redirect } from "next/navigation";
import { getCurrentUserWithStore } from "@/lib/auth";
import { OnboardingWizard } from "@/components/auth/OnboardingWizard";

export const metadata = {
  title: "Setup Toko",
};

export default async function OnboardingPage() {
  const auth = await getCurrentUserWithStore();
  if (!auth) {
    redirect("/login");
  }
  if (auth.store) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <OnboardingWizard userName={auth.user.name} />
    </main>
  );
}
