import { redirect } from "next/navigation";
import { getCurrentUserWithStore } from "@/lib/auth";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata = {
  title: "Masuk",
};

export default async function LoginPage() {
  const auth = await getCurrentUserWithStore();
  if (auth) {
    redirect(auth.store ? "/dashboard" : "/onboarding");
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <LoginForm />
    </main>
  );
}
