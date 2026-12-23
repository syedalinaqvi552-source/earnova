"use client";
import { useOptimistic, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, Heart } from "lucide-react";
import { toggleSave } from "@/app/actions/user";

export function SaveButton({ id, initial, name, kind = "saved", label }: { id: number; initial: boolean; name: string; kind?: "saved" | "favourite"; label?: boolean }) {
  const [on, setOn] = useState(initial);
  const [shown, show] = useOptimistic(on);
  const [, start] = useTransition();
  const router = useRouter(), path = usePathname();
  const I = kind === "saved" ? Bookmark : Heart;
  const word = kind === "saved" ? (shown ? "Saved" : "Save") : shown ? "Favourite" : "Add to favourites";
  return (
    <button type="button" aria-pressed={shown} aria-label={label ? undefined : `${shown ? "Remove" : "Save"} ${name}`}
      onClick={() => start(async () => {
        show(!shown);
        const r = await toggleSave(id, kind);
        if (r.login) router.push(`/login?next=${encodeURIComponent(path)}`);
        else if (r.on !== undefined) setOn(r.on);
      })}
      className={label ? "btn btn-line" : "rounded-full p-2 text-muted transition hover:bg-soft hover:text-ink"}>
      <I className={`size-5 ${shown ? "fill-emerald text-go" : ""}`} aria-hidden />{label && word}
    </button>
  );
}
