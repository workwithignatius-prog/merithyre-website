import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { Features } from "@/components/home/features";
import { PipelineSection } from "@/components/sections/pipeline-section";
import { SegmentCards } from "@/components/sections/segment-cards";
import { Testimonials } from "@/components/sections/testimonials";
import { Usp } from "@/components/home/usp";
import { LatestPosts } from "@/components/home/latest-posts";
import { Compliance } from "@/components/sections/compliance";
import { Integrations } from "@/components/sections/integrations";
import { FounderNote } from "@/components/home/founder-note";
import { FreeTrial } from "@/components/home/free-trial";
import { CtaBand } from "@/components/sections/cta-band";
import { SectionHeading } from "@/components/ui/section-heading";
import { Glow } from "@/components/ui/decor";
import { SolutionsChips } from "@/components/sections/heading-chips";
import { JsonLd } from "@/components/seo/json-ld";
import { enterprisePlan, paidPlans, trialPlan } from "@/content/pricing";
import { site } from "@/content/site";
import { cmsMetadata, cmsSeo } from "@/lib/metadata";
import { graph, organizationId, organizationSchema, webPageSchema, websiteSchema } from "@/lib/schema";
import { usps } from "@/content/usps";
import { EditPage } from "@/components/cms/editable";

const seoDefaults = { title: "MeritHyre | AI Recruitment Automation Platform", description: site.description };
const seo = cmsSeo("pages.home", seoDefaults);

export const metadata: Metadata = cmsMetadata("pages.home", { ...seoDefaults, absoluteTitle: true, path: "/" });

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={graph(
          organizationSchema(),
          websiteSchema(),
          webPageSchema({ path: "/", name: seo.title, description: seo.description }),
          {
            "@type": "SoftwareApplication",
            "@id": `${site.url}/#software`,
            name: site.name,
            url: site.url,
            applicationCategory: "BusinessApplication",
            applicationSubCategory: "Recruitment automation",
            operatingSystem: "Web",
            description: site.description,
            publisher: { "@id": organizationId },
            featureList: usps.map((u) => u.title),
            offers: [
              {
                "@type": "Offer",
                name: trialPlan.name,
                price: "0",
                priceCurrency: "USD",
                description: `$${trialPlan.credit} in free credit to spend on any feature`,
                url: trialPlan.href,
              },
              ...paidPlans.map((p) => ({
                "@type": "Offer",
                name: p.name,
                price: String(p.monthly),
                priceCurrency: "USD",
                description: `${p.blurb} $${p.annual}/month billed annually.`,
                url: `${site.url}/pricing/`,
              })),
              {
                "@type": "Offer",
                name: enterprisePlan.name,
                priceCurrency: "USD",
                priceSpecification: { "@type": "UnitPriceSpecification", minPrice: enterprisePlan.from, priceCurrency: "USD", unitText: "MONTH" },
                description: `${enterprisePlan.blurb} Custom pricing on an annual contract.`,
                url: `${site.url}/pricing/`,
              },
            ],
          },
        )}
      />
      <EditPage path="pages.home" />
      <Hero />
      <Usp />
      <PipelineSection id="how-it-works" body="From job post to decision-ready report, without a single CV read by hand." />

      <Features />

      <section className="relative px-5 py-14 sm:px-6 sm:py-20">
        <div className="relative mx-auto max-w-[1180px]">
          <Glow color="amber" className="-right-40 top-10 h-[420px] w-[560px]" />
          <SectionHeading decor={<SolutionsChips />} path="pages.home.solutions" />
          <div className="mt-14">
            <SegmentCards />
          </div>
        </div>
      </section>

      <Integrations />

      <Testimonials heading="pages.home.results" items="testimonials" />

      <FreeTrial />
      <FounderNote />
      <Compliance />
      <LatestPosts />
      <CtaBand path="pages.home.cta" />
    </>
  );
}
