import { PAYMENT_METHODS } from "./listing";
import { OFFER_TYPES } from "./offers";
import { ROLES, type Area } from "./roles";

export type Field = {
  k: string; label: string; type: "text" | "area" | "num" | "bool" | "select" | "tags" | "lines" | "date" | "url" | "path" | "cats" | "code" | "platform" | "network" | "geo";
  opts?: string[]; help?: string; req?: boolean; group?: string; def?: string; tall?: boolean; nullable?: boolean; readonly?: boolean;
};
export type Entity = {
  table: string; title: string; one: string; intro: string; list: [col: string, label: string][]; search: string[]; order: string; from?: string;
  /** Staff area that may open this section. Without it, only the owner can. */
  area?: Area; back?: [href: string, label: string];
  fields: Field[]; create: boolean; remove: boolean; view?: (r: any) => string; filter?: { col: string; opts: string[] };
};
const CONF = ["verified", "estimated", "unverified"];
const confHelp = "Use “verified” only when the platform's own site states it.";
export const PLACEMENTS: Record<string, string> = {
  "home-middle": "Homepage, between sections", "home-lower": "Homepage, above guides", "directory-top": "Search results, above the list", "directory-bottom": "Search results, below the list",
  "category-top": "Category pages, above listings", "platform-side": "Listing page, side column", "platform-lower": "Listing page, below the details", "sidebar": "Search and categories, under the filters", "footer": "Above the footer on every page", "campaigns-top": "Clipping campaigns, above the list", "blog-body": "Blog article, after the text", "newsletter": "Beside the newsletter form",
};

