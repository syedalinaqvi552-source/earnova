import Link from "next/link";
import { liveCampaigns } from "@/lib/content";
import { listPlatforms } from "@/lib/platforms";
import { savedSet } from "@/lib/saved";
import { CampaignRow } from "@/components/campaign-row";
import { AdSlot } from "@/components/ad-slot";
import { Empty, Grid, Head } from "@/components/ui";
export const metadata = { title: "Video clipping campaigns", description: "Current pay-per-view clipping campaigns with rates and the date each one was checked.", alternates: { canonical: "/campaigns" } };
export default async function Page() {
  const [list, plats, saved] = await Promise.all([liveCampaigns(), listPlatforms({ category: "video-clipping", limit: 6 }), savedSet()]);
  return <div className="wrap py-12"><Head as="h1" title="Clipping campaigns" text="Pay-per-view campaigns for TikTok, YouTube Shorts and Instagram Reels. Budgets can run out at any time, so confirm the campaign is open before you edit." /><AdSlot placement="campaigns-top" className="mb-6" />{list.length ? <div className="card divide-y divide-line">{list.map((c) => <CampaignRow key={c.id} c={c} full />)}</div> : <Empty title="No current campaigns" text="Old campaigns are removed automatically. Check the platforms below for live ones." />}<p className="mt-4 text-muted">Running a campaign? <Link href="/advertise" className="link">List it here</Link></p><section className="mt-16"><Head title="Clipping platforms" href="/blog/video-clipping-opportunities" cta="How clipping pays" /><Grid items={plats} saved={saved} /></section></div>;
}
