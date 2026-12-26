import Link from "next/link";
import { ContactForm } from "@/components/contact-form";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Contact Us", description: "Contact the Earnova.ai team.", alternates: { canonical: "/contact" } };
export default async function Page() {
  const s = await getSettings();
  return <div className="wrap max-w-2xl py-12"><h1 className="text-4xl font-extrabold">Contact Us</h1><p className="mt-4 mb-8 text-lg text-muted">For a mistake in a listing, use <Link className="link" href="/submit">the correction form</Link>. We cannot help with payments owed by other platforms.{s.contact_email && <> You can also write to <a className="link" href={`mailto:${s.contact_email}`}>{s.contact_email}</a>.</>}</p><ContactForm topics={["General question", "Account help", "Privacy request", "Partnership", "Press"]} /></div>;
}
