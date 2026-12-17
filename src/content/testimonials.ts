import { cms } from "./cms";

// Customer quotes, edited in WordPress (Testimonials screen).
export type Quote = { quote: string; author: string; company?: string };

export const homeQuotes: Quote[] = cms.testimonials.map((q) => ({ ...q, company: q.company || undefined }));
