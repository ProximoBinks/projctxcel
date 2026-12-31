import type { Metadata } from "next";
import Link from "next/link";
import Header from "../components/Header";
import Footer from "../components/Footer";

// No robots field: Next.js adds a single `noindex` to every not-found
// response on its own, and the root layout no longer sets `index, follow`.
export const metadata: Metadata = {
  title: "Page Not Found",
  description: "This page doesn't exist. Browse Simple Tuition's programs and guides instead.",
};

const links = [
  { href: "/", label: "Home" },
  { href: "/programs/sace", label: "SACE Program" },
  { href: "/programs/medicine", label: "Medicine Pathway" },
  { href: "/guides", label: "Guides" },
  { href: "/enquire", label: "Enquire" },
];

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Header />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-6 py-24 sm:px-10">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-blue-700">404</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-slate-600">
          The link may be out of date, or the page may have moved. Try one of these instead.
        </p>
        <ul className="mt-8 flex flex-wrap gap-3">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="inline-flex rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:border-blue-700 hover:text-blue-700"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
