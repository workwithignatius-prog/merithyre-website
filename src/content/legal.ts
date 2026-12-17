import legal from "./legal.json";

/*
 * Privacy Policy and Terms of Service. The text, title, summary, description and "last updated"
 * date are edited in WordPress (Pages) and land in legal.json on every publish
 * (scripts/fetch-cms.mjs); the copy in git is the latest snapshot.
 */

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

type LegalEntry = Omit<LegalPage, "slug" | "path" | "contactEmail">;
const entries = legal as Record<LegalSlug, LegalEntry>;

const page = (slug: LegalSlug, contactEmail: string): LegalPage => ({
  slug,
  path: `/${slug}/`,
  contactEmail,
  ...entries[slug],
});

export const legalPages: Record<LegalSlug, LegalPage> = {
  "privacy-policy": page("privacy-policy", "privacy@merithyre.ai"),
  "terms-of-service": page("terms-of-service", "support@merithyre.ai"),
};
