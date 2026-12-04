import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans, IBM_Plex_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StoreProvider } from "@/components/store-provider";
import { CartDrawerLazy } from "@/components/CartDrawerLazy";
import { JsonLd } from "@/components/JsonLd";
import { organizationLd, websiteLd } from "@/lib/seo";
import { SITE } from "@/lib/site";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap", axes: ["wdth", "opsz"] });
const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap" });
const plexDeva = IBM_Plex_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "500"], variable: "--font-plex-deva", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}, Kanpur | Sofas, beds, wardrobes made to measure`, template: `%s | ${SITE.name}, Kanpur` },
  description: "Sheesham and mango wood furniture from our Panki workshop: sofas, beds, wardrobes, dining sets and mattresses, ready to ship or made to your size. Free delivery and installation in Kanpur and Lucknow.",
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.name, locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#E8EBE4", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={`${bricolage.variable} ${plex.variable} ${plexDeva.variable}`}>
      <body className="min-h-dvh antialiased">
        <a href="#main" className="sr-only z-[60] bg-indigo px-3 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
          Skip to content
        </a>
        <StoreProvider>
          <p className="bg-indigo px-4 py-1.5 text-center text-xs text-white" data-testid="demo-banner">
            Demo store for a fictional brand. Payments are in test mode and orders are not delivered.
          </p>
          <Header />
          <main id="main" tabIndex={-1} className="outline-none">{children}</main>
          <Footer />
          <CartDrawerLazy />
        </StoreProvider>
        <JsonLd data={organizationLd()} />
        <JsonLd data={websiteLd()} />
      </body>
    </html>
  );
}
