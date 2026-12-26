import { q } from "@/lib/db";
import { appSecret, requireArea } from "@/lib/security";
import { siteUrl } from "@/lib/settings";
import { callbackKey } from "@/lib/tracking";
import { hosts } from "@/lib/ads";
import { KEYS, ready } from "@/lib/integrations";
import { rotateKey } from "@/app/actions/money";
import { ActionForm, Submit } from "@/components/client";
import { Checks, None, Part, SettingsGroup, Title } from "@/components/money";
const NAMES = { security: "Site security and scheduled jobs", email: "Email", stripe: "Stripe payments", adsense: "AdSense revenue import", adsterra: "Adsterra revenue import" } as const;
export default async function Page() {
  await requireArea("integrations");
  const secret = await appSecret(), nets = await q("select * from affiliate_networks order by name");
  return <><Title t="Integration Settings" x="Secret keys are read from the server's environment variables. They are never stored in the database or shown here." />
    <Checks items={[...(Object.keys(NAMES) as (keyof typeof NAMES)[]).map((k) => [ready(k), `${NAMES[k]}: ${ready(k) ? "ready" : `missing ${KEYS[k].filter((x) => !process.env[x]).join(", ")}`}`] as [boolean, string]), [hosts("adsterra").length > 0, `Adsterra script hosts: ${hosts("adsterra").join(", ") || "none"}`], [hosts("monetag").length > 0, `Monetag script hosts: ${hosts("monetag").join(", ") || "none"}`]]} />
    <Part t="Conversion callbacks" x="Give each network its own address. Anyone with the address can report conversions, so treat it like a password.">{nets.length ? <div className="space-y-4">{nets.map((n) => <details key={n.id} className="card p-5"><summary className="font-semibold">{n.name}<span className="ml-2 text-sm font-normal text-muted">{n.callback_enabled ? "Callback on" : "Callback off. Turn it on in the network's settings"}</span></summary><p className="mt-3 text-sm text-muted">Replace each part in braces with the network&apos;s own macro.</p><p className="mt-2 rounded-xl bg-soft p-3 font-mono text-sm break-all">{`${siteUrl()}/api/postback/${n.id}?key=${callbackKey(secret, n.id, n.key_version)}&click_id={click_id}&txid={transaction_id}&amount={payout}&currency=USD&status={status}`}</p><ActionForm action={rotateKey} keep className="mt-3"><input type="hidden" name="id" value={n.id} /><Submit className="btn btn-line btn-sm" confirm="The current address will stop working. Continue?">Replace key</Submit></ActionForm></details>)}</div> : <None>Add a network under Affiliate Marketing first.</None>}</Part>
    <Part t="Stripe webhook"><p className="card p-5 text-sm break-all">Send checkout.session.completed, checkout.session.async_payment_succeeded, charge.refunded and charge.dispute.created to <b className="font-mono">{siteUrl()}/api/stripe/webhook</b></p></Part>
    <SettingsGroup group="Sponsorship and payments" title="Sponsorship and payments" /><SettingsGroup group="Exchange rates" title="Exchange rates" /></>;
}
