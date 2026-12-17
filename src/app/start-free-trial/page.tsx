import type { Metadata } from "next";
import { PageHero } from "@/components/sections/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { EditPage, link } from "@/components/cms/editable";
import { site } from "@/content/site";
import { cmsSeo } from "@/lib/metadata";

/*
 * Sign-up now happens in the MeritHyre app. This page stays so old and shared
 * /start-free-trial/ links keep working: it sends visitors straight on to the app
 * (meta refresh, works without JavaScript) and shows a button if that is blocked.
 * Copy: cms.json pages.startFreeTrial.
 */
const P = "pages.startFreeTrial";
const seo = cmsSeo(P, {
  title: "Start a Free Trial",
  description: "Start your free MeritHyre trial: $10 in free credit to spend on AI sourcing, screening, ranking and interviews.",
});

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  robots: { index: false, follow: true },
  alternates: { canonical: site.trialHref },
};

export default function StartFreeTrialPage() {
  return (
    <>
      <EditPage path={P} />
      <meta httpEquiv="refresh" content={`0; url=${site.trialHref}`} />
      <PageHero path={`${P}.hero`}>
        <ButtonLink {...link(`${P}.button`)} size="lg" variant="sun" arrow className="mt-9" />
      </PageHero>
    </>
  );
}
