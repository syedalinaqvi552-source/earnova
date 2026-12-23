import { CHECKED } from "./platforms";
const base = "https://contentrewards.com/c/campaigns/";
// Rates are the figures in each campaign page's own title. Budgets were not confirmed, so they are left blank.
// Listings expire 14 days after the check so stale campaigns never stay on the site.
export const CAMPAIGNS = [
  { title: "OpenClips clipping campaign", url: base + "27181a8d-4df7-4d41-a4ec-1e98ac7efa39", rate: "$2.50 per 1,000 views before fees" },
  { title: "Clips and Views clipping campaign", url: base + "616a3179-b894-4d06-9dd2-db9c8ecdccf2", rate: "$1.50 per 1,000 views before fees" },
  { title: "The 1000 video editing clipping campaign", url: base + "ead57182-0e92-459c-8d86-a7eb9b5a3ea9", rate: "$0.50 per 1,000 views before fees" },
].map((c) => ({ ...c, platform: "content-rewards", checked: CHECKED, expires: "2027-01-06", note: "Rate taken from the campaign page title. Open the campaign to confirm it is still accepting clips and how much budget is left." }));
