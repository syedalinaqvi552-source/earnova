import { one, q } from "./db";
import { newClickId } from "./tracking";

export const MAX_UPLOAD = 1.5 * 1024 * 1024;
/** Reads the type and size from the file itself. The name and the type sent by the browser are ignored. SVG is refused because it can carry scripts. */
export function readImage(b: Buffer): { mime: string; width: number; height: number } | null {
  if (b.length < 30) return null;
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { mime: "image/png", width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") {
    const k = b.toString("latin1", 12, 16);
    if (k === "VP8X") return { mime: "image/webp", width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (k === "VP8 ") return { mime: "image/webp", width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (k === "VP8L") { const n = b.readUInt32LE(21); return { mime: "image/webp", width: 1 + (n & 0x3fff), height: 1 + ((n >> 14) & 0x3fff) }; }
    return null;
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length; ) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { mime: "image/jpeg", width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      const n = b.readUInt16BE(i + 2); if (n < 2) return null; i += 2 + n;
    }
  }
  return null;
}
/** Saves an image in the database, because serverless hosts have no lasting disk. */
export async function saveUpload(f: FormDataEntryValue | null, userId: number, label: string): Promise<{ id?: string; error?: string }> {
  if (!f || typeof f === "string" || !f.size) return {};
  if (f.size > MAX_UPLOAD) return { error: `${label} must be smaller than 1.5 MB.` };
  const b = Buffer.from(await f.arrayBuffer()), m = readImage(b);
  if (!m) return { error: `${label} must be a PNG, JPEG or WebP image.` };
  if (m.width < 32 || m.height < 32 || m.width > 5000 || m.height > 5000) return { error: `${label} must be between 32 and 5000 pixels on each side.` };
  const n = await one<{ n: number }>("select count(*)::int n from uploads where user_id = $1", [userId]);
  if (n!.n >= 60) return { error: "You have reached the upload limit. Contact us for help." };
  const id = newClickId();
  await q("insert into uploads (id, user_id, mime, bytes, width, height) values ($1,$2,$3,$4,$5,$6)", [id, userId, m.mime, b, m.width, m.height]);
  return { id };
}
