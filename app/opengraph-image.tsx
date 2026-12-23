import { ImageResponse } from "next/og";
export const alt = "Earnova.ai: your next income opportunity starts here";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", background: "linear-gradient(120deg, #090514 35%, #2a0f5e 75%, #6d1f9e)", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80 }}><div style={{ display: "flex", alignItems: "center", fontSize: 44, fontWeight: 700 }}><svg width="64" height="64" viewBox="0 0 40 40" style={{ marginRight: 18 }}><path d="M20 2c1.6 10.6 7.4 16.4 18 18-10.6 1.6-16.4 7.4-18 18-1.6-10.6-7.4-16.4-18-18 10.6-1.6 16.4-7.4 18-18Z" fill="#A855F7" /><path d="M20 2c1.6 10.6 7.4 16.4 18 18H20Z" fill="#22D3EE" /></svg>Earnova.ai</div><div style={{ display: "flex", fontSize: 82, fontWeight: 700, lineHeight: 1.08, maxWidth: 980 }}>Your Next Income Opportunity Starts Here.</div><div style={{ display: "flex", fontSize: 32, color: "#C9BDE4" }}>Search by country, skill and payout method. Free.</div></div>, size);
}
