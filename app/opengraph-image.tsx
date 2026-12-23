import { ImageResponse } from "next/og";
export const alt = "Earnova.ai: find online work that pays where you live";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", background: "#0B1120", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80 }}><div style={{ display: "flex", alignItems: "center", fontSize: 44, fontWeight: 700 }}><svg width="64" height="64" viewBox="0 0 40 40" style={{ marginRight: 18 }}><path d="M20 2c1.6 10.6 7.4 16.4 18 18-10.6 1.6-16.4 7.4-18 18-1.6-10.6-7.4-16.4-18-18 10.6-1.6 16.4-7.4 18-18Z" fill="#10B981" /><path d="M20 2c1.6 10.6 7.4 16.4 18 18H20Z" fill="#8B5CF6" /></svg>Earnova.ai</div><div style={{ display: "flex", fontSize: 82, fontWeight: 700, lineHeight: 1.08, maxWidth: 980 }}>Find online work that pays where you live</div><div style={{ display: "flex", fontSize: 32, color: "#A3B0C5" }}>Search by country, skill and payout method. Free.</div></div>, size);
}
