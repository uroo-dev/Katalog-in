import { redirect } from "next/navigation";
import { getCurrentUserWithStore } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LinksManager } from "@/components/dashboard/LinksManager";

export const metadata = {
  title: "Kelola Bio Link",
};

export default async function DashboardLinksPage() {
  const auth = await getCurrentUserWithStore();
  if (!auth?.store) {
    redirect("/onboarding");
  }

  const links = await prisma.storeLink.findMany({
    where: { storeId: auth.store.id },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return <LinksManager initialLinks={links} />;
}
