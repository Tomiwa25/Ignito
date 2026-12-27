import Link from "next/link";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import { api } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  try {
    const res = await api.getProduct(slug, true);
    return <ProductDetailClient product={res.product} />;
  } catch {
    return (
      <main className="mx-auto max-w-xl px-5 py-28 text-center">
        <h1 className="font-editorial text-4xl font-light text-[#141414]">
          Piece not found
        </h1>
        <p className="mt-3 text-sm text-[#6E6A63]">
          This edition may have sold out or moved from the archive.
        </p>
        <Link
          href="/category/all"
          className="mt-8 inline-flex min-h-[44px] items-center justify-center bg-[#141414] px-8 text-[11px] font-medium tracking-[0.18em] text-[#F8F7F4] uppercase"
        >
          Return to Collection
        </Link>
      </main>
    );
  }
}
