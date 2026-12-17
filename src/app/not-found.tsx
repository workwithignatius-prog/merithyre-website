import { ButtonLink } from "@/components/ui/button";
import { Text, link } from "@/components/cms/editable";

export default function NotFound() {
  return (
    <section className="relative px-5 py-32 text-center sm:px-6 sm:py-40">
      <div aria-hidden className="bg-hero-center pointer-events-none absolute inset-x-0 -top-40 bottom-0" />
      <div className="relative mx-auto max-w-xl">
        <p className="font-display text-8xl font-bold tracking-[-0.05em] text-white">404</p>
        <Text as="h1" path="pages.notFound.title" className="mt-4 text-3xl font-bold tracking-[-0.03em] text-white" />
        <Text as="p" path="pages.notFound.body" className="mt-4 text-white/75" />
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <ButtonLink {...link("pages.notFound.primary")} arrow />
          <ButtonLink {...link("pages.notFound.secondary")} variant="glass" />
        </div>
      </div>
    </section>
  );
}
