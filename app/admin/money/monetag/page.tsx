import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import { hosts } from "@/lib/ads";
import { AdUnits, Checks, None, Part, SettingsGroup, Title } from "@/components/money";
export default async function Page() {
  await requireArea("ads");
  const s = await getSettings(), ads = await q("select * from ads where network = 'monetag' order by id desc");
  return <><Title t="Monetag" x="In-page units only. OnClick, push notification, vignette and interstitial formats are not supported, because they interrupt visitors and can break AdSense rules." />
    <Checks items={[[hosts("monetag").length > 0, `Approved script hosts: ${hosts("monetag").join(", ") || "none. Set MONETAG_SCRIPT_HOSTS on the server"}`], [ads.some((a) => a.enabled), "At least one enabled unit"], [s.ads_monetag === "1", "Monetag switched on"], [s.ads_adsense !== "1", "AdSense is off. In-page units are never shown while AdSense is in use"]]} />
    <SettingsGroup group="Monetag" /><AdUnits ads={ads} network="monetag" />
    <Part t="Revenue figures"><None>We could not confirm a public Monetag revenue API. Export your statistics there and import the file in Transactions.</None></Part></>;
}
