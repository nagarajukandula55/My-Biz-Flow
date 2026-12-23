import Link from "@/components/NoPrefetchLink";
import Image from "next/image";
import type { Metadata } from "next";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicHelpBubble } from "@/components/PublicHelpBubble";
import { registerPage } from "@/lib/designer/registry";
import { listActivePartnerTypes } from "@/lib/designer/partnerTypesData";
import { SITE_URL, SITE_NAME } from "@/lib/seo";
import { getLocaleFromCookie } from "@/lib/i18n/cookie";
import { tPublic } from "@/lib/i18n/publicLocales";
import { buildPublicBusinessCatalog } from "@/lib/publicBusinessCatalog";
import { BusinessOfferingDirectory } from "@/components/BusinessOfferingDirectory";
import { PublicSocialLinks } from "@/components/PublicSocialLinks";
import { getPublicSocialLinks } from "@/lib/socialLinks";

// Public marketing homepage reads Super-Admin-configured partner types, so it
// must render on request instead of querying the database during deployment.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Run Every Part of Your Business From One Platform",
  description:
    "My Biz Flow brings your checkout, workorders, billing, GST invoicing, inventory, and patient/client records onto one account — so your team stops juggling separate apps with module options configured for each business.",
  // Canonical stays the base "/" regardless of ?type= -- the Service Centre
  // variant is a content branch of the same page/URL, not a distinct page,
  // so a separate canonical would just create duplicate-content confusion.
  alternates: { canonical: "/" },
};

// Translated via tPublic() inside RootPage — key pairs kept here so the
// jsonLd/JSX below stay in one place per locale. See
// src/lib/i18n/dict-public/en.ts for the English source strings.
const FAQ_KEYS = [
  ["faq1Q", "faq1A"],
  ["faq2Q", "faq2A"],
  ["faq3Q", "faq3A"],
  ["faq4Q", "faq4A"],
  ["faq5Q", "faq5A"],
] as const;

// Service Centre (repair/workorder shop) specific FAQ content, folded into
// the same FAQPage JSON-LD as FAQS when the Service Centre variant renders,
// per the Service Centre module's real, verified capabilities (see
// src/lib/sample-data/service-centre.ts and src/app/service-centre-track):
// a Created -> In Progress -> Completed -> Closed workorder lifecycle,
// fault/symptom/solution catalogs, inventory-linked stock deduction on
// repair, GST invoicing generated from a closed workorder, and a public
// no-login tracking page. Deliberately no e-signature/agreements or
// multi-staff-login claims -- those aren't built.
const SERVICE_CENTRE_FAQ_KEYS = [
  ["scFaq1Q", "scFaq1A"],
  ["scFaq2Q", "scFaq2A"],
  ["scFaq3Q", "scFaq3A"],
] as const;


registerPage({
  id: "platform.home",
  moduleSlug: "platform",
  title: "Home",
  path: "/",
  kind: "other",
  superAdminOnly: false,
  customizableRegions: [],
  explanation: "Public homepage lists active business types configured in Admin, using their identifiers, descriptions and module bundles. A business type must include a recognized module to be listed. Activation is a publication decision, not proof that a workflow has passed end-to-end testing. Each business card links to its actual signup ID; module solution pages are separate informational links.",
  sourceFile: "src/app/page.tsx",
});

// dashboard/workorders/analytics — every partner can reach all three with
// just a normal login; the original list also had "pos-list" and
// "designer", but POS isn't in the Service Centre PartnerType's own
// defaultModules and Designer is a Super-Admin-only tool that moved to a
// separate app entirely (see CLAUDE.md) — neither is real content a
// prospective customer needs to see on this page anyway.
const SCREENSHOTS: { name: string; alt: string }[] = [
  { name: "dashboard", alt: "A partner dashboard showing live revenue stat tiles and a workorder overview" },
  { name: "workorders", alt: "The Service Centre workorders list with real filters and lifecycle status chips" },
  { name: "analytics", alt: "The Analytics page's revenue/workorder trend chart and summary cards" },
];

