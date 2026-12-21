"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { sendLead } from "@/lib/leads";
import { edText, get } from "@/components/cms/editable";

/** Fired by TopicLink (contact page) to switch the form's topic. */
export const TOPIC_EVENT = "mh-contact-topic";

/** The form's copy (labels, placeholders, button and messages) is edited in WordPress: cms.json pages.contact.form. */
const F = "pages.contact.form";
type FieldName = "name" | "company" | "email" | "phone";
type FormCopy = {
  title: string;
  body: string;
  fields: Record<FieldName, { label: string; placeholder: string }>;
  topicLabel: string;
  topics: Record<string, string>;
  messageLabel: string;
  messageOptional: string;
  messagePlaceholder: string;
  button: string;
  sending: string;
  errors: Record<FieldName | "form", string>;
  success: { title: string; body: string };
};
const copy = get<FormCopy>(F);

/*
 * Topic values (used by ?topic= links and the "Who should I talk to?" cards) and the name each
 * one has in the CRM stay fixed here; only the label people see comes from cms.json.
 */
const topics = [
  { value: "demo", crm: "Book a live demo" },
  { value: "quote", crm: "Enterprise quote" },
  { value: "quote", crm: "Enterprise quote" },
  { value: "product", crm: "Product question" },
  { value: "pricing", crm: "Pricing" },
  { value: "partnership", crm: "Partnerships" },
  { value: "careers", crm: "Careers" },
  { value: "other", crm: "Something else" },
].map((t) => ({ ...t, label: copy.topics[t.value] ?? t.crm }));

const planNames: Record<string, string> = {
  starter: "Starter",
  growth: "Growth",
  scale: "Scale",
  enterprise: "Enterprise",
};

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Digits with the usual separators (+, spaces, dashes, dots, brackets); 7 to 15 digits.
const phoneOk = (v: string) => /^\+?[\d\s().-]+$/.test(v) && /^(\D*\d){7,15}\D*$/.test(v);

type Errors = Partial<Record<"name" | "company" | "email" | "phone" | "form", string>>;

const inputCls =
  "h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 text-[15px] text-fg placeholder:text-subtle transition-[border-color,box-shadow] focus:border-mh-400/70 focus:outline-none focus:ring-4 focus:ring-mh-400/15 aria-[invalid=true]:border-red-400/70";

