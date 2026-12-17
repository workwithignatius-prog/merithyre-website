import { Plus } from "lucide-react";
import { Text, edItem, edList, items } from "@/components/cms/editable";

/** Accessible accordion built on <details>, no client JS needed. `path`: cms.json list of { q, a }. */
export function Faq({ path }: { path: string }) {
  return (
    <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]" {...edList(path)}>
      {items<{ q: string; a: string }>(path).map(([, i, p]) => (
        <details key={i} {...edItem(i)} className="group" open={i === 0}>
          <summary className="-mx-3 flex cursor-pointer list-none items-center justify-between gap-6 rounded-xl px-3 py-5 text-left text-[17px] font-medium text-fg transition-colors hover:bg-white/[0.03] hover:text-mh-200 [&::-webkit-details-marker]:hidden">
            <Text path={`${p}.q`} />
            <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white/10 text-muted transition-[transform,background-color,color] duration-300 group-open:rotate-45 group-open:border-mh-400/40 group-open:bg-mh-400/10 group-open:text-mh-300">
              <Plus aria-hidden className="size-4" />
            </span>
          </summary>
          <Text as="p" path={`${p}.a`} className="pb-6 pr-12 text-[15.5px] leading-relaxed text-muted" />
        </details>
      ))}
    </div>
  );
}
