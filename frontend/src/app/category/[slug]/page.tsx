import { CatalogClient } from "@/components/catalog/CatalogClient";
import { api } from "@/lib/api";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let initialProducts: Product[] = [];
  try {
    const res = await api.getProducts({ category: slug, currency: "NGN" }, true);
    initialProducts = res.products;
  } catch {
    // Graceful empty fallback if API is offline.
  }

  return <CatalogClient slug={slug} initialProducts={initialProducts} />;
}
