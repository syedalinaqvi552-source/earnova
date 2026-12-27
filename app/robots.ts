import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/settings";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/api/", "/go/", "/ad/", "/frame/", "/r/", "/s/", "/invoice/", "/login", "/register", "/reset", "/verify", "/unsubscribe"] }, sitemap: `${siteUrl()}/sitemap.xml` }; }
