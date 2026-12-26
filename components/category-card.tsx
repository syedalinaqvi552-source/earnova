import Link from "next/link";
import type { Category } from "@/lib/platforms";
import { Model } from "./model";
/** Category tile with its own 3D object. Wide tiles show the tagline; the rest unfold it on hover or focus. */
export const CategoryCard = ({ c, wide }: { c: Category; wide?: boolean }) => (
  <Link href={`/category/${c.slug}`} data-tilt="7" data-model-area className={`card tile group relative flex h-52 flex-col justify-end overflow-hidden p-4 sm:h-64 sm:p-5 ${wide ? "md:col-span-2" : ""}`}>
    <span className={`pointer-events-none absolute transition duration-500 ease-out group-hover:scale-105 ${wide ? "top-0 left-1/2 w-36 -translate-x-1/2 sm:w-52 lg:-top-3 lg:right-0 lg:left-auto lg:w-72 lg:translate-x-0" : "top-0 left-1/2 w-36 -translate-x-1/2 group-hover:-translate-y-3 group-focus-visible:-translate-y-3 sm:w-44"}`}><Model icon={c.icon} /></span>
    <span className="relative"><b className={`block font-display leading-tight font-bold ${wide ? "text-lg sm:text-xl lg:max-w-56 lg:text-2xl" : "text-[15px] sm:text-lg"}`}>{c.name}</b>
      <span className={`fold fold-hover hidden sm:grid ${wide ? "lg:grid-rows-[1fr]" : ""}`}><span className="overflow-hidden"><span className="block max-w-64 pt-1.5 text-sm leading-snug text-muted">{c.tagline}</span></span></span>
      <span className="mt-1.5 block text-sm text-muted">{c.n} platforms</span></span>
  </Link>
);
