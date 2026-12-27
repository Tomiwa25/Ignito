import Link from "next/link";

const POLICIES: Record<string, { title: string; body: string[] }> = {
  "privacy-policy": {
    title: "Privacy Policy",
    body: [
      "IGNITO collects only the contact, shipping, and order details required to fulfill your purchases, manage client accounts, and dispatch Inner Circle updates when you explicitly opt in.",
      "Payment card details are handled directly inside Payaza's encrypted checkout modal and never touch IGNITO servers.",
    ],
  },
  "terms-conditions": {
    title: "Terms & Conditions",
    body: [
      "All orders are confirmed only upon server-side payment verification via Payaza. Limited studio editions are held for 30 minutes upon checkout initiation.",
      "Prices are displayed in NGN or USD using curated boutique pricing and enforced strictly by the server at checkout.",
    ],
  },
  "shipping-policy": {
    title: "Shipping Policy",
    body: [
      "Complimentary insured courier delivery applies automatically on orders of ₦250,000+ or $200+. Standard Lagos dispatches leave our studio within 1–2 business days.",
      "International courier orders ship with full transit insurance and customs documentation.",
    ],
  },
  "refund-policy": {
    title: "Refund Policy",
    body: [
      "Unworn pieces in original studio packaging may be exchanged or refunded within 14 days of delivery. Due to hygiene standards, pierced earrings are final sale unless arriving damaged.",
    ],
  },
  "accessibility-statement": {
    title: "Accessibility Statement",
    body: [
      "IGNITO is committed to accessible, keyboard-navigable luxury e-commerce featuring semantic landmarks, clear focus outlines, 44px+ touch targets, and reduced-motion respect.",
    ],
  },
};

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[slug] || {
    title: "Client Care Policy",
    body: ["Reach out to studio@ignito.studio for questions regarding orders, care, or shipping."],
  };

  return (
    <main className="mx-auto max-w-2xl px-5 py-16 lg:py-24">
      <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
        IGNITO Client Care
      </p>
      <h1 className="section-title mt-3 text-[#141414]">{policy.title}</h1>
      <div className="mt-8 space-y-5 text-sm leading-relaxed text-[#6E6A63] sm:text-base">
        {policy.body.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
      <Link href="/" className="editorial-link mt-10 text-[#141414]">
        Return Home
      </Link>
    </main>
  );
}
