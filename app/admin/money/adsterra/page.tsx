import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import { hosts } from "@/lib/ads";
import { AdUnits, Checks, SettingsGroup, SyncPanel, Title } from "@/components/money";
export default async function Page() {
  await requireArea("ads");
  const s = await getSettings(), ads = await q("select * from ads where network = 'adsterra' order by id desc");
  return <><Title t="Adsterra" x="Banner and native units only. Each unit runs in its own isolated frame." />
    <Checks items={[[hosts("adsterra").length > 0, `Approved script hosts: ${hosts("adsterra").join(", ") || "none"}`], [(s.earnova_bundle === "1" && hosts("adsterra").includes("bauval.org")) || ads.some((a) => a.enabled), "At least one enabled unit, or the Earnova units are on"], [s.ads_adsterra === "1", "Adsterra switched on"], [s.ads_adsense !== "1" || s.ads_mix === "1", "Not blocked by AdSense. While AdSense is on, only the first network in your order is used"]]} />
    <SettingsGroup group="Adsterra" /><AdUnits ads={ads} network="adsterra" />
    <SyncPanel provider="adsterra" /></>;
}
