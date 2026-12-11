import { redirect } from "next/navigation";
import { getCurrentUserWithStore } from "@/lib/auth";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getCurrentUserWithStore();
  if (!auth) {
    redirect("/login");
  }
  if (!auth.store) {
    redirect("/onboarding");
  }

  return (
    <DashboardShell
      store={{
        id: auth.store.id,
        name: auth.store.name,
        slug: auth.store.slug,
        isOpen: auth.store.isOpen,
      }}
      userEmail={auth.user.email}
    >
      {children}
    </DashboardShell>
  );
}
