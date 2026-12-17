import { Fragment } from "react";
import type { Metadata } from "next";
import { PricingTabs } from "@/components/pricing/pricing-tabs";
import { AddOns } from "@/components/pricing/add-ons";
import { PageHero } from "@/components/sections/page-hero";
import { Faq } from "@/components/sections/faq";
import { PricingHeroChips } from "@/components/sections/heading-chips";
import { HelpCard } from "@/components/sections/help-card";
import { Glow } from "@/components/ui/decor";
import { CtaBand } from "@/components/sections/cta-band";
import { JsonLd } from "@/components/seo/json-ld";
import { SectionHeading } from "@/components/ui/section-heading";
import { EditPage, Text, edItem, edList, edText, items, text } from "@/components/cms/editable";
import { includedIcons, pricingFaqs } from "@/content/pricing";
import { cmsMetadata, cmsSeo } from "@/lib/metadata";
import { abs, breadcrumbSchema, graph, webPageSchema } from "@/lib/schema";
import { ScanSearch } from "lucide-react";

const P = "pages.pricing";

const seoDefaults = {
  title: "Pricing: AI Recruitment Software from $149/Month",
  description:
    "AI recruitment software from $149/month, or $119 billed annually. Starter, Growth, Scale and Enterprise plans, $10 free credit, no per-role fees.",
};
const seo = cmsSeo(P, seoDefaults);

export const metadata: Metadata = cmsMetadata(P, { ...seoDefaults, path: "/pricing/" });

/**
 * The hero intro: the first sentence wraps freely, and each short clause after it (split at
 * commas) is kept on one line, so the last line never ends on a lone word.
 */
function Intro({ value }: { value: string }) {
  const m = /^(.+?[.!?]) (.+)$/.exec(value);
  if (!m) return value;
  const clauses = m[2].split(/(?<=,) /);
  if (clauses.some((c) => c.length > 40)) return value;
  return (
    <>
      {m[1]}
      {clauses.map((c, i) => (
        <Fragment key={i}>
          {" "}
          <span className="whitespace-nowrap">{c}</span>
        </Fragment>
      ))}
    </>
  );
}

export default function PricingPage() {
  return (
    <>
      <EditPage path={P} />
      <JsonLd
        data={graph(
          webPageSchema({ path: "/pricing/", name: "MeritHyre pricing", description: seo.description }),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Pricing", path: "/pricing/" },
          ]),
          {
            "@type": "FAQPage",
            "@id": `${abs("/pricing/")}#faq`,
            mainEntity: pricingFaqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        )}
      />
      <PageHero path={`${P}.hero`} decor={<PricingHeroChips />} after={<PricingTabs />}>
        <p
          {...edText(`${P}.hero.intro`)}
          className="mx-auto mt-7 max-w-2xl text-[17px] leading-relaxed text-white/80 sm:text-xl sm:leading-relaxed"
        >
          <Intro value={text(`${P}.hero.intro`)} />
        </p>
      </PageHero>

      <AddOns />


      <section className="relative px-5 py-14 sm:px-6 sm:py-20">
        <div className="relative mx-auto max-w-[1180px]">
          <Glow color="green" className="left-1/2 top-1/3 h-[420px] w-[880px] -translate-x-1/2" />
          <SectionHeading path={`${P}.everyPlan`} />
          <ul
            className="mt-14 grid grid-cols-1 gap-px overflow-hidden rounded-[22px] border border-white/10 bg-white/[0.07] sm:grid-cols-2 lg:grid-cols-3"
            {...edList(`${P}.everyPlan.items`)}
          >
            {items<{ title: string; body: string; icon: string }>(`${P}.everyPlan.items`).map(([f, i, p]) => {
              const Icon = includedIcons[f.icon] ?? ScanSearch;
              return (
                <li key={i} {...edItem(i)} className="reveal group flex items-start gap-4 bg-canvas p-6 transition-colors duration-300 hover:bg-[#0f1012] sm:p-7">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-mh-300 transition-[scale,border-color,background-color] duration-300 group-hover:scale-110 group-hover:border-mh-400/40 group-hover:bg-mh-400/10">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span>
                    <Text path={`${p}.title`} className="block text-[15px] font-semibold text-fg" />
                    <Text path={`${p}.body`} className="mt-1 block text-sm text-muted" />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>


      <section className="px-5 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading align="left" path={`${P}.faq`} />
            <HelpCard className="mt-8" />
          </div>
          <div className="reveal">
            <Faq path="pricing.faqs" />
          </div>
        </div>
      </section>

      <CtaBand path={`${P}.cta`} />
    </>
  );
}
