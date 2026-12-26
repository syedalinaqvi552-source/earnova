// Netlify calls this once a day. The site itself limits upkeep to one run in 20 hours.
export default async () => { const r = await fetch(new URL("/api/upkeep", process.env.URL)); console.log("Upkeep:", r.status); };
export const config = { schedule: "17 4 * * *" };
