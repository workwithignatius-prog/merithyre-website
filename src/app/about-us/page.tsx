import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/sections/page-hero";
import { CtaBand } from "@/components/sections/cta-band";
import { SectionHeading } from "@/components/ui/section-heading";
import { LogoMark } from "@/components/layout/logo";
import { Glow } from "@/components/ui/decor";
import { Stats } from "@/components/sections/stats";
import { AboutHeroChips } from "@/components/sections/heading-chips";
import { LateNightStack } from "@/components/about/late-night-stack";
import { ButtonLink } from "@/components/ui/button";
import { cmsMetadata } from "@/lib/metadata";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, graph, webPageSchema } from "@/lib/schema";
import { EditPage, Text, edItem, edList, edText, items, link } from "@/components/cms/editable";

const page = "pages.about";

export const metadata: Metadata = cmsMetadata(page, {
  title: "About MeritHyre: AI Recruiting Built by Recruiters",
  absoluteTitle: true,
  description:
    "MeritHyre was founded by a team that spent 20 years running a staffing and recruiting agency. We lived the problem before we built the solution.",
  path: "/about-us/",
});

export default function AboutPage() {
  return (
    <>
      <EditPage path={page} />
      <JsonLd
        data={graph(
          webPageSchema({
            type: "AboutPage",
            path: "/about-us/",
            name: "About MeritHyre",
            description: "MeritHyre was founded by a team that spent 20 years running a staffing and recruiting agency.",
          }),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "About", path: "/about-us/" },
          ]),
        )}
      />
      <PageHero
        path={`${page}.hero`}
        decor={<AboutHeroChips />}
        after={<Stats path={`${page}.stats`} className="mx-auto max-w-[1000px]" />}
      />


      <section className="px-5 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading align="left" path={`${page}.origin`} />
            <LateNightStack className="mt-12 hidden lg:block" />
          </div>
          <div className="reveal space-y-5 text-[17px] leading-relaxed text-muted" {...edList(`${page}.origin.paragraphs`)}>
            {items<string>(`${page}.origin.paragraphs`).map(([t, i, p]) => (
              <p key={i} {...edItem(i)} {...edText(p)}>
                {t}
              </p>
            ))}
            <blockquote className="border-l-2 border-mh-400 pl-5 text-lg leading-relaxed text-fg">
              “<Text path={`${page}.origin.quote`} />”
            </blockquote>
          </div>
        </div>
      </section>


      <section className="px-5 py-14 sm:px-6 sm:py-20">
        <div className="reveal relative mx-auto max-w-[1180px] overflow-hidden rounded-[28px] border border-white/10 bg-panel px-6 py-16 sm:px-14 sm:py-20">
          <div aria-hidden className="absolute -right-40 -top-40 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgb(52_227_156/0.18),transparent)] blur-2xl" />
          <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <Text as="p" path={`${page}.mission.eyebrow`} className="text-sm font-medium text-mh-300" />
              <Text
                as="h2"
                rich
                path={`${page}.mission.title`}
                className="mt-3 font-display text-[clamp(2.1rem,4.4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.035em] text-fg"
              />
            </div>
            <Text as="p" path={`${page}.mission.body`} className="text-[17px] leading-relaxed text-muted" />
          </div>
        </div>
      </section>


      <section className="relative px-5 py-14 sm:px-6 sm:py-20">
        <div className="relative mx-auto max-w-[1180px]">
          <Glow color="teal" className="left-1/2 top-1/2 h-[380px] w-[860px] -translate-x-1/2" />
          <SectionHeading path={`${page}.category`} />
          <div className="reveal mx-auto mt-14 flex max-w-4xl flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-center transition-[translate,border-color,background-color] duration-300 hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.04]">
              <Text as="p" path={`${page}.category.from.label`} className="text-xs text-subtle" />
              <Text as="p" path={`${page}.category.from.value`} className="mt-1.5 font-semibold text-fg" />
            </div>
            <ArrowRight aria-hidden className="mx-auto size-5 rotate-90 text-mh-400 sm:rotate-0" />
            <div className="bg-backdrop flex flex-col items-center rounded-2xl p-5 transition-[translate] duration-300 hover:-translate-y-1 sm:w-44 sm:flex-none">
              <LogoMark />
              <p className="mt-2 font-semibold text-fg">MeritHyre</p>
            </div>
            <ArrowRight aria-hidden className="mx-auto size-5 rotate-90 text-mh-400 sm:rotate-0" />
            <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-center transition-[translate,border-color,background-color] duration-300 hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.04]">
              <Text as="p" path={`${page}.category.to.label`} className="text-xs text-subtle" />
              <Text as="p" path={`${page}.category.to.value`} className="mt-1.5 font-semibold text-fg" />
            </div>
          </div>
        </div>
      </section>


      <section className="relative px-5 py-14 sm:px-6 sm:py-20">
        <div className="relative mx-auto max-w-[1180px]">
          <Glow color="amber" className="-right-40 top-24 h-[440px] w-[600px]" />
          <SectionHeading path={`${page}.principles`} />
          <ol className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" {...edList(`${page}.principles.items`)}>
            {items<{ title: string; body: string }>(`${page}.principles.items`).map(([, i, p]) => (
              <li key={i} {...edItem(i)} className="reveal card group p-7 transition-[translate,border-color] duration-300 hover:-translate-y-1 hover:border-white/20">
                <span className="text-sm font-medium tabular-nums text-mh-400 transition-colors duration-300 group-hover:text-sun-300">0{i + 1}</span>
                <Text as="h3" path={`${p}.title`} className="mt-4 text-lg font-semibold tracking-[-0.02em] text-fg" />
                <Text as="p" path={`${p}.body`} className="mt-2 text-[15px] leading-relaxed text-muted" />
              </li>
            ))}
            <li className="reveal bg-backdrop group relative flex flex-col justify-between overflow-hidden rounded-[24px] p-7">
              <div aria-hidden className="absolute inset-0 bg-black/35 transition-colors duration-500 group-hover:bg-black/20" />
              <Text
                as="p"
                path={`${page}.principles.card.title`}
                className="relative font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-fg"
              />
              <Text as="p" path={`${page}.principles.card.body`} className="relative mt-2 text-[15px] leading-relaxed text-white/80" />
              <ButtonLink {...link(`${page}.principles.card.button`)} arrow className="relative mt-6 self-start" />
            </li>
          </ol>
        </div>
      </section>

      <CtaBand path={`${page}.cta`} />
    </>
  );
}
