import { getUser } from "./security";
import { savedIds } from "./recommend";
/** Ids the signed-in visitor saved, for card bookmarks. */
export async function savedSet() {
  const u = await getUser();
  return new Set(u ? (await savedIds(u.id)).filter((r) => r.kind === "saved").map((r) => r.platform_id) : []);
}
