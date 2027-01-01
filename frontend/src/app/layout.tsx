import type { Metadata } from "next";
import "./globals.css";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileNavDrawer } from "@/components/layout/MobileNavDrawer";
import { StoreProvider } from "@/components/providers/StoreProvider";

export const metadata: Metadata = {
  title: "IGNITO — Quietly Extraordinary Fine Jewelry",
  description:
    "Sculptural 18k gold, sterling silver, and baroque pearl jewelry designed for timeless presence. Dual-currency NGN & USD checkout secured by Payaza.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600;1,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#191919]">
        <StoreProvider>
          <Header />
          <div className="flex-1">{children}</div>
          <Footer />
          <CartDrawer />
          <MobileNavDrawer />
        </StoreProvider>
      </body>
    </html>
  );
}
