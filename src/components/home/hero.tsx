import Link from "next/link";
import { ArrowRight, Blocks, ShieldCheck, UsersRound } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Stats } from "@/components/sections/stats";
import { Text, edItem, edLink, edList, items, link } from "@/components/cms/editable";
import { DemoStage } from "./demo-stage";

const P = "pages.home.hero";
const icons = { blocks: Blocks, shield: ShieldCheck, users: UsersRound } as const;

export function Hero() {
  const trial = link(`${P}.trialLink`);
  return (
    <section className="relative px-5 pb-16 pt-10 sm:px-6 sm:pt-16 lg:pb-24">
      <div aria-hidden className="bg-hero pointer-events-none absolute inset-x-0 -top-40 bottom-0" />

      <div className="relative mx-auto grid max-w-[1180px] grid-cols-1 items-center gap-14 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)] lg:gap-12">
        <div>
          <ul className="flex flex-wrap gap-1.5" {...edList(`${P}.badges`)}>
            {items<{ text: string; icon: keyof typeof icons }>(`${P}.badges`).map(([b, i, p]) => {
              const Icon = icons[b.icon] ?? Blocks;
              return (
                <li
                  key={i}
                  {...edItem(i)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-[13px] font-medium text-white backdrop-blur-sm"
                >
                  <Icon aria-hidden className="size-3.5 text-mh-200" />
                  <Text path={`${p}.text`} />
                </li>
              );
            })}
          </ul>

          <Text
            as="h1"
            rich
            path={`${P}.title`}
            className="mt-8 font-display text-[clamp(2.9rem,6vw,5.2rem)] font-bold leading-[0.97] tracking-[-0.04em] text-white"
          />

          <Text
            as="p"
            path={`${P}.body`}
            className="mt-8 max-w-[34rem] text-lg leading-relaxed text-white/80 sm:text-xl sm:leading-relaxed"
          />

          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink {...link(`${P}.primary`)} size="lg" arrow />
            <ButtonLink {...link(`${P}.secondary`)} size="lg" variant="glass" />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 text-sm text-white/65">
            <Link
              href={trial.href}
              {...edLink(trial.edit)}
              className="group inline-flex items-center gap-2 rounded-full bg-sun-400/15 py-1 pl-1 pr-3 font-medium text-sun-200 ring-1 ring-sun-400/35 transition-colors hover:bg-sun-400/25 hover:text-white"
            >
              <Text path={`${P}.trialBadge`} className="rounded-full bg-sun-400 px-2 py-0.5 text-xs font-bold text-[#2b1c04]" />
              <span data-mh-link-text="">{trial.children}</span>
              <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Text path={`${P}.trialNote`} />
          </div>
        </div>

        <DemoStage />
      </div>

      <div className="relative mx-auto mt-16 max-w-[1180px] lg:mt-24">
        <Stats path="pages.home.stats" />
      </div>
    </section>
  );
}
