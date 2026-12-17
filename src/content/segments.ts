import { Briefcase, Building2, Layers, Rocket, type LucideIcon } from "lucide-react";
import { cms } from "./cms";

/*
 * The four solution pages. Their copy lives in cms.json (pages.<key>), edited in WordPress
 * (Edit website); the routes are fixed, so only the content changes there. This file adds what
 * isn't content: the slug order, icons, default search title/description and the sample data in
 * the hero's product preview.
 */

export type SegmentSlug = "staffing" | "smbs-midmarket" | "enterprise" | "startups";
export type SegmentKey = "staffing" | "smbsMidmarket" | "enterprise" | "startups";

type Visual = { role: string; rows: { label: string; value: string; tone?: "ai" | "human" }[] };

export type Segment = {
  slug: SegmentSlug;
  /** cms.json page key, e.g. "smbsMidmarket". */
  key: SegmentKey;
  /** cms.json path of the page, e.g. "pages.smbsMidmarket". */
  path: `pages.${SegmentKey}`;
  href: string;
  /** Card title (pages.<key>.card.title). */
  name: string;
  /** Card text (pages.<key>.card.body). */
  short: string;
  /** Card footnote (pages.<key>.card.price). */
  price: string;
  icon: LucideIcon;
  /** Default search title/description, used while pages.<key>.seo is empty. */
  meta: { title: string; description: string };
  /** Illustrative product card shown in the hero (sample data, not editable). */
  visual: Visual;
};

type Fixed = Pick<Segment, "slug" | "key" | "icon" | "meta" | "visual">;

const fixed: Fixed[] = [
  {
    slug: "staffing",
    key: "staffing",
    icon: Briefcase,
    meta: {
      title: "AI Recruiting for Staffing Agencies",
      description:
        "Submit faster and win more mandates. MeritHyre sources, screens and interviews overnight so recruiters spend the day submitting. Plans from $149/month.",
    },
    visual: {
      role: "Forklift Operator · 2nd shift",
      rows: [
        { label: "Applicants screened", value: "186" },
        { label: "AI interviews completed", value: "37" },
        { label: "Shortlist ready", value: "6:12 AM" },
        { label: "Your call", value: "Review & submit", tone: "human" },
      ],
    },
  },
  {
    slug: "smbs-midmarket",
    key: "smbsMidmarket",
    icon: Building2,
    meta: {
      title: "AI Hiring for SMB & Mid-Market HR Teams",
      description:
        "Give a lean HR team the automated pipeline big TA departments pay millions to build. Plans from $149/month. Cancel any time.",
    },
    visual: {
      role: "Customer Success Manager",
      rows: [
        { label: "Applicants screened", value: "248" },
        { label: "AI interviews completed", value: "29" },
        { label: "Shortlist ready", value: "8:40 AM" },
        { label: "Your call", value: "Approve shortlist", tone: "human" },
      ],
    },
  },
  {
    slug: "enterprise",
    key: "enterprise",
    icon: Layers,
    meta: {
      title: "Enterprise AI Recruitment Automation",
      description:
        "An AI-native hiring pipeline for enterprise TA: full audit trail, human approval at every gate, Hybrid Evaluation Mode and two-way ATS sync.",
    },
    visual: {
      role: "Retail Associate · 14 locations",
      rows: [
        { label: "Applicants screened", value: "1,284" },
        { label: "AI interviews completed", value: "212" },
        { label: "Audit trail", value: "100% logged" },
        { label: "Hybrid mode", value: "Scores held for review", tone: "human" },
      ],
    },
  },
  {
    slug: "startups",
    key: "startups",
    icon: Rocket,
    meta: {
      title: "AI Hiring for Startups Without a Recruiter",
      description:
        "Hire well before you have a recruiter. MeritHyre writes the JD, screens applicants, runs first interviews and ranks a shortlist. From $149/month.",
    },
    visual: {
      role: "Founding Account Executive",
      rows: [
        { label: "Applicants screened", value: "143" },
        { label: "AI interviews completed", value: "18" },
        { label: "Shortlist ready", value: "Mon 7:30 AM" },
        { label: "Your call", value: "Pick finalists", tone: "human" },
      ],
    },
  },
];

export const segments: Segment[] = fixed.map((f) => {
  const { card } = cms.pages[f.key];
  return {
    ...f,
    path: `pages.${f.key}`,
    href: `/${f.slug}/`,
    name: card.title,
    short: card.body,
    price: card.price,
  };
});

export function getSegment(slug: SegmentSlug): Segment {
  const s = segments.find((x) => x.slug === slug);
  if (!s) throw new Error(`Unknown segment: ${slug}`);
  return s;
}
