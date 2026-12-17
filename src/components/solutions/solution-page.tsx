import { Fragment } from "react";
import { Check, X } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Label, SectionHeading } from "@/components/ui/section-heading";
import { PipelineSection } from "@/components/sections/pipeline-section";
import { Testimonials } from "@/components/sections/testimonials";
import { SegmentCards } from "@/components/sections/segment-cards";
import { Stats } from "@/components/sections/stats";
import { CtaBand } from "@/components/sections/cta-band";
import { Glow } from "@/components/ui/decor";
import type { Segment } from "@/content/segments";
import { SegmentVisual } from "./segment-visual";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema, graph, organizationId, webPageSchema } from "@/lib/schema";
import { cmsSeo } from "@/lib/metadata";
import { EditPage, Text, edItem, edList, edRich, items, link, text } from "@/components/cms/editable";

type Problem = { before: string; beforeBody: string; after: string; afterBody: string };

/** Rich title whose line breaks only apply from the sm breakpoint up (one flowing line on phones). */
function SoftBreaks({ path }: { path: string }) {
  return (
    <span {...edRich(path)}>
      {text(path)
        .split("\n")
        .map((line, i) => (
          <Fragment key={i}>
            {i > 0 && (
              <>
                <br className="hidden sm:inline" />{" "}
              </>
            )}
            {line}
          </Fragment>
        ))}
    </span>
  );
}

export function SolutionPage({ segment }: { segment: Segment }) {
  const p = segment.path;
  const seo = cmsSeo(p, segment.meta);
  return (
    <>
      <EditPage path={p} />
      <JsonLd
        data={graph(
          webPageSchema({ path: segment.href, name: seo.title, description: seo.description }),
          {
            "@type": "Service",
            name: seo.title,
            serviceType: "AI recruitment automation",
            description: seo.description,
            provider: { "@id": organizationId },
            areaServed: "US",
            audience: { "@type": "BusinessAudience", name: segment.name },
          },
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: segment.name, path: segment.href },
          ]),
        )}
      />
      <section className="relative px-5 pb-14 pt-10 sm:px-6 sm:pb-20 sm:pt-16">
        <div aria-hidden className="bg-hero pointer-events-none absolute inset-x-0 -top-40 bottom-0" />
        <div className="relative mx-auto grid max-w-[1180px] grid-cols-1 items-center gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div>
            <Label className="text-mh-200">
              <Text path={`${p}.hero.eyebrow`} />
            </Label>
            <Text
              as="h1"
              rich
              path={`${p}.hero.title`}
              className="mt-4 font-display text-[clamp(2.7rem,5.6vw,4.6rem)] font-bold leading-[0.98] tracking-[-0.04em] text-white"
            />
            <Text as="p" path={`${p}.hero.body`} className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/80 sm:text-lg" />
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink {...link(`${p}.hero.primary`)} size="lg" arrow />
              <ButtonLink {...link(`${p}.hero.secondary`)} size="lg" variant="glass" />
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/75" {...edList(`${p}.hero.points`)}>
              {items<string>(`${p}.hero.points`).map(([, i, ip]) => (
                <li key={i} {...edItem(i)} className="flex items-center gap-2">
                  <Check aria-hidden className="size-4 text-mh-300" />
                  <Text path={ip} />
                </li>
              ))}
            </ul>
          </div>
          <SegmentVisual visual={segment.visual} caption={`${p}.hero.previewNote`} />
        </div>
        <div className="relative mx-auto mt-16 max-w-[1180px] lg:mt-20">
          <Stats path={`${p}.stats`} />
        </div>
      </section>


      <section className="relative px-5 py-14 sm:px-6 sm:py-20">
        <div className="relative mx-auto max-w-[1180px]">
          <Glow color="amber" className="-left-40 top-1/4 h-[460px] w-[600px]" />
          <SectionHeading path={`${p}.problem`} />
          <ul className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:grid-rows-[auto_auto]" {...edList(`${p}.problem.items`)}>
            {items<Problem>(`${p}.problem.items`).map(([, i, ip]) => (
              <li key={i} {...edItem(i)} className="reveal card flex flex-col overflow-hidden transition-[border-color,translate] duration-300 hover:-translate-y-1 hover:border-white/20 lg:row-span-2 lg:grid lg:grid-rows-subgrid lg:gap-0">
                <div className="p-6 sm:p-7">
                  <p className="flex items-center gap-2 text-xs font-medium text-subtle">
                    <X aria-hidden className="size-3.5" />
                    <Text path={`${p}.problem.beforeLabel`} />
                  </p>
                  <Text as="h3" path={`${ip}.before`} className="mt-3 text-lg font-semibold tracking-[-0.02em] text-muted line-through decoration-white/25" />
                  <Text as="p" path={`${ip}.beforeBody`} className="mt-2 text-[15px] leading-relaxed text-subtle" />
                </div>
                <div className="mt-auto border-t border-mh-400/20 lg:mt-0 bg-mh-400/[0.05] p-6 sm:p-7">
                  <p className="flex items-center gap-2 text-xs font-medium text-mh-300">
                    <Check aria-hidden className="size-3.5" />
                    <Text path={`${p}.problem.afterLabel`} />
                  </p>
                  <Text as="h3" path={`${ip}.after`} className="mt-3 text-lg font-semibold tracking-[-0.02em] text-fg" />
                  <Text as="p" path={`${ip}.afterBody`} className="mt-2 text-[15px] leading-relaxed text-muted" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>


      <PipelineSection />


      <Testimonials heading={`${p}.results`} items={`${p}.quotes`} compactChips />


      <section className="px-5 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-[1180px]">
          {/* SectionHeading markup, with a line break that only applies from sm up. */}
          <div className="relative">
            <div className="reveal max-w-3xl mx-auto text-center">
              <Label>
                <Text path={`${p}.others.eyebrow`} />
              </Label>
              <h2 className="mt-3 font-display text-[clamp(2.1rem,4.4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.035em] text-fg">
                <SoftBreaks path={`${p}.others.title`} />
              </h2>
            </div>
          </div>
          <div className="mt-14">
            <SegmentCards exclude={segment.slug} />
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
