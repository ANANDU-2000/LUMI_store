import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/utils";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "LUMI — Find products actually worth buying", template: "%s · LUMI" },
  description: "LUMI is an independent product-discovery guide. We curate useful home and everyday finds and link to trusted retailers.",
  openGraph: { siteName: "LUMI", type: "website", url: SITE_URL },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const org = { "@context": "https://schema.org", "@type": "Organization", name: "LUMI", url: SITE_URL, logo: `${SITE_URL}/brand/lumi-icon.svg` };
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="min-h-screen antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
        {children}
      </body>
    </html>
  );
}
