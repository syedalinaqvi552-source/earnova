// Small per-process cache for data read on nearly every request.
const store = new Map<string, { at: number; v: Promise<any> }>();
export function cached<T>(key: string, seconds: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < seconds * 1000) return hit.v;
  const v = load();
  store.set(key, { at: Date.now(), v });
  v.catch(() => store.delete(key));
  return v;
}
export const bust = () => store.clear();