export function ContactForm() {
  const [topic, setTopic] = useState("demo");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [firstName, setFirstName] = useState("");

  // Read ?topic= and ?plan= on the client (keeps the page fully static; no Suspense needed).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("topic");
    const plan = params.get("plan");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL after hydration
    if (t && topics.some((x) => x.value === t)) setTopic(t);
    if (plan && planNames[plan]) {
      setMessage(t === "quote" ? `I'd like a quote for the ${planNames[plan]} plan.` : `I'm interested in the ${planNames[plan]} plan.`);
    }
  }, []);

  // The "Who should I talk to?" cards pick a topic without reloading the page.
  useEffect(() => {
    const onTopic = (e: Event) => {
      const t = (e as CustomEvent<string>).detail;
      if (topics.some((x) => x.value === t)) setTopic(t);
    };
    window.addEventListener(TOPIC_EVENT, onTopic);
    return () => window.removeEventListener(TOPIC_EVENT, onTopic);
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const next: Errors = {};
    if (!data.name?.trim()) next.name = copy.errors.name;
    if (!data.company?.trim()) next.company = copy.errors.company;
    if (!emailRe.test(data.email?.trim() ?? "")) next.email = copy.errors.email;
    // Zoho CRM requires Mobile on the webform, so the phone is required here too.
    if (!phoneOk(data.phone?.trim() ?? "")) next.phone = copy.errors.phone;
    setErrors(next);
    if (Object.keys(next).length) {
      const first = Object.keys(next)[0];
      (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    setStatus("sending");
    try {
      // Leads go to Zoho CRM (src/lib/leads.ts).
      await sendLead({
        name: data.name,
        email: data.email,
        company: data.company,
        phone: data.phone,
        topic: topics.find((t) => t.value === data.topic)?.crm ?? data.topic,
        message: data.message,
        source: "contact-form",
        page: window.location.pathname + window.location.search,
      });
      setFirstName(data.name.trim().split(/\s+/)[0]);
      setStatus("sent");
    } catch {
      setStatus("idle");
      setErrors({ form: copy.errors.form });
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="flex min-h-[520px] flex-col items-center justify-center rounded-[22px] border border-white/10 bg-white/[0.02] p-10 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-mh-400/15 text-mh-300">
          <CheckCircle2 aria-hidden className="size-7" />
        </span>
        <h2 className="mt-6 text-2xl font-semibold tracking-[-0.03em] text-fg">{copy.success.title.replace("{name}", firstName)}</h2>
        <p className="mt-3 max-w-sm text-muted" {...edText(`${F}.success.body`)}>
          {copy.success.body}
        </p>
      </div>
    );
  }

  return (
    <form
      id="form"
      noValidate
      onSubmit={onSubmit}
      className="rounded-[22px] border border-white/10 bg-[linear-gradient(180deg,rgb(255_255_255/0.045),rgb(255_255_255/0.01))] p-6 sm:p-8"
    >
      <h2 className="text-xl font-semibold tracking-[-0.025em] text-fg" {...edText(`${F}.title`)}>
        {copy.title}
      </h2>
      <p className="mt-1.5 text-sm text-muted" {...edText(`${F}.body`)}>
        {copy.body}
      </p>

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        {(
          [
            { name: "name", type: "text", auto: "name" },
            { name: "company", type: "text", auto: "organization" },
            { name: "email", type: "email", auto: "email" },
            { name: "phone", type: "tel", auto: "tel" },
          ] as const
        ).map((f) => {
          const err = f.name in errors ? errors[f.name as keyof Errors] : undefined;
          return (
            <div key={f.name}>
              <label htmlFor={`f-${f.name}`} className="mb-2 block text-sm font-medium text-fg" {...edText(`${F}.fields.${f.name}.label`)}>
                {copy.fields[f.name].label}
              </label>
              <input
                id={`f-${f.name}`}
                name={f.name}
                type={f.type}
                autoComplete={f.auto}
                placeholder={copy.fields[f.name].placeholder}
                aria-invalid={err ? true : undefined}
                aria-describedby={err ? `e-${f.name}` : undefined}
                className={inputCls}
              />
              {err && (
                <p id={`e-${f.name}`} className="mt-1.5 text-[13px] text-red-300">
                  {err}
                </p>
              )}
            </div>
          );
        })}
        <div className="sm:col-span-2">
          <label htmlFor="f-topic" className="mb-2 block text-sm font-medium text-fg" {...edText(`${F}.topicLabel`)}>
            {copy.topicLabel}
          </label>
          <select
            id="f-topic"
            name="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className={cn(inputCls, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23a3aab4%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:16px] bg-[right_14px_center] bg-no-repeat pr-10")}
          >
            {topics.map((t) => (
              <option key={t.value} value={t.value} className="bg-panel" {...edText(`${F}.topics.${t.value}`)}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="f-message" className="mb-2 block text-sm font-medium text-fg">
            <span {...edText(`${F}.messageLabel`)}>{copy.messageLabel}</span>{" "}
            <span className="font-normal text-subtle" {...edText(`${F}.messageOptional`)}>
              {copy.messageOptional}
            </span>
          </label>
          <textarea
            id="f-message"
            name="message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={copy.messagePlaceholder}
            className={cn(inputCls, "h-auto py-3 leading-relaxed")}
          />
        </div>
      </div>

      {errors.form && (
        <p role="alert" className="mt-5 text-sm text-red-300">
          {errors.form}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="group mt-7 inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-white text-base font-medium text-[#0b0b0c] transition-colors hover:bg-[#e9e8e3] disabled:opacity-70"
      >
        {status === "sending" ? (
          <>
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
            {copy.sending}
          </>
        ) : (
          <>
            <span {...edText(`${F}.button`)}>{copy.button}</span>
            <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </button>
    </form>
  );
}
