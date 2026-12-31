import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "../../components/JsonLd";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { SITE_URL } from "../../lib/site";

const TITLE = "Tutoring Programs in Adelaide";
const DESCRIPTION =
  "Every Simple Tuition program in one place: Year 4–10 tutoring, SACE, medicine pathway and UCAT preparation, plus small group classes and crash courses in Adelaide.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/programs" },
  openGraph: {
    title: `${TITLE} | Simple Tuition`,
    description: DESCRIPTION,
    url: `${SITE_URL}/programs`,
    type: "website",
    images: [{ url: "/images/banner.webp", width: 1200, height: 630, alt: "Simple Tuition programs" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | Simple Tuition`,
    description: DESCRIPTION,
    images: ["/images/banner.webp"],
  },
};

// Copy is each program page's own summary, so the hub never promises more than
// the page it links to.
type Program = { href: string; name: string; summary: string };

const groups: { heading: string; programs: Program[] }[] = [
  {
    heading: "One-on-one tutoring",
    programs: [
      {
        href: "/programs/accelerate",
        name: "Year 4–10 Acceleration",
        summary:
          "Personalised tuition for Year 4–10 students. Build confidence in maths, science and English with top-achieving tutors.",
      },
      {
        href: "/programs/sace",
        name: "SACE Program",
        summary:
          "Targeted support for Year 11–12 students across SACE subjects, including Maths Methods, Chemistry, Physics and English.",
      },
      {
        href: "/programs/medicine",
        name: "Medicine Pathway",
        summary:
          "UCAT preparation, interview coaching and private tuition from tutors who are current medical students.",
      },
    ],
  },
  {
    heading: "Small group programs",
    programs: [
      {
        href: "/programs/classes",
        name: "Subject Classes + Crash Courses",
        summary:
          "Small group SACE subject classes and intensive crash courses with structured lessons.",
      },
      {
        href: "/programs/ucat",
        name: "Meducate UCAT Program",
        summary: "Weekly small group UCAT classes covering every subtest, with proven strategies.",
      },
    ],
  },
];

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    { "@type": "ListItem", position: 2, name: "Programs", item: `${SITE_URL}/programs` },
  ],
};

const itemListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Simple Tuition programs",
  itemListElement: groups
    .flatMap((group) => group.programs)
    .map((program, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: program.name,
      url: `${SITE_URL}${program.href}`,
    })),
};

export default function ProgramsPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={itemListSchema} />

      <div className="min-h-screen bg-canvas">
        <Header />

        <nav className="mx-auto w-full max-w-[1200px] px-6 pt-6 sm:px-10" aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-xs text-slate-600">
            <li>
              <Link href="/" className="hover:text-blue-600">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-slate-700">Programs</li>
          </ol>
        </nav>

        <main id="main-content" className="mx-auto w-full max-w-[1200px] px-6 sm:px-10">
          <section className="py-16 sm:py-20">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-blue-700">Programs</p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Tutoring programs in Adelaide
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-slate-600">
              From primary school foundations to medical school admissions. Choose one-on-one
              tutoring matched to your goals, or join a small group class.
            </p>
          </section>

          {groups.map((group) => (
            <section key={group.heading} className="border-t border-slate-100 py-12">
              <h2 className="text-2xl font-semibold text-slate-950">{group.heading}</h2>
              <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {group.programs.map((program) => (
                  <li key={program.href}>
                    <Link
                      href={program.href}
                      className="group block h-full rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm transition hover:shadow-md"
                    >
                      <h3 className="text-lg font-semibold text-slate-950 transition-colors group-hover:text-blue-700">
                        {program.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{program.summary}</p>
                      <p className="mt-4 text-sm font-semibold text-blue-700">Learn more →</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <section className="border-t border-slate-100 py-16 text-center">
            <h2 className="text-2xl font-semibold text-slate-950">Not sure which program fits?</h2>
            <p className="mx-auto mt-3 max-w-xl text-slate-600">
              Tell us about your goals and we&apos;ll recommend the right program and tutor.
            </p>
            <div className="mt-6 flex justify-center">
              <Link href="/enquire" className="btn btn-lg">
                Enquire now
              </Link>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
