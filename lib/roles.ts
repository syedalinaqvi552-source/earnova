// What each staff role may open. Checked on the server for every page and action.
export const ROLES = ["user", "marketing", "finance", "admin"] as const;
export type Role = (typeof ROLES)[number];
export type Area = "overview" | "links" | "ads" | "offers" | "sponsors" | "influencers" | "fraud" | "ledger" | "payouts" | "integrations";
const CAN: Record<Role, readonly Area[] | "all"> = {
  user: [],
  marketing: ["overview", "links", "ads", "offers", "sponsors", "influencers"],
  finance: ["overview", "ledger", "payouts", "sponsors", "influencers", "fraud"],
  admin: "all",
};
export const can = (role: string | undefined, area: Area) => { const c = CAN[role as Role]; return c === "all" || !!c?.includes(area); };
export const isStaff = (role?: string) => role === "admin" || role === "marketing" || role === "finance";
/** [address, label, area] in the order the owner asked for. */
export const MONEY_NAV: [string, string, Area][] = [
  ["/admin/money", "Overview", "overview"], ["/admin/money/revenue", "Revenue Analytics", "overview"], ["/admin/money/affiliate", "Affiliate Marketing", "links"], ["/admin/money/referrals", "Referral Management", "influencers"],
  ["/admin/money/influencers", "Influencer Management", "influencers"], ["/admin/money/adsense", "Google AdSense", "ads"], ["/admin/money/adsterra", "Adsterra", "ads"], ["/admin/money/monetag", "Monetag", "ads"],
  ["/admin/money/cpa", "CPA Offers", "offers"], ["/admin/money/sponsored", "Sponsored Listings", "sponsors"], ["/admin/money/advertisers", "Advertisers", "sponsors"], ["/admin/money/transactions", "Transactions", "ledger"],
  ["/admin/money/withdrawals", "Withdrawal Requests", "payouts"], ["/admin/money/placements", "Advertisement Placements", "ads"], ["/admin/money/integrations", "Integration Settings", "integrations"], ["/admin/money/fraud", "Fraud Monitoring", "fraud"], ["/admin/money/reports", "Reports", "ledger"],
];
