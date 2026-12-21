import data from "./cms.json";

/*
 * Website content the team edits in WordPress (Edit website: click on the page to change it).
 * cms.json is regenerated from WordPress by scripts/fetch-cms.mjs on every publish, so edit
 * content in WordPress; the copy in git is the latest snapshot and the fallback.
 */

export type CmsLink = { text: string; href: string };

export type CmsPlan = {
  id: "starter" | "growth" | "scale";
  name: string;
  blurb: string;
  monthly: number;
  annual: number;
  users: number;
  tag: string;
  featured: boolean;
  features: string[];
};

export type CmsContent = {
  settings: {
    description: string;
    contact: { phone: string; email: string; address: string[] };
    socials: { linkedin: string; x: string; facebook: string; youtube: string };
    announcement: CmsLink[];
    leadPopup: {
      enabled: boolean;
      delaySeconds: number;
      reopenSeconds: number;
      lastReopenSeconds: number;
      eyebrow: string;
      title: string;
      body: string;
      button: string;
      perks: string[];
      thanks: string;
    };
  };
  pricing: {
    trialCredit: number;
    trialFeatures: string[];
    plans: CmsPlan[];
    enterprise: { name: string; blurb: string; from: number; features: string[] };
    addOns: { name: string; detail: string; price: number }[];
    faqs: { q: string; a: string }[];
  };
  testimonials: { quote: string; author: string; company: string }[];
};

/** Typed parts above; the page copy (cms.pages) is typed from the JSON itself. */
export const cms = data as Omit<typeof data, keyof CmsContent> & CmsContent;
export type LeadPopupCopy = CmsContent["settings"]["leadPopup"];
