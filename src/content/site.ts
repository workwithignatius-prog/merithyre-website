import { cms } from "./cms";

const { contact, socials } = cms.settings;

export const site = {
  name: "MeritHyre",
  url: "https://merithyre.ai",
  tagline: "AI-native recruitment automation",
  // Description, contact details and social links are edited in WordPress (Website screen).
  description: cms.settings.description,
  contact: {
    phone: contact.phone,
    phoneHref: `tel:+1${contact.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "")}`,
    email: contact.email,
    /**
     * Office address, one line per entry. With only a city, the "Get directions" /
     * Google Maps links stay off the contact page; add the street line (and ZIP) to bring them back.
     */
    address: contact.address,
  },
  socials,
  blogUrl: "/blog/",
  privacyUrl: "/privacy-policy/",
  termsUrl: "/terms-of-service/",
  demoHref: "/contact-us/?topic=demo",
  /**
   * Zoho CRM Web-to-Lead: where the contact form and lead pop-up send leads (see src/lib/leads.ts).
   * Copy these from the form's embed code in Zoho CRM (Setup > Channels > Webforms > Leads):
   *  - action: the <form action="..."> address (https://crm.zoho.com/crm/WebToLeadForm, or .in / .eu ...)
   *  - hidden: the hidden inputs (xnQsjsdp, zc_gad, xmIwtLD, actionType, returnURL ...); they are public
   *  - fields: the input names Zoho gave each field ("Last Name", "Email", ...)
   * While action is empty, leads are not sent to Zoho.
   */
  zohoWebToLead: {
    // Webform "Website" (form 7133615000001603033) in the evaspeaksai Zoho CRM org.
    action: "https://crm.zoho.com/crm/WebToLeadForm",
    hidden: {
      xnQsjsdp: "853635f22afe4f76863236ffd413ce385d41bee491f2ad66241d2d8a78f4392b",
      zc_gad: "",
      xmIwtLD: "9d275db5750bd978f688f00ec848dcc93df5780b76a89eeac788a03163e6b1bfe0c5ce07ceb4da6d7ba4615733828950",
      actionType: "TGVhZHM=",
      returnURL: "null",
      // Zoho's spam honeypot: must be sent, and empty.
      aG9uZXlwb3Q: "",
    } as Record<string, string>,
    fields: {
      firstName: "First Name",
      lastName: "Last Name",
      // Labelled "Work Email" in this Zoho org; the field name is still "Email".
      email: "Email",
      company: "Company",
      phone: "Mobile",
      description: "Description",
      leadSource: "",
    },
  },
  /** "Sign in" in the menu bar: the MeritHyre app. */
  loginHref: "https://app.merithyre.ai/",
  /** Free trial: every "Start a Free Trial" button goes to sign-up in the MeritHyre app. */
  trialHref: "https://app.merithyre.ai/",
  /**
   * Eva Speaks voice agent (VoiceOps widget): the floating "Talk to us" button on every page.
   * The key is public and locked to the allow-list in the Eva Speaks dashboard (Website keys),
   * so calls only connect on those domains. Title, colours and position come from that
   * dashboard; set key to "" to remove the widget.
   */
  voiceWidget: {
    key: "wgt_PYGF3BxxRaCGT78JGEugH8WvN6GsfeKW",
    src: "https://api1.evaspeaks.ai/api/v1/widget/script.js",
  },
  /**
   * Product demo video for the homepage hero. Fill in ONE of these and the
   * "Watch the demo" button plays it; while both are empty it shows a
   * "coming soon / book a live demo" message.
   *  - src:      a direct MP4/WebM URL (e.g. "/demo.mp4" in /public, or a CDN link)
   *  - embedUrl: a YouTube / Vimeo / Loom embed URL (e.g. "https://www.youtube.com/embed/VIDEO_ID")
   */
  // Product film (public/video, 720p H.264, ~11 MB). poster = first frame shown before it plays.
  demoVideo: { src: "/video/merithyre-demo.mp4", poster: "/video/merithyre-demo-poster.webp", embedUrl: "" } as {
    src: string;
    poster: string;
    embedUrl: string;
  },
  // Hard-coded on purpose: reading the clock during prerender breaks static rendering
  // under cacheComponents. Bump once a year.
  copyrightYear: 2026,
} as const;

// Only NYC Local Law 144 applies today; add others here as they come into scope.
/** Same list as the compliance section (editable there). */
export const regulations = cms.shared.compliance.regulations;
