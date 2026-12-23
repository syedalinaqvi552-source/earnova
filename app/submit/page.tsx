import { getCategories, getPlatform } from "@/lib/platforms";
import { submitPlatform } from "@/app/actions/user";
import { ActionForm, Submit } from "@/components/client";
export const metadata = { title: "Submit a platform or correction", description: "Suggest an earning platform or correct a listing. Editors review every submission.", alternates: { canonical: "/submit" } };
export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string; slug?: string }> }) {
  const sp = await searchParams, p = sp.slug ? await getPlatform(sp.slug) : undefined, cats = await getCategories();
  const kind = p ? (sp.kind === "report" ? "report" : "update") : "new";
  const title = kind === "new" ? "Suggest a platform" : kind === "report" ? `Report a problem with ${p!.name}` : `Correct the ${p!.name} listing`;
  return (
    <div className="wrap max-w-2xl py-12"><h1 className="text-4xl font-extrabold">{title}</h1><p className="mt-4 mb-8 text-lg text-muted">{kind === "new" ? "Send genuine platforms that pay people. Listing is free, and an editor checks each one." : "Tell us what is wrong and include a source if you can. Nothing changes until an editor confirms it."}</p>
      <ActionForm action={submitPlatform} className="space-y-5"><input type="hidden" name="kind" value={kind} /><input type="hidden" name="slug" value={p?.slug ?? ""} /><input name="website2" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />
        {kind === "new" && <><label className="block"><span className="label">Platform name</span><input className="input" name="name" required maxLength={120} /></label><label className="block"><span className="label">Official website</span><input className="input" name="website_url" type="url" required placeholder="https://" /></label><label className="block"><span className="label">Category</span><select className="input" name="category">{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label></>}
        <label className="block"><span className="label">{kind === "new" ? "How does it pay people?" : kind === "report" ? "What happened?" : "What should change?"}</span><textarea className="input min-h-36" name="details" required minLength={15} maxLength={4000} /></label>
        <label className="block"><span className="label">Source link <span className="font-normal text-muted">(optional)</span></span><input className="input" name="source_url" type="url" placeholder="Official page that confirms this" /></label>
        <label className="block"><span className="label">Your email <span className="font-normal text-muted">(optional, only used to ask a question)</span></span><input className="input" name="email" type="email" /></label>
        {kind !== "report" && <label className="flex items-center gap-2.5"><input type="checkbox" name="is_owner" className="size-4.5 accent-emerald" />I work for this platform</label>}
        <Submit>{kind === "new" ? "Send suggestion" : kind === "report" ? "Send report" : "Send correction"}</Submit></ActionForm></div>
  );
}
