import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import { AdUnits, Checks, SettingsGroup, SyncPanel, Title } from "@/components/money";
export default async function Page() {
  await requireArea("ads");
  const s = await getSettings(), ads = await q("select * from ads where network = 'adsense' order by id desc");
  return <><Title t="Google AdSense" x="Your site must be approved by Google before anything can appear." />
    <Checks items={[[!!s.adsense_client, "Publisher ID entered"], [/google\.com/i.test(s.ads_txt), "Google's line added to ads.txt"], [ads.some((a) => a.enabled && /^\d{6,20}$/.test(a.adsense_slot)), "At least one enabled unit with a slot ID"], [s.cmp === "google", "Certified consent message ready for Europe, the UK and Switzerland"], [s.ads_adsense === "1", "AdSense switched on"], [s.ads_master === "1", "Advertising master switch on"]]} />
    <SettingsGroup group="Google AdSense" /><AdUnits ads={ads} network="adsense" />
    <SyncPanel provider="adsense" /></>;
}
