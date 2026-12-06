import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/site/Shell";

export const dynamicParams = false;
const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

const PAGES: Record<string, { title: string; body: string[] }> = {
  about: { title: "About LUMI", body: [
    "LUMI is an independent product-discovery guide. We look for useful home and everyday products and explain why they might be worth your money.",
    "LUMI is not a store. You cannot buy from us. When you click “View on…” you go to the retailer, who handles price, checkout, delivery and returns.",
    "We earn a commission from qualifying purchases made through our links, at no extra cost to you. That is how LUMI is funded. See the affiliate disclosure for details."] },
  contact: { title: "Contact", body: [
    email ? `Email us at ${email}.` : "A public contact address has not been configured yet. The site owner sets it with the NEXT_PUBLIC_CONTACT_EMAIL environment variable.",
    "For questions about an order, delivery or return, please contact the retailer you bought from, as LUMI does not process orders."] },
  "affiliate-disclosure": { title: "Affiliate disclosure", body: [
    "LUMI participates in affiliate programs. When you click a link to a retailer and make a qualifying purchase, LUMI may earn a commission at no additional cost to you.",
    "Where LUMI is an approved participant in the Amazon Associates Program, LUMI earns from qualifying purchases. Amazon and the Amazon logo are trademarks of Amazon.com, Inc. or its affiliates.",
    "Affiliate relationships do not buy positive coverage. Prices and availability are controlled by retailers, can change at any time, and the retailer’s displayed price at checkout is final."] },
  privacy: { title: "Privacy policy", body: [
    "LUMI records first-party analytics: page views, product views and outbound retailer clicks. We store a one-way hashed visitor identifier (not your IP address or name) so we can count unique visitors, and the market (India or US) inferred from your country.",
    "We do not sell personal data. Retailers you click through to have their own privacy policies. Staff accounts store an email address for sign-in.",
    "To ask about or delete data associated with you, contact us using the details on the Contact page."] },
  terms: { title: "Terms and conditions", body: [
    "LUMI provides product information for general guidance only. We try to keep it accurate but make no warranty, and details may change without notice.",
    "Purchases are made with third-party retailers under their terms. LUMI is not a party to those transactions and is not responsible for products, pricing, delivery or returns.",
    "Content on LUMI may not be copied for commercial use without permission."] },
  cookies: { title: "Cookie policy", body: [
    "Public pages of LUMI do not set advertising cookies. Staff who sign in to the admin dashboard receive strictly necessary authentication cookies.",
    "Analytics are first-party and do not use third-party tracking cookies."] },
};

export function generateStaticParams() { return Object.keys(PAGES).map((page) => ({ page })); }
type P = { params: Promise<{ page: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const pg = PAGES[(await params).page];
  return pg ? { title: pg.title, alternates: { canonical: `/${(await params).page}` } } : {};
}
export default async function Page({ params }: P) {
  const pg = PAGES[(await params).page];
  if (!pg) notFound();
  return (<><PageTitle title={pg.title} /><div className="mx-auto max-w-2xl space-y-5 px-5 text-lg leading-relaxed text-ink-2">{pg.body.map((t) => <p key={t}>{t}</p>)}</div></>);
}
