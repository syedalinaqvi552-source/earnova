import { getCountries } from "@/lib/platforms";
import { SKILLS } from "@/lib/recommend";
import { getUser } from "@/lib/security";
import { Finder } from "@/components/finder";
export const metadata = { title: "AI Side Hustle Finder", description: "Answer eight questions and get earning platforms matched to your country, skills, time and payout methods.", alternates: { canonical: "/finder" } };
export default async function Page() {
  const [c, u] = await Promise.all([getCountries(), getUser()]);
  return <div className="wrap max-w-4xl py-12"><h1 className="text-4xl font-extrabold sm:text-5xl">AI Side Hustle Finder</h1><p className="mt-4 mb-10 max-w-2xl text-lg text-muted">Eight quick questions. Your answers stay on this page and are not stored.</p><Finder countries={c.map(({ code, name, blocked_methods }) => ({ code, name, blocked: blocked_methods }))} skills={Object.keys(SKILLS)} start={u ? { country: u.country, ...u.prefs } : {}} /></div>;
}
