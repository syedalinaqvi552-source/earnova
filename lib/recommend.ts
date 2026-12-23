import { q } from "./db";
import { getCountries, listPlatforms, type Platform, type Country } from "./platforms";

export type Answers = {
  country: string; skills: string[]; experience: "none" | "some" | "professional"; hours: number; goal: number;
  devices: ("phone" | "computer")[]; payments: string[]; budget: number;
};
export type Match = { platform: Platform; score: number; reasons: string[]; cautions: string[] };

/** Skills offered in the finder, and the categories and listing skills each one points to. */
export const SKILLS: Record<string, { cats: string[]; words: string[] }> = {
  "Writing and editing": { cats: ["ai-training-jobs", "freelancing", "content-creation"], words: ["writing", "editing", "grammar", "copywriting"] },
  "Languages": { cats: ["translation", "ai-training-jobs", "online-tutoring"], words: ["languages", "translation", "arabic", "indian languages", "english"] },
  "Design": { cats: ["print-on-demand", "digital-products", "freelancing"], words: ["design", "graphic design", "illustration"] },
  "Programming": { cats: ["freelancing", "ai-training-jobs", "game-development", "remote-jobs"], words: ["coding", "software engineering", "development", "game development", "app development"] },
  "Video editing": { cats: ["video-clipping", "content-creation", "ugc"], words: ["video editing", "video", "short-form video"] },
  "On camera or photography": { cats: ["ugc", "influencer-campaigns", "passive-income"], words: ["on-camera", "photography", "smartphone photography"] },
  "Voice and speaking": { cats: ["voice-recording", "website-app-testing", "research-studies"], words: ["voice-over", "speaking", "speaking aloud", "conversation", "narration"] },
  "Listening and typing": { cats: ["transcription", "audio-call-reviewing"], words: ["listening", "typing"] },
  "Teaching": { cats: ["online-tutoring", "digital-products"], words: ["teaching", "academic subjects", "teaching children"] },
  "Admin and organisation": { cats: ["virtual-assistant", "remote-jobs"], words: ["admin", "customer support", "executive support", "phone calls"] },
  "Marketing and social media": { cats: ["affiliate-marketing", "influencer-campaigns", "freelancing"], words: ["marketing", "audience", "content", "seo"] },
  "Expert knowledge": { cats: ["ai-training-jobs", "research-studies"], words: ["subject expertise", "professional expertise", "industry expertise", "academic expertise"] },
  "No particular skill yet": { cats: ["microtasks", "paid-surveys", "website-app-testing", "data-annotation"], words: ["attention to detail", "web research"] },
};
// Categories that rarely pay in the first weeks.
const SLOW = new Set(["passive-income", "digital-products", "print-on-demand", "content-creation", "affiliate-marketing", "game-development"]);
const LEVEL = { none: 0, some: 1, professional: 2 };

/** Scores one listing. Returns null when a hard requirement rules it out. Pure, so it is easy to test. */
export function scorePlatform(p: Platform, a: Answers, country?: Country): Match | null {
  const reasons: string[] = [], cautions: string[] = [];
  let score = 0;
  if (country) {
    if (p.restricted_countries.includes(country.code)) return null;
    if (p.country_scope === "selected") {
      if (!p.supported_countries.includes(country.code)) return null;
      score += 14; reasons.push(`Lists ${country.name}`);
    } else if (p.country_scope === "worldwide") { score += 11; reasons.push(p.country_confidence === "unverified" ? "Thought to be open worldwide" : "Open worldwide"); }
    else cautions.push(`Confirm that ${country.name} is accepted`);
  }
  const blocked = country?.blocked_methods ?? [];
  const usable = p.payment_methods.filter((m) => !blocked.includes(m));
  if (p.payment_methods.length && !usable.length) return null;
  if (a.payments.length) {
    const hit = usable.filter((m) => a.payments.includes(m));
    if (hit.length) { score += 18; reasons.push(`Pays by ${hit.slice(0, 2).join(" or ")}`); }
    else if (p.payment_methods.length) return null;
    else cautions.push("Payout methods are not confirmed");
  }
  if (!a.devices.some((d) => (d === "phone" ? p.mobile : p.desktop))) return null;
  if (LEVEL[p.experience_level] > LEVEL[a.experience]) {
    if (LEVEL[p.experience_level] - LEVEL[a.experience] > 1) return null;
    score -= 14; cautions.push("Usually wants more experience");
  } else if (a.experience === "none" && p.beginner_friendly) { score += 10; reasons.push("Suitable for beginners"); }
  else if (a.experience === "professional" && p.experience_level === "professional") { score += 9; reasons.push("Aimed at experienced people"); }
  if (p.budget_required > a.budget) return null;

  const skills = p.skills.map((s) => s.toLowerCase());
  let skillPts = 0; const matched: string[] = [];
  for (const s of a.skills) {
    const def = SKILLS[s]; if (!def) continue;
    const word = def.words.some((w) => skills.includes(w));
    const cat = def.cats.indexOf(p.cat_slugs[0]);
    if (word || cat >= 0) { matched.push(s); skillPts = Math.max(skillPts, (word ? 18 : 0) + (cat === 0 ? 14 : cat > 0 ? 9 : 0)); }
  }
  if (a.skills.length && !matched.length) score -= 18;
  score += skillPts;
  if (matched.length) reasons.push(`Uses ${matched[0].toLowerCase()}`);

  const needed = a.goal / Math.max(1, a.hours * 22);
  if (p.pay_max_hourly) {
    if (p.pay_max_hourly >= needed) { score += 9; reasons.push("Recorded rate could reach your goal if work is available"); }
    else { score -= 5; cautions.push("Recorded rate is below what your goal needs"); }
  }
  if (a.hours <= 1 && p.cat_slugs[0] === "remote-jobs") score -= 12;
  if (SLOW.has(p.cat_slugs[0])) { score -= 4; cautions.push("Usually takes months to build income"); }
  if (p.last_verified_at) score += 6;
  if (p.featured) score += 3;
  return { platform: p, score, reasons: reasons.slice(0, 4), cautions: cautions.slice(0, 2) };
}

/** Keeps the best matches while limiting each category, so results are not eight near-copies. */
export function rank(all: (Match | null)[], limit = 9, perCategory = 3) {
  const seen: Record<string, number> = {};
  return all.filter((m): m is Match => !!m && m.score > 0).sort((x, y) => y.score - x.score || x.platform.id - y.platform.id)
    .filter((m) => { const c = m.platform.cat_slugs[0]; seen[c] = (seen[c] ?? 0) + 1; return seen[c] <= perCategory; }).slice(0, limit);
}

/** Recommendation providers. The rule engine is the default and needs no API key. */
export interface Recommender { recommend(a: Answers): Promise<Match[]> }
export const ruleBased: Recommender = {
  async recommend(a) {
    const [all, countries] = await Promise.all([listPlatforms({ limit: 5000 }), getCountries()]);
    const country = countries.find((c) => c.code === a.country);
    return rank(all.map((p) => scorePlatform(p, a, country)));
  },
};
/** To add an AI provider later, implement Recommender (re-rank the rule-based matches) and return it here. See docs/AI-FINDER.md. */
export const getRecommender = (): Recommender => ruleBased;
export const savedIds = async (userId: number) => q<{ platform_id: number; kind: string }>("select platform_id, kind from saved_platforms where user_id = $1", [userId]);
