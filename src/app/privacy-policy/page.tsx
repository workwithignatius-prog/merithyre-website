import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { legalPages } from "@/content/legal";
import { pageMetadata } from "@/lib/metadata";

const page = legalPages["privacy-policy"];

export const metadata: Metadata = pageMetadata({ title: page.title, description: page.description, path: page.path });

export default function PrivacyPolicyPage() {
  return <LegalPage slug="privacy-policy" />;
}
