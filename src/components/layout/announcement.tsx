import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { edItem, edLink, edList, edText, items as cmsItems, type ContentLink } from "@/components/cms/editable";

// Edited in WordPress (Website screen, Announcement bar). Each entry keeps its cms.json index for the editor.
const LIST = "settings.announcement";
const items = cmsItems<ContentLink>(LIST).filter(([it]) => it.text.trim());

function Row({ hidden }: { hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center" {...edList(LIST)}>
      {items.map(([it, i, p]) => (
        <li key={i} className="flex items-center" {...edItem(i)}>
          {it.href ? (
            <Link
              href={it.href}
              tabIndex={hidden ? -1 : undefined}
              className="inline-flex items-center gap-1 font-medium text-fg underline decoration-white/25 underline-offset-4 hover:decoration-mh-300"
              {...edLink(p)}
            >
              <span data-mh-link-text="">{it.text}</span>
              <ArrowRight aria-hidden className="size-3.5 text-mh-300" />
            </Link>
          ) : (
            <span {...edText(`${p}.text`)}>{it.text}</span>
          )}
          <span aria-hidden className="mx-7 inline-block size-1 rotate-45 bg-mh-400" />
        </li>
      ))}
    </ul>
  );
}

/** Scrolling announcement bar. Pauses on hover; static for reduced motion. */
export function Announcement() {
  if (!items.length) return null;
  return (
    <div className="relative z-10 overflow-hidden border-b border-white/[0.06] bg-[#050505] text-[13px] text-white/70">
      <div className="animate-marquee flex w-max py-2.5 hover:[animation-play-state:paused] motion-reduce:animate-none">
        <Row />
        <Row hidden />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#050505] to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#050505] to-transparent" />
    </div>
  );
}
