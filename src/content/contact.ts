import { cms } from "./cms";

// Contact page copy, edited in WordPress (Edit website): cms.json pages.contact.

/** What happens after someone gets in touch (contact page). */
export const contactSteps = cms.pages.contact.steps.items;

/** "Who should I talk to?" cards. A non-empty `topic` preselects the contact form's topic. */
export type ContactRoute = { icon: string; title: string; body: string; topic: string; cta: string; signIn?: string };
export const contactRoutes: ContactRoute[] = cms.pages.contact.routes.items;

export const contactFaqs: { q: string; a: string }[] = cms.pages.contact.faq;
