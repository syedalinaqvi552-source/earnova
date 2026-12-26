import { q } from "./db";
import { OFFER_LIVE } from "./tracking";
export const OFFER_TYPES = ["Free registration", "App installation", "Qualified lead", "Account creation", "Approved survey", "Free trial", "Verified task completion"];
export type Offer = { id: number; name: string; logo_url: string; description: string; offer_type: string; required_action: string; terms: string; countries: string[]; devices: string[]; expires_at: string | null };
/** Public fields only. The commission is never part of this query. */
export const liveOffers = (f: { country: string; device: string; type: string }) => q<Offer>(
  `select o.id, o.name, o.logo_url, o.description, o.offer_type, o.required_action, o.terms, o.countries, o.devices, o.expires_at from cpa_offers o where ${OFFER_LIVE}
     and ($1 = '' or o.countries = '{}' or $1 = any(o.countries)) and ($2 = '' or o.devices = '{}' or $2 = any(o.devices)) and ($3 = '' or o.offer_type = $3) order by o.created_at desc limit 200`, [f.country, f.device, f.type]);
