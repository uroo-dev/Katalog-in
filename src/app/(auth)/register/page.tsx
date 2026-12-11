import { redirect } from "next/navigation";
import { getCurrentUserWithStore } from "@/lib/auth";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata = {
  title: "Daftar",
};

export default async function RegisterPage() {
  const auth = await getCurrentUserWithStore();
  if (auth) {
    redirect(auth.store ? "/dashboard" : "/onboarding");
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center px-4 py-10">
      <RegisterForm />
    </main>
  );
}