export default async function RootPage({
  searchParams: requestSearchParams,
}: {
  searchParams: Promise<{ type?: string; ref?: string }>;
}) {
  const searchParams = await requestSearchParams;

  const partnerTypes = await listActivePartnerTypes();
  const offerings = buildPublicBusinessCatalog(partnerTypes);
  const socialLinks = await getPublicSocialLinks();

  const locale = (await getLocaleFromCookie());
  const tp = (key: Parameters<typeof tPublic>[1], vars?: Record<string, string | number>) => tPublic(locale, key, vars);

  // Service Centre variant triggers on an explicit ?type=service-centre
  // (e.g. arriving from the pricing/signup business-type chooser), or when
  // Service Centre is the only active business type configured at all --
  // in which case the generic multi-vertical pitch would be misleading.
  const isServiceCentre =
    searchParams.type === "service-centre";
  const faqKeyPairs = isServiceCentre ? [...FAQ_KEYS, ...SERVICE_CENTRE_FAQ_KEYS] : FAQ_KEYS;
  const faqs = faqKeyPairs.map(([qKey, aKey]) => ({ question: tp(qKey), answer: tp(aKey) }));

  // Structured data for both classic search rich results and AI answer
  // engines (GEO) -- SoftwareApplication describes what the product is and
  // links to real pricing, Organization anchors the brand identity, and
  // FAQPage exposes the same Q&A pairs rendered below in a form these
  // engines can extract directly. Every claim here matches copy elsewhere
  // on the page -- no invented stats, ratings, or user counts. Kept in
  // sync with whichever variant (generic vs Service Centre) is actually
  // rendered below.
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description: isServiceCentre
        ? "Service Centre / repair-shop platform: workorder lifecycle tracking, fault/symptom/solution catalogs, inventory-linked GST billing, and public no-login repair tracking, on the same My Biz Flow platform."
        : "Run checkout, service workorders, billing, inventory, and more from one account — mix and match POS, Service Centre, Billing, Clinic, Inventory, and other modules without juggling separate apps.",
      offers: {
        "@type": "Offer",
        url: `${SITE_URL}/pricing${isServiceCentre ? "?type=service-centre" : ""}`,
        priceCurrency: "INR",
        category: "SaaS subscription",
      },
      areaServed: {
        "@type": "Country",
        name: "India",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
  ];

  return (
    <div className="mbf-page min-h-screen w-full bg-bg">
      {/* eslint-disable-next-line react/no-danger */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicHelpBubble />
      <PublicHeader
        links={[
          { href: "#businesses", label: "Business types" },
          { href: "/pricing", label: tp("navPricing") },
          { href: "/track", label: tp("navTrackMyRepair") },
          { href: "/book-appointment", label: tp("navBookAppointment") },
          { href: "/downloads", label: tp("navDownloads") },
          { href: "/help", label: tp("navHelp") },
        ]}
        ctaClassName="mbf-cta-glow"
        locale={locale}
      />

      <section className="px-6 py-20 text-center">
        {isServiceCentre ? (
          <>
            <h1 className="mx-auto max-w-3xl font-display text-4xl font-extrabold text-text sm:text-5xl">
              {tp("heroTitleScLine1")} <span className="mbf-headline-mark">{tp("heroTitleScMark")}</span> {tp("heroTitleScLine2")}
            </h1>
            <p className="mbf-prose mx-auto mt-5 text-lg leading-relaxed text-text-muted">
              {tp("heroBodyServiceCentre")}
            </p>
          </>
        ) : (
          <>
            <h1 className="mx-auto max-w-3xl font-display text-4xl font-extrabold text-text sm:text-5xl">
              {tp("heroTitleGenericLine1")} <span className="mbf-headline-mark">{tp("heroTitleGenericLine2")}</span>
            </h1>
            <p className="mbf-prose mx-auto mt-5 text-lg leading-relaxed text-text-muted">
              {tp("heroBodyGeneric")}
            </p>
          </>
        )}

        {/* Concrete workorder lifecycle, in place of a generic icon badge --
            this is a real product mechanic, not decoration. */}
        {isServiceCentre && <div className="mx-auto mt-8 flex max-w-2xl flex-wrap items-center justify-center gap-x-2 gap-y-3">
          {([tp("stageCreated"), tp("stageInProgress"), tp("stageCompleted"), tp("stageClosed")]).map((stage, i, arr) => (
            <div key={stage} className="flex items-center gap-2">
              <span className="rounded-full border border-border bg-bg-raised px-3 py-1 text-xs font-semibold text-text-muted">
                {stage}
              </span>
              {i < arr.length - 1 && <span className="text-text-muted">→</span>}
            </div>
          ))}
        </div>}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link href={isServiceCentre ? "/signup/service-centre" : "#businesses"} className="btn-accent mbf-cta-glow min-h-11">
            {isServiceCentre ? tp("registerBusiness") : "Find your business workspace"}
          </Link>
          <Link href={isServiceCentre ? "/pricing?type=service-centre" : "/pricing"} className="btn-outline">
            {tp("seePricing")}
          </Link>
        </div>
      </section>

      <section id="businesses" className="scroll-mt-6 border-t border-border px-6 py-12 sm:py-16" aria-labelledby="businesses-title">
        <h2 id="businesses-title" className="font-display text-2xl font-bold text-text sm:text-3xl">Every business, its own workspace</h2>
        <p className="mbf-prose mt-3 mb-8 text-text-muted">Explore all {offerings.length} packages, including Hotel, Rentals, HRMS and Accounting &amp; GST. Read what each includes and register for the packages currently open. Your dashboard, settings and notification choices follow your enabled modules.</p>
        <BusinessOfferingDirectory offerings={offerings} referral={searchParams.ref} />
      </section>

      {isServiceCentre && <section className="border-t border-border px-6 py-16">
          <div className="mx-auto max-w-5xl">
            <p className="text-center text-xs font-semibold uppercase tracking-widest text-accent">
              {isServiceCentre ? tp("spotlightLabelSc") : tp("spotlightLabelGeneric")}
            </p>
            <h2 className="mt-2 text-center font-display text-2xl font-bold text-text">
              {tp("spotlightTitle")}
            </h2>
            <p className="mbf-prose mx-auto mt-2 text-center text-base text-text-muted">
              {tp("spotlightIntro")}
            </p>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {([
                { title: tp("featureLifecycleTitle"), description: tp("featureLifecycleDesc") },
                { title: tp("featureTrackingTitle"), description: tp("featureTrackingDesc") },
                { title: tp("featureBillingTitle"), description: tp("featureBillingDesc") },
                { title: tp("featureSetupTitle"), description: tp("featureSetupDesc") },
              ]).map((f) => (
                <div key={f.title} className="mbf-glass-card p-5">
                  <h3 className="font-display text-base font-bold text-text">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{f.description}</p>
                </div>
              ))}
            </div>
            {!isServiceCentre && (
              <div className="mt-8 text-center">
                <Link href="/signup/service-centre" className="btn-accent mbf-cta-glow">
                  {tp("signUpAsServiceCentre")}
                </Link>
              </div>
            )}
          </div>
        </section>}

      <section className="border-t border-border px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-accent">
            {tp("everyBusinessLabel")}
          </p>
          <h2 className="mt-2 text-center font-display text-2xl font-bold text-text">
            {tp("everyBusinessTitle")}
          </h2>
          <p className="mbf-prose mx-auto mt-2 text-center text-base text-text-muted">
            {tp("everyBusinessIntro")}
          </p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {[
              { title: "1. Choose your business", body: "Compare workflows and available tools on the detailed page for each package." },
              { title: "2. Register and set up", body: "Create your business account and configure the settings relevant to your selected modules." },
              { title: "3. Work from your phone or desktop", body: "Use the web application for daily records, dashboards and reports. Native mobile apps will follow." },
            ].map(step => <div key={step.title} className="mbf-glass-card p-5"><h3 className="font-display text-lg font-bold text-text">{step.title}</h3><p className="mt-2 text-sm text-text-muted">{step.body}</p></div>)}
          </div>
        </div>
      </section>

      {!isServiceCentre && <section className="border-t border-border bg-bg-raised px-6 py-16" aria-labelledby="barcode-title">
        <div className="mx-auto max-w-5xl">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-accent">Retail inventory, without a second system</p>
          <h2 id="barcode-title" className="mt-2 text-center font-display text-2xl font-bold text-text">Create your own barcode series and sell by scan</h2>
          <p className="mbf-prose mx-auto mt-2 text-center text-base text-text-muted">Pro POS businesses can define their own prefix, starting number, barcode type, printed fields, price display and label dimensions. Scan the same label at checkout to find the product and deduct outlet stock.</p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {[{ title: "Your series", body: "Use your own prefix, sequence and number length. Keep GS1 EAN-13 codes when your products already have them." }, { title: "Your label", body: "Choose MRP, offer price, product details and a label size suitable for A4 or thermal printing." }, { title: "Your checkout", body: "A barcode scanner adds the exact available product to the POS cart; stock and invoice records remain connected." }].map((item) => <div key={item.title} className="mbf-glass-card p-5"><h3 className="font-display text-lg font-bold text-text">{item.title}</h3><p className="mt-2 text-sm text-text-muted">{item.body}</p></div>)}
          </div>
          <div className="mt-8 text-center"><Link href="/pricing?type=pos" className="btn-outline">See POS Pro features</Link></div>
        </div>
      </section>}

      <section className="border-t border-border px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center font-display text-2xl font-bold text-text">{tp("seeItInActionTitle")}</h2>
          <p className="mbf-prose mx-auto mt-2 text-center text-base text-text-muted">
            {tp("seeItInActionIntro")}
          </p>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {SCREENSHOTS.map((s) => (
              <div key={s.name} className="mbf-glass-card overflow-hidden bg-bg-sunken">
                <Image
                  src={`/screenshots/${s.name}.png`}
                  alt={s.alt}
                  width={480}
                  height={300}
                  className="h-auto w-full bg-bg-sunken object-cover"
                  loading="lazy"
                  sizes="(min-width: 640px) 33vw, 100vw"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border px-6 py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center font-display text-2xl font-bold text-text">{tp("faqTitle")}</h2>
          <div className="mt-10 space-y-8">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <h3 className="font-display text-base font-bold text-text">{faq.question}</h3>
                <p className="mbf-prose mt-1.5 text-sm leading-relaxed text-text-muted">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-bg-raised px-6 py-16 text-center">
        <h2 className="font-display text-2xl font-bold text-text">{tp("readyTitle")}</h2>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <Link href="/signup" className="btn-accent mbf-cta-glow">
            {tp("registerBusiness")}
          </Link>
          <Link href="/pricing" className="btn-outline">
            {tp("seePricing")}
          </Link>
        </div>
      </section>

      <footer className="flex flex-col items-center gap-3 border-t border-border px-6 py-8 text-center text-xs text-text-muted">
        <PublicSocialLinks links={socialLinks} />
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
          <Link href="/pricing" className="hover:text-text">
            {tp("navPricing")}
          </Link>
          <Link href="/track" className="hover:text-text">
            {tp("navTrackMyRepair")}
          </Link>
          <Link href="/book-appointment" className="hover:text-text">
            {tp("navBookAppointment")}
          </Link>
          <Link href="/downloads" className="hover:text-text">
            {tp("navDownloads")}
          </Link>
          <Link href="/help" className="hover:text-text">
            {tp("navHelp")}
          </Link>
          <Link href="/contact" className="hover:text-text">
            Contact
          </Link>
          <Link href="/terms" className="hover:text-text">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-text">
            Privacy
          </Link>
          <Link href="/design-system" className="hover:text-text">
            Design system reference
          </Link>
        </nav>
      </footer>
    </div>
  );
}
