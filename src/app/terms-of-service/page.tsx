import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { legalPages } from "@/content/legal";
import { pageMetadata } from "@/lib/metadata";

const page = legalPages["terms-of-service"];

export const metadata: Metadata = pageMetadata({ title: page.title, description: page.description, path: page.path });

export default function TermsOfServicePage() {
  return <LegalPage slug="terms-of-service" />;
}
