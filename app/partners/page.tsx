import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
export const metadata = { title: "Become a partner", description: "Work with Earnova.ai as an earning platform, affiliate network, advertiser or creator.", alternates: { canonical: "/partners" } };
const WAYS: [string, string, string, string][] = [
  ["Earning platforms", "Keep your listing accurate. Send your rates, countries and payout methods with a source. This is free, and paying does not make a detail verified.", "/submit", "Submit or correct a listing"],
  ["Affiliate and CPA partners", "Offer our readers a free registration, a trial or an app. We support click IDs and server-to-server conversion callbacks.", "#enquiry", "Send your program details"],
  ["Advertisers", "Book a labelled place on the homepage or a category page.", "/advertise", "See packages"],
  ["Creators", "Share the directory and earn a share of verified partner revenue.", "/influencers", "Join the influencer program"],
];
export default function Page() {
  return <div className="wrap py-12"><h1 className="max-w-3xl text-4xl font-extrabold sm:text-6xl">Become a partner</h1><p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">We work with companies that pay people fairly and describe their work honestly.</p>
    <div className="mt-12 grid gap-12 lg:grid-cols-[1.1fr_1fr]"><ul>{WAYS.map(([t, d, h, a]) => <li key={t} className="border-t border-line py-6"><h2 className="text-2xl font-bold">{t}</h2><p className="mt-2 leading-relaxed text-muted">{d}</p><p className="mt-3"><Link href={h} className="link">{a}</Link></p></li>)}</ul><div className="card self-start p-6 sm:p-8" id="enquiry"><h2 className="mb-6 text-2xl font-bold">Tell us about your program</h2><ContactForm topics={["Affiliate or CPA partnership", "Earning platform", "Brand partnership", "Something else"]} /></div></div></div>;
}
