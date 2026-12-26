import { NextResponse, type NextRequest } from "next/server";
/** Influencer links such as /?ref=ANEESA123 work on every public page. The code is recorded, then the clean address opens. */
export function proxy(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref");
  if (req.method !== "GET" || !ref || !/^[A-Za-z0-9]{3,20}$/.test(ref)) return NextResponse.next();
  const rest = new URLSearchParams(req.nextUrl.searchParams); rest.delete("ref");
  const to = req.nextUrl.pathname + (rest.size ? `?${rest}` : ""), url = req.nextUrl.clone();
  url.pathname = `/r/${ref}`; url.search = `?to=${encodeURIComponent(to)}`;
  return NextResponse.redirect(url, 302);
}
export const config = { matcher: ["/((?!api|_next|admin|dashboard|go|r/|s/|u/|ad/|logo|img|3d|icon|.*\\.).*)"] };
