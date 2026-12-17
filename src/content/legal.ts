import legal from "./legal.json";

/* Privacy Policy and Terms of Service, carried over word for word from the WordPress site
   (src/content/legal.json: section HTML plus contents). Edit the text there; dates and blurbs here. */

export type LegalSlug = "privacy-policy" | "terms-of-service";

export type LegalPage = {
  slug: LegalSlug;
  path: string;
  title: string;
  /** Meta description: what search results show. */
  description: string;
  /** One line under the page title. */
  summary: string;
  /** ISO date of the last change to the text. */
  updated: string;
  contactEmail: string;
  html: string;
  toc: { id: string; text: string }[];
};

export const legalPages: Record<LegalSlug, LegalPage> = {
  "privacy-policy": {
    slug: "privacy-policy",
    path: "/privacy-policy/",
    title: "Privacy Policy",
    description:
      "How MeritHyre collects, uses, shares and protects personal information across its AI sourcing, screening and interview platform.",
    summary: "What we collect, why we collect it, who we share it with and the choices you have.",
    updated: "2026-08-04",
    contactEmail: "privacy@merithyre.ai",
    ...legal["privacy-policy"],
  },
  "terms-of-service": {
    slug: "terms-of-service",
    path: "/terms-of-service/",
    title: "Terms of Service",
    description:
      "The terms that govern your use of MeritHyre, including accounts, subscriptions, billing, acceptable use, data and liability.",
    summary: "The agreement between you and MeritHyre when you use our website and platform.",
    updated: "2026-08-04",
    contactEmail: "support@merithyre.ai",
    ...legal["terms-of-service"],
  },
};
