import Link from "next/link";
import { Empty } from "@/components/ui";
export default function NotFound() { return <div className="wrap max-w-3xl py-20"><Empty title="This page does not exist" text="The address may have changed, or the listing was removed."><Link href="/opportunities" className="btn btn-go">Explore platforms</Link><Link href="/" className="btn btn-line">Go to homepage</Link></Empty></div>; }