export const ENTITIES: Record<string, Entity> = {
  platforms: {
    table: "platforms", title: "Platforms", one: "platform", intro: "Every listing in the directory.", create: true, remove: true,
    list: [["name", "Name"], ["status", "Status"], ["last_verified_at", "Verified"], ["link_status", "Link"], ["featured", "Featured"], ["sponsored", "Sponsored"]],
    search: ["name", "domain", "summary"], order: "lower(name)", filter: { col: "status", opts: ["active", "paused", "inactive", "closed", "draft"] }, view: (r) => `/platform/${r.slug}`,
    fields: [
      { k: "name", label: "Name", type: "text", req: true, group: "Basics" },
      { k: "slug", label: "URL slug", type: "text", group: "Basics", help: "Leave empty to create it from the name. Changing it breaks existing links." },
      { k: "website_url", label: "Official website", type: "url", req: true, group: "Basics" },
      { k: "logo_url", label: "Logo", type: "path", group: "Basics", help: "Leave empty to use the site's own icon." },
      { k: "categories", label: "Categories", type: "cats", group: "Basics", help: "The first one ticked becomes the main category unless you change the main category below." },
      { k: "primary_category", label: "Main category slug", type: "text", group: "Basics" },
      { k: "summary", label: "Short summary", type: "area", req: true, group: "Basics" },
      { k: "description", label: "Full description", type: "area", tall: true, group: "Basics" },
      { k: "earning_method", label: "How it pays", type: "text", group: "Pay" },
      { k: "pay_text", label: "Pay rates", type: "text", group: "Pay" },
      { k: "pay_confidence", label: "Pay confidence", type: "select", opts: CONF, def: "unverified", group: "Pay", help: confHelp },
      { k: "pay_min_hourly", label: "Lowest hourly rate (USD)", type: "num", nullable: true, group: "Pay" },
      { k: "pay_max_hourly", label: "Highest hourly rate (USD)", type: "num", nullable: true, group: "Pay", help: "Used by the earning-potential filter." },
      { k: "payment_methods", label: "Payment methods", type: "tags", group: "Pay", help: `Separate with commas. Common values: ${PAYMENT_METHODS.join(", ")}.` },
      { k: "payment_confidence", label: "Payment method confidence", type: "select", opts: CONF, def: "unverified", group: "Pay" },
      { k: "min_withdrawal", label: "Minimum withdrawal", type: "text", group: "Pay" },
      { k: "min_withdrawal_confidence", label: "Minimum withdrawal confidence", type: "select", opts: CONF, def: "unverified", group: "Pay" },
      { k: "country_scope", label: "Availability", type: "select", opts: ["worldwide", "selected", "unverified"], def: "unverified", group: "Countries" },
      { k: "supported_countries", label: "Supported country codes", type: "tags", group: "Countries", help: "Two-letter codes such as PK, IN, US. Used when availability is “selected”." },
      { k: "restricted_countries", label: "Restricted country codes", type: "tags", group: "Countries", help: "These always win over the supported list." },
      { k: "country_note", label: "Country note", type: "area", group: "Countries" },
      { k: "country_confidence", label: "Country confidence", type: "select", opts: CONF, def: "unverified", group: "Countries" },
      { k: "skills", label: "Skills", type: "tags", group: "Requirements" },
      { k: "experience_level", label: "Experience", type: "select", opts: ["none", "some", "professional"], def: "none", group: "Requirements" },
      { k: "experience_note", label: "Experience details", type: "text", group: "Requirements" },
      { k: "registration_cost", label: "Registration cost", type: "text", group: "Requirements", help: "Leave empty if free." },
      { k: "budget_required", label: "Starting budget needed (USD)", type: "num", def: "0", group: "Requirements" },
      { k: "free_registration", label: "Free to register", type: "bool", def: "1", group: "Requirements" },
      { k: "beginner_friendly", label: "Beginner-friendly", type: "bool", group: "Requirements" },
      { k: "mobile", label: "Works on mobile", type: "bool", group: "Requirements" },
      { k: "desktop", label: "Works on desktop", type: "bool", def: "1", group: "Requirements" },
      { k: "application_process", label: "How to apply", type: "area", group: "Details" },
      { k: "pros", label: "Advantages", type: "lines", group: "Details", help: "One per line." },
      { k: "cons", label: "Disadvantages", type: "lines", group: "Details", help: "One per line." },
      { k: "sources", label: "Source links", type: "lines", group: "Details", help: "One web address per line." },
      { k: "status", label: "Status", type: "select", opts: ["active", "paused", "inactive", "closed", "draft"], def: "active", group: "Publishing" },
      { k: "status_note", label: "Status note", type: "area", group: "Publishing" },
      { k: "last_verified_at", label: "Last verified", type: "date", nullable: true, group: "Publishing" },
      { k: "featured", label: "Featured", type: "bool", group: "Publishing" },
      { k: "trending", label: "Editor's trending pick", type: "bool", group: "Publishing" }, { k: "trending_rank", label: "Pin in Trending platforms", type: "num", nullable: true, group: "Publishing", help: "1 shows first, 2 second. Leave empty for no pin. Pinned listings carry an “Our pick” label." },
      { k: "cta", label: "Button text", type: "select", opts: ["Apply now", "Visit website", "Get started"], def: "Apply now", group: "Monetization" },
      { k: "sponsored", label: "Sponsored listing (always labelled)", type: "bool", group: "Monetization" },
      { k: "sponsored_until", label: "Sponsored until", type: "date", nullable: true, group: "Monetization" },
      { k: "affiliate_url", label: "Affiliate link", type: "url", group: "Monetization", help: "A simple link without conversion tracking. Links added under Affiliate Marketing are used first." },
    ],
  },
  categories: {
    table: "categories", title: "Categories", one: "category", intro: "Each active category has its own landing page.", create: true, remove: true, order: "sort, name", search: ["name"],
    list: [["name", "Name"], ["slug", "Slug"], ["sort", "Order"], ["active", "Active"]], view: (r) => `/category/${r.slug}`,
    fields: [
      { k: "name", label: "Name", type: "text", req: true }, { k: "slug", label: "URL slug", type: "text" }, { k: "tagline", label: "Tagline", type: "text" }, { k: "description", label: "Description", type: "area" },
      { k: "how_it_works", label: "How it works", type: "area" }, { k: "typical_process", label: "Typical application process", type: "area" }, { k: "icon", label: "Icon name", type: "text", def: "Sparkles", help: "Reuse an icon name from another category." }, { k: "image", label: "Image", type: "path" },
      { k: "sort", label: "Order", type: "num", def: "100" }, { k: "top_platform_id", label: "Show this platform first", type: "platform", nullable: true, help: "It carries an “Our pick” label. Choose a listing filed in this category." }, { k: "next_picks", label: "Then show these, in order", type: "tags", help: "Use the last part of each listing's page address, separated by commas, such as atlas-capture, claru. They carry the same label." }, { k: "seo_title", label: "SEO title", type: "text" }, { k: "seo_description", label: "SEO description", type: "area" }, { k: "active", label: "Active", type: "bool", def: "1" },
    ],
  },
  countries: {
    table: "countries", title: "Countries", one: "country", intro: "Blocked payout methods here decide which platforms appear for each country.", create: true, remove: true, order: "name", search: ["name", "code"],
    list: [["name", "Name"], ["code", "Code"], ["region", "Region"], ["blocked_methods", "Blocked methods"], ["popular", "Popular"]], view: (r) => `/country/${r.slug}`,
    fields: [
      { k: "name", label: "Name", type: "text", req: true }, { k: "slug", label: "URL slug", type: "text" }, { k: "code", label: "Two-letter code", type: "text", req: true }, { k: "region", label: "Region", type: "text" }, { k: "currency", label: "Currency code", type: "text" },
      { k: "blocked_methods", label: "Payout methods that do not work here", type: "tags", help: "For example PayPal, Venmo." }, { k: "local_methods", label: "Payout advice", type: "area" }, { k: "notes", label: "Extra notes", type: "area" }, { k: "popular", label: "Show on the homepage", type: "bool" },
    ],
  },
  campaigns: {
    table: "campaigns", title: "Clipping campaigns", one: "campaign", intro: "Campaigns disappear from the site after their expiry date.", create: true, remove: true, order: "created_at desc", search: ["title"], filter: { col: "status", opts: ["active", "paused", "expired", "draft"] },
    list: [["title", "Title"], ["rate_text", "Rate"], ["status", "Status"], ["expires_at", "Expires"], ["sponsored", "Sponsored"]],
    fields: [
      { k: "title", label: "Title", type: "text", req: true }, { k: "platform_id", label: "Platform", type: "platform", nullable: true }, { k: "url", label: "Campaign link", type: "url", req: true }, { k: "description", label: "Description", type: "area" }, { k: "rate_text", label: "Pay rate", type: "text" }, { k: "budget_text", label: "Budget", type: "text" },
      { k: "networks", label: "Social networks", type: "tags" }, { k: "status", label: "Status", type: "select", opts: ["active", "paused", "expired", "draft"], def: "active" }, { k: "checked_at", label: "Last checked", type: "date", nullable: true }, { k: "expires_at", label: "Expires", type: "date", nullable: true }, { k: "source_note", label: "Note for visitors", type: "area" }, { k: "sponsored", label: "Sponsored (always labelled)", type: "bool" },
    ],
  },
  posts: {
    table: "posts", title: "Blog posts", one: "post", intro: "Articles use Markdown.", create: true, remove: true, order: "published_at desc nulls first, id desc", search: ["title", "body"], filter: { col: "status", opts: ["draft", "published"] },
    list: [["title", "Title"], ["topic", "Topic"], ["status", "Status"], ["published_at", "Published"]], view: (r) => `/blog/${r.slug}`,
    fields: [
      { k: "title", label: "Title", type: "text", req: true }, { k: "slug", label: "URL slug", type: "text" }, { k: "excerpt", label: "Summary", type: "area" },
      { k: "body", label: "Article (Markdown)", type: "area", tall: true, req: true, help: "Insert live listings with {{platforms category=remote-jobs limit=4}}. Options: category, q (search words in quotes), payment, country, beginner=1, nopaypal=1, limit." },
      { k: "cover", label: "Cover image", type: "path" }, { k: "topic", label: "Topic", type: "text" }, { k: "author", label: "Author", type: "text", def: "Earnova editorial" }, { k: "status", label: "Status", type: "select", opts: ["draft", "published"], def: "draft" }, { k: "published_at", label: "Publish date", type: "date", nullable: true }, { k: "seo_title", label: "SEO title", type: "text" }, { k: "seo_description", label: "SEO description", type: "area" },
    ],
  },
  ads: {
    table: "ads", title: "Advertisements", one: "advertisement", intro: "An advertisement appears only when it, its network and its placement are all on.", create: true, remove: true, order: "id desc", search: ["name", "advertiser"], filter: { col: "network", opts: ["direct", "adsense", "adsterra", "monetag"] }, area: "ads", back: ["/admin/money/placements", "Advertisement Placements"],
    list: [["name", "Name"], ["network", "Network"], ["placement", "Placement"], ["enabled", "Enabled"], ["impressions", "Views"], ["clicks", "Clicks"]],
    fields: [
      { k: "name", label: "Internal name", type: "text", req: true }, { k: "network", label: "Network", type: "select", opts: ["direct", "adsense", "adsterra", "monetag"], def: "direct" }, { k: "placement", label: "Placement", type: "select", opts: Object.keys(PLACEMENTS), def: "home-middle" }, { k: "enabled", label: "Enabled", type: "bool" },
      { k: "advertiser", label: "Advertiser name", type: "text", help: "Shown next to the advertisement label.", group: "Direct ads" }, { k: "headline", label: "Headline", type: "text", group: "Direct ads" }, { k: "body", label: "Text", type: "area", group: "Direct ads" }, { k: "image_url", label: "Image", type: "path", group: "Direct ads" }, { k: "target_url", label: "Destination", type: "url", group: "Direct ads" }, { k: "cta", label: "Button text", type: "text", def: "Learn more", group: "Direct ads" },
      { k: "adsense_slot", label: "AdSense ad slot ID", type: "text", group: "Google AdSense", help: "The number in data-ad-slot." },
      { k: "unit_id", label: "Adsterra unit key or Monetag zone ID", type: "text", group: "Adsterra and Monetag", help: "Only the ID. Pasted scripts are not accepted." }, { k: "unit_format", label: "Format", type: "select", opts: ["banner", "native", "inpage"], def: "banner", group: "Adsterra and Monetag", help: "Adsterra: banner or native. Monetag: inpage." },
      { k: "script_host", label: "Script host", type: "text", group: "Adsterra and Monetag", help: "The domain in the network's code, without https:// or a path. It must also be on the server's approved list." },
      { k: "width", label: "Width in pixels", type: "num", def: "300", group: "Size" }, { k: "height", label: "Height in pixels", type: "num", def: "250", group: "Size" },
      { k: "device", label: "Devices", type: "select", opts: ["all", "desktop", "mobile"], def: "all", group: "Targeting" }, { k: "countries", label: "Only these countries", type: "geo", group: "Targeting", help: "Two-letter codes separated by commas. Leave empty for all." }, { k: "daily_cap", label: "Most views for one visitor each day", type: "num", def: "0", group: "Targeting", help: "0 means no limit." },
      { k: "starts_at", label: "Starts", type: "date", nullable: true, group: "Schedule" }, { k: "ends_at", label: "Ends", type: "date", nullable: true, group: "Schedule" },
    ],
  },
  "affiliate-networks": {
    table: "affiliate_networks", title: "Partner networks", one: "network", intro: "Each affiliate or CPA company you work with. Conversion callbacks are set up per network.", create: true, remove: true, order: "name", search: ["name"], area: "links", back: ["/admin/money/affiliate", "Affiliate Marketing"],
    list: [["name", "Name"], ["kind", "Type"], ["tracking_domains", "Allowed domains"], ["callback_enabled", "Callback on"]],
    fields: [
      { k: "name", label: "Name", type: "text", req: true }, { k: "website", label: "Website", type: "url" }, { k: "kind", label: "Type", type: "select", opts: ["affiliate", "cpa", "both"], def: "affiliate" },
      { k: "tracking_domains", label: "Allowed link domains", type: "tags", req: true, group: "Links", help: "Links for this network must use one of these domains, for example go.partner.com." }, { k: "click_param", label: "Click ID parameter", type: "text", def: "subid", group: "Links", help: "The address parameter the network uses for your own ID. You can also write {click_id} inside a link." },
      { k: "callback_enabled", label: "Accept conversion callbacks", type: "bool", group: "Callbacks" }, { k: "require_signature", label: "Require a signature on every callback", type: "bool", group: "Callbacks", help: "Use this when the network can sign requests. The method is in docs/INTEGRATIONS.md." }, { k: "allowed_ips", label: "Only accept these IP addresses", type: "tags", group: "Callbacks", help: "Recommended when the network publishes its addresses. Leave empty to accept any address with the right key." },
      { k: "notes", label: "Private notes", type: "area" },
    ],
  },
  "affiliate-links": {
    table: "affiliate_links", from: "(select l.*, p.name platform, coalesce(n.name, 'None') network from affiliate_links l join platforms p on p.id = l.platform_id left join affiliate_networks n on n.id = l.network_id)", title: "Affiliate and referral links", one: "link", intro: "An active link replaces the normal website link on its listing. Without one, visitors go to the official website.", create: true, remove: true, order: "id desc", search: ["name", "platform"], filter: { col: "status", opts: ["pending", "active", "paused"] }, area: "links", back: ["/admin/money/affiliate", "Affiliate Marketing"],
    list: [["name", "Name"], ["platform", "Listing"], ["kind", "Type"], ["network", "Network"], ["status", "Status"], ["ends_at", "Ends"]],
    fields: [
      { k: "name", label: "Internal name", type: "text", req: true }, { k: "platform_id", label: "Listing", type: "platform", req: true }, { k: "kind", label: "Type", type: "select", opts: ["affiliate", "referral"], def: "affiliate", help: "Referral is for a platform's own invite link." }, { k: "network_id", label: "Network", type: "network", nullable: true, help: "Needed for conversion tracking." },
      { k: "url", label: "Your link", type: "url", req: true }, { k: "status", label: "Status", type: "select", opts: ["pending", "active", "paused"], def: "pending", help: "Only active links are used." },
      { k: "commission_type", label: "Commission type", type: "select", opts: ["fixed", "percent"], def: "fixed", group: "Commission" }, { k: "commission_value", label: "Commission amount or percent", type: "num", def: "0", group: "Commission", help: "Used when the partner reports a conversion without an amount. Percent rates always need an amount from the partner." }, { k: "commission_currency", label: "Currency", type: "text", def: "USD", group: "Commission" }, { k: "conditions", label: "Conditions", type: "area", group: "Commission" },
      { k: "downstream", label: "Does the partner allow influencers to share this link and earn?", type: "select", opts: ["unknown", "allowed", "not_allowed"], def: "unknown", group: "Partner terms", help: "Influencers earn only when this is “allowed”. When it is “not_allowed”, visitors sent by an influencer get the normal website link." },
      { k: "countries", label: "Only these countries", type: "geo", group: "Targeting" }, { k: "priority", label: "Priority", type: "num", def: "100", group: "Targeting", help: "The lowest number is used first." }, { k: "starts_at", label: "Starts", type: "date", nullable: true, group: "Targeting" }, { k: "ends_at", label: "Ends", type: "date", nullable: true, group: "Targeting" },
    ],
  },
  "cpa-offers": {
    table: "cpa_offers", from: "(select o.*, n.name network from cpa_offers o join affiliate_networks n on n.id = o.network_id)", title: "CPA offers", one: "offer", intro: "Active offers appear on the Partner offers page. The commission is only shown here.", create: true, remove: true, order: "id desc", search: ["name"], filter: { col: "status", opts: ["active", "inactive"] }, area: "offers", back: ["/admin/money/cpa", "CPA Offers"], view: () => "/offers",
    list: [["name", "Name"], ["offer_type", "Type"], ["network", "Network"], ["commission", "Commission"], ["status", "Status"], ["expires_at", "Expires"]],
    fields: [
      { k: "name", label: "Offer name", type: "text", req: true }, { k: "offer_type", label: "Type", type: "select", opts: OFFER_TYPES, def: OFFER_TYPES[0] }, { k: "logo_url", label: "Company logo", type: "path" }, { k: "platform_id", label: "Linked listing", type: "platform", nullable: true }, { k: "description", label: "Description", type: "area", req: true }, { k: "required_action", label: "Required action", type: "area", req: true, help: "Exactly what a person must do for the conversion to count." }, { k: "terms", label: "Terms and conditions", type: "area" },
      { k: "network_id", label: "Network", type: "network", req: true, group: "Tracking" }, { k: "tracking_url", label: "Tracking link", type: "url", req: true, group: "Tracking" }, { k: "commission", label: "Commission (private)", type: "num", def: "0", group: "Tracking" }, { k: "commission_currency", label: "Currency", type: "text", def: "USD", group: "Tracking" },
      { k: "downstream", label: "Does the partner allow influencer traffic with a share?", type: "select", opts: ["unknown", "allowed", "not_allowed"], def: "unknown", group: "Tracking" },
      { k: "countries", label: "Target countries", type: "geo", group: "Targeting", help: "Two-letter codes separated by commas. Leave empty for all." }, { k: "devices", label: "Eligible devices", type: "tags", group: "Targeting", help: "desktop, android, ios. Leave empty for all." }, { k: "expires_at", label: "Expires", type: "date", nullable: true, group: "Targeting" }, { k: "status", label: "Status", type: "select", opts: ["inactive", "active"], def: "inactive", group: "Targeting" },
    ],
  },
  "ad-packages": {
    table: "ad_packages", title: "Sponsorship packages", one: "package", intro: "Changes apply to new campaigns. Campaigns that were already submitted keep their price.", create: true, remove: true, order: "sort", search: ["name"], area: "sponsors", back: ["/admin/money/sponsored", "Sponsored Listings"], view: () => "/advertise",
    list: [["name", "Name"], ["price", "Price (USD)"], ["days", "Days"], ["active", "Active"]],
    fields: [{ k: "name", label: "Name", type: "text", req: true }, { k: "price", label: "Price (USD)", type: "num", req: true }, { k: "days", label: "Length in days", type: "num", def: "30" }, { k: "sort", label: "Order", type: "num", def: "100" }, { k: "features", label: "What is included", type: "lines", help: "One per line. Shown on the public page." }, { k: "category_slot", label: "Sponsored place on a category page", type: "bool", def: "1", group: "Places" }, { k: "home_slot", label: "Sponsored place on the homepage", type: "bool", group: "Places" }, { k: "banner_slot", label: "Homepage banner", type: "bool", group: "Places" }, { k: "report", label: "Full performance report", type: "bool", group: "Places" }, { k: "priority", label: "Priority among sponsors", type: "num", def: "10", group: "Places", help: "Higher numbers come first, only inside the sponsored block." }, { k: "active", label: "Offer this package", type: "bool", def: "1" }],
  },
  advertisers: {
    table: "advertisers", title: "Advertisers", one: "advertiser", intro: "Companies that registered to sponsor. Approve a company before you approve its campaigns.", create: false, remove: false, order: "(status = 'pending') desc, id desc", search: ["company", "email"], filter: { col: "status", opts: ["pending", "approved", "suspended", "rejected"] }, area: "sponsors", back: ["/admin/money/advertisers", "Advertisers"],
    list: [["company", "Company"], ["email", "Email"], ["country", "Country"], ["status", "Status"], ["created_at", "Registered"]],
    fields: [{ k: "company", label: "Company", type: "text", req: true }, { k: "website", label: "Website", type: "url", readonly: true }, { k: "contact_name", label: "Contact", type: "text", readonly: true }, { k: "email", label: "Email", type: "text", readonly: true }, { k: "country", label: "Country", type: "text", readonly: true }, { k: "address", label: "Address", type: "area" }, { k: "tax_id", label: "Tax number", type: "text" }, { k: "status", label: "Status", type: "select", opts: ["pending", "approved", "suspended", "rejected"] }, { k: "admin_note", label: "Private note", type: "area" }],
  },
  users: {
    table: "users", title: "Users", one: "user", intro: "Suspending a user signs them out everywhere.", create: false, remove: true, order: "created_at desc", search: ["email", "name"], filter: { col: "role", opts: [...ROLES] },
    list: [["email", "Email"], ["name", "Name"], ["role", "Role"], ["status", "Status"], ["created_at", "Joined"]],
    fields: [{ k: "email", label: "Email", type: "text", readonly: true }, { k: "name", label: "Name", type: "text" }, { k: "role", label: "Role", type: "select", opts: [...ROLES], help: "Admin opens everything. Marketing manages links, offers, ads and sponsors. Finance manages revenue, payments and withdrawals." }, { k: "status", label: "Status", type: "select", opts: ["active", "suspended"] }, { k: "email_verified", label: "Email confirmed", type: "bool" }],
  },
  influencers: {
    table: "influencers", from: "(select i.*, u.email, u.name from influencers i join users u on u.id = i.user_id)", title: "Influencers", one: "influencer", area: "payouts", back: ["/admin/money/influencers", "Influencer Management"], intro: "Approve applicants and set individual commission rates.", create: false, remove: true, order: "created_at desc", search: ["email", "name", "code"], filter: { col: "status", opts: ["pending", "active", "suspended", "rejected"] },
    list: [["name", "Name"], ["email", "Email"], ["code", "Code"], ["status", "Status"], ["commission_percent", "Commission %"]],
    fields: [{ k: "channel_url", label: "Channel", type: "text", readonly: true }, { k: "audience_note", label: "About the audience", type: "area", readonly: true }, { k: "code", label: "Referral code", type: "text", req: true }, { k: "status", label: "Status", type: "select", opts: ["pending", "active", "suspended", "rejected"] }, { k: "commission_percent", label: "Commission (% of confirmed partner revenue)", type: "num", nullable: true, help: "Leave empty to use the default rate." }, { k: "payout_method", label: "Payout method", type: "text", readonly: true }, { k: "payout_details", label: "Payout details", type: "text", readonly: true }],
  },
  subscribers: { table: "subscribers", title: "Newsletter", one: "subscriber", intro: "Export the list to use it in your email service.", create: false, remove: true, order: "created_at desc", search: ["email"], filter: { col: "status", opts: ["active", "unsubscribed"] }, list: [["email", "Email"], ["status", "Status"], ["created_at", "Joined"]], fields: [{ k: "email", label: "Email", type: "text", readonly: true }, { k: "status", label: "Status", type: "select", opts: ["active", "unsubscribed"] }] },
  messages: { table: "messages", title: "Messages", one: "message", intro: "Sent through the contact page.", create: false, remove: true, order: "status desc, created_at desc", search: ["name", "email", "body"], filter: { col: "status", opts: ["open", "closed"] }, list: [["name", "From"], ["topic", "Topic"], ["body", "Message"], ["status", "Status"], ["created_at", "Received"]], fields: [{ k: "name", label: "From", type: "text", readonly: true }, { k: "email", label: "Email", type: "text", readonly: true }, { k: "body", label: "Message", type: "area", tall: true, readonly: true }, { k: "status", label: "Status", type: "select", opts: ["open", "closed"] }] },
};
