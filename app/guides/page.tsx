import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "../../components/JsonLd";
import Header from "../../components/Header";
import Footer from "../../components/Footer";
import BlogCard from "../../components/BlogCard";
import blogPosts from "../../data/blog-posts.json";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://simpletuition.com.au";

export const metadata: Metadata = {
  title: "Study & Medicine Guides for Families",
  description:
    "Free guides on ATAR, SACE, UCAT and medicine pathways from Adelaide's top tutors, written for students and parents.",
  alternates: {
    canonical: "/guides",
  },
  openGraph: {
    title: "Study & Medicine Guides for Families | Simple Tuition",
    description:
      "Expert guides on ATAR, UCAT, medicine pathways, and study tips from Adelaide's top tutors.",
    url: `${BASE_URL}/guides`,
    type: "website",
    images: [
      {
        url: "/images/banner.webp",
        width: 1200,
        height: 630,
        alt: "Simple Tuition Guides",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Study & Medicine Guides for Families | Simple Tuition",
    description:
      "Expert guides on ATAR, UCAT, medicine pathways, and study tips from Adelaide's top tutors.",
    images: ["/images/banner.webp"],
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: BASE_URL,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Guides",
      item: `${BASE_URL}/guides`,
    },
  ],
};

const activePosts = blogPosts.filter(
  (post: { active: boolean }) => post.active
);

/**
 * Guide topics, in the order they appear. A topic shows once it has at least one
 * active guide in data/blog-posts.json (matched on `category`), so a new SACE,
 * UCAT, Year 4–10 or interview guide only needs its data entry and article.
 */
const TOPICS: { category: string; heading: string; blurb: string }[] = [
  {
    category: "Medicine",
    heading: "Medicine and dentistry pathways",
    blurb: "ATAR and UCAT requirements, interviews, prerequisites and timelines for getting into medicine.",
  },
  {
    category: "UCAT",
    heading: "UCAT preparation",
    blurb: "How the UCAT works, how it is scored and how to prepare for each subtest.",
  },
  {
    category: "Interviews",
    heading: "Medical interviews",
    blurb: "What MMI and panel interviews look like and how to practise for them.",
  },
  {
    category: "SACE",
    heading: "SACE and ATAR",
    blurb: "Choosing subjects, how SACE scaling and the ATAR work, and studying for Stage 2.",
  },
  {
    category: "Year 4–10",
    heading: "Years 4–10",
    blurb: "Building strong foundations and study habits before senior school.",
  },
  {
    category: "Study",
    heading: "Study skills",
    blurb: "Practical techniques for revision, exams and staying on track.",
  },
];

const topicsWithPosts = TOPICS.map((topic) => ({
  ...topic,
  posts: activePosts.filter((post) => post.category === topic.category),
})).filter((topic) => topic.posts.length > 0);

// Anything filed under a category not listed above still shows, at the end.
const otherPosts = activePosts.filter(
  (post) => !TOPICS.some((topic) => topic.category === post.category)
);

export default function BlogIndexPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema} />

      <div className="min-h-screen bg-canvas">
        <Header />

        <nav
          className="mx-auto w-full max-w-[1200px] px-6 pt-6 sm:px-10"
          aria-label="Breadcrumb"
        >
          <ol className="flex items-center gap-2 text-xs text-slate-600">
            <li>
              <Link href="/" className="hover:text-blue-600">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-slate-700">Guides</li>
          </ol>
        </nav>

        <main id="main-content" className="mx-auto w-full max-w-[1200px] px-6 sm:px-10">
          <section className="py-16 sm:py-20">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-blue-700">
              Guides
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Insights &amp; Guides
            </h1>
            <div className="mt-6 max-w-3xl space-y-4 text-lg leading-relaxed text-slate-600">
              <p>
                Practical advice for Adelaide students and parents, written by
                tutors who have recently been through SACE, the UCAT and
                university admissions themselves.
              </p>
              <p>
                Each guide explains how a part of the system works, what the
                requirements and deadlines are, and what a student can do about
                them at each year level. They are free to read, and you
                don&apos;t need to be a Simple Tuition student to use them.
              </p>
            </div>
          </section>

          {topicsWithPosts.map((topic) => (
            <section
              key={topic.category}
              className="border-t border-slate-100 py-12"
              aria-labelledby={`topic-${topic.category}`}
            >
              <h2
                id={`topic-${topic.category}`}
                className="text-2xl font-semibold text-slate-950"
              >
                {topic.heading}
              </h2>
              <p className="mt-2 text-slate-600">{topic.blurb}</p>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {topic.posts.map((post) => (
                  <BlogCard key={post.slug} {...post} />
                ))}
              </div>
            </section>
          ))}

          {otherPosts.length > 0 ? (
            <section className="border-t border-slate-100 py-12">
              <h2 className="text-2xl font-semibold text-slate-950">More guides</h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {otherPosts.map((post) => (
                  <BlogCard key={post.slug} {...post} />
                ))}
              </div>
            </section>
          ) : null}

          <section className="border-t border-slate-100 py-16">
            <h2 className="text-2xl font-semibold text-slate-950">
              Want help applying this to your situation?
            </h2>
            <p className="mt-3 max-w-2xl text-slate-600">
              Our tutors can help with subject choices, exam preparation and the
              medicine pathway, one-on-one or in small groups.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Link href="/enquire" className="btn btn-lg">
                Enquire now
              </Link>
              <Link href="/programs" className="btn-ghost">
                See our programs
              </Link>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
