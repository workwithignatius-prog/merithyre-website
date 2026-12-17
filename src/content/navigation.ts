import { cms } from "./cms";
import { segments } from "./segments";

/*
 * Menu bar and footer, edited in WordPress (Edit website: click the menu or footer).
 * cms.json shared.nav / shared.footer; the Solutions entries always come from the solution pages.
 */

export const nav = cms.shared.nav;
export const footer = cms.shared.footer;

export type NavLinkItem = (typeof nav.links)[number];
export type FooterColumn = (typeof footer.columns)[number];

export const mainNav = [
  ...nav.links.slice(0, 1).map((l) => ({ label: l.text, href: l.href })),
  { label: nav.solutions, href: "/staffing/", children: segments },
  ...nav.links.slice(1).map((l) => ({ label: l.text, href: l.href })),
];

export const footerNav = footer.columns.map((col) => ({
  title: col.title,
  links: col.solutions ? segments.map((s) => ({ label: s.name, href: s.href })) : col.links.map((l) => ({ label: l.text, href: l.href })),
}));
