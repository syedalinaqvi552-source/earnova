import { q } from "./db";
import { cached, bust } from "./cache";

// Every owner-editable setting, with the default used until the admin changes it.
export const SETTINGS = {
  site_name: { d: "Earnova.ai", label: "Site name", group: "General" },
  tagline: { d: "Discover Opportunities. Unlock Your Income.", label: "Tagline", group: "General" },
  contact_email: { d: "", label: "Public contact email", group: "General", help: "Shown on the contact and legal pages." },
  legal_entity: { d: "", label: "Legal owner or company name", group: "General", help: "Shown in the terms and privacy policy." },
  legal_country: { d: "", label: "Governing law (country or state)", group: "General" },
  announcement: { d: "", label: "Announcement bar", group: "General", help: "Leave empty to hide." },
  social_x: { d: "", label: "X profile URL", group: "General" },
  social_instagram: { d: "", label: "Instagram URL", group: "General" },
  social_youtube: { d: "", label: "YouTube URL", group: "General" },
  social_linkedin: { d: "", label: "LinkedIn URL", group: "General" },
  google_verification: { d: "", label: "Google Search Console verification code", group: "SEO" },
  bing_verification: { d: "", label: "Bing verification code", group: "SEO" },
  ads_direct: { d: "0", bool: true, label: "Enable direct and sponsored ads", group: "Advertising" },
  ads_adsense: { d: "0", bool: true, label: "Enable Google AdSense", group: "Advertising", help: "Turn on only after Google approves the site." },
  adsense_client: { d: "", label: "AdSense publisher ID (ca-pub-…)", group: "Advertising" },
  ads_monetag: { d: "0", bool: true, label: "Enable Monetag", group: "Advertising", help: "Use banner formats only. Check that running it beside AdSense is allowed by both networks." },
  ads_adsterra: { d: "0", bool: true, label: "Enable Adsterra", group: "Advertising", help: "Use banner or native formats only, never popunders." },
  ads_txt: { d: "", label: "ads.txt contents", group: "Advertising", area: true, help: "Paste the lines each network gives you." },
  referral_open: { d: "1", bool: true, label: "Accept influencer applications", group: "Referral program" },
  referral_commission: { d: "0", label: "Default commission per valid signup (USD)", group: "Referral program" },
  referral_hold_days: { d: "14", label: "Days before a signup can become valid", group: "Referral program" },
  referral_min_payout: { d: "50", label: "Minimum withdrawal (USD)", group: "Referral program" },
  referral_payouts: { d: "0", bool: true, label: "Enable payouts", group: "Referral program", help: "Keep off until the program is funded. Withdrawal requests are refused while off." },
  link_fail_limit: { d: "3", label: "Failed link checks before a listing is flagged", group: "Maintenance" },
  link_auto_inactive: { d: "0", bool: true, label: "Mark flagged listings inactive automatically", group: "Maintenance" },
  stale_days: { d: "120", label: "Days until a listing needs re-verification", group: "Maintenance" },
} satisfies Record<string, { d: string; label: string; group: string; help?: string; bool?: boolean; area?: boolean }>;

export type SettingKey = keyof typeof SETTINGS;
export type Settings = Record<SettingKey, string>;

export const getSettings = () =>
  cached("settings", 30, async () => {
    const rows = await q<{ key: string; value: string }>("select key, value from settings");
    const saved = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return Object.fromEntries(Object.entries(SETTINGS).map(([k, s]) => [k, saved[k] ?? s.d])) as Settings;
  });
export async function setSetting(key: string, value: string) {
  await q("insert into settings (key, value) values ($1,$2) on conflict (key) do update set value = excluded.value", [key, value]);
  bust();
}
export const siteUrl = () =>
  (process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, "");
