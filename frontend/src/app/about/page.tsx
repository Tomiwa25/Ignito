import Link from "next/link";
import { ProvenanceTimeline } from "@/components/about/ProvenanceTimeline";
import { StudioArtwork } from "@/components/ui/StudioArtwork";

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
      <div className="grid items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
            About IGNITO
          </p>
          <h1 className="section-title mt-3 text-[#141414]">
            Sculptural objects built for quiet permanence
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-[#6E6A63] sm:text-base">
            IGNITO is a contemporary fine jewelry house focused on organic contours,
            tactile balance, and restrained elegance. Rather than seasonal excess,
            we release compact studio editions engineered to soften with wear and
            endure beyond trends.
          </p>
          <Link
            href="/category/all"
            className="editorial-link mt-8 text-[#141414]"
          >
            Explore the Archive
          </Link>
        </div>
        <div className="aspect-[4/5] overflow-hidden bg-[#EFEAE1] lg:col-span-6">
          <StudioArtwork
            artworkKey="hero"
            imageUrl="/images/ignito/exp-natural-diamonds_2326afdb.jpg"
            alt="IGNITO studio sculptural craftsmanship"
            tone="warm"
          />
        </div>
      </div>

      <section className="mt-20">
        <h2 className="font-editorial mb-6 text-3xl font-light text-[#141414]">
          From Wax to Wearable Form
        </h2>
        <ProvenanceTimeline />
      </section>
    </main>
  );
}
