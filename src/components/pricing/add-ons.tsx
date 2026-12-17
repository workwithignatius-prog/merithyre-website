import { Bot, MessageSquareText, Phone, Video, type LucideIcon } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import { Text, edItem, edList, edText, items, text } from "@/components/cms/editable";

const icons: LucideIcon[] = [Phone, MessageSquareText, Bot, Video];

const LIST = "pricing.addOns";
const HEADING = "pages.pricing.addOns";

/** Monthly add-ons, bought in the app on top of any plan. Heading at pages.pricing.addOns, add-ons at pricing.addOns. */
export function AddOns() {
  return (
    <section aria-label={text(`${HEADING}.title`).replace(/\*/g, "").replace(/\n/g, " ")} className="px-5 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-[1180px]">
        <SectionHeading path={HEADING} />
        <ul className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" {...edList(LIST)}>
          {items<{ name: string; detail: string; price: number }>(LIST).map(([a, i, p]) => {
            const Icon = icons[i % icons.length];
            return (
              <li
                key={i}
                {...edItem(i)}
                className="reveal card group flex flex-col p-6 transition-[translate,border-color] duration-300 hover:-translate-y-0.5 hover:border-white/20"
                style={{ transitionDelay: `${i * 70}ms` }}
              >
                <span className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-mh-300 transition-[scale,background-color] duration-300 group-hover:scale-110 group-hover:bg-mh-400/15">
                  <Icon aria-hidden className="size-5" />
                </span>
                <Text as="h3" path={`${p}.name`} className="mt-5 text-[16px] font-semibold text-fg" />
                <p className="mt-1 flex-1 text-sm text-muted">
                  <Text path={`${p}.detail`} /> <Text path="pricing.labels.addOnPeriod" />
                </p>
                <p className="mt-5 flex items-baseline gap-1">
                  <span className="text-[28px] font-semibold leading-none tracking-[-0.04em] text-fg">
                    $<span {...edText(`${p}.price`)}>{a.price.toLocaleString("en-US")}</span>
                  </span>
                  <Text path="pricing.labels.perMonth" className="text-sm text-muted" />
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
