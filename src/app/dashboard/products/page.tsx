import { redirect } from "next/navigation";
import { getCurrentUserWithStore } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductsManager } from "@/components/dashboard/ProductsManager";

export const metadata = {
  title: "Produk & Stok",
};

export default async function DashboardProductsPage() {
  const auth = await getCurrentUserWithStore();
  if (!auth?.store) {
    redirect("/onboarding");
  }

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { storeId: auth.store.id },
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true } },
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.category.findMany({
      where: { storeId: auth.store.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  return <ProductsManager initialProducts={products} initialCategories={categories} />;
}
