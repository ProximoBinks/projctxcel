import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "../styles/globals.css";
import Providers from "./providers";
import Analytics from "../components/Analytics";
import { metaPixelStub } from "../lib/analytics";
import { JsonLd } from "../components/JsonLd";
import { SITE_URL } from "../lib/site";

const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
  // Optical sizing, as the old Google Fonts import had: large headlines get
  // Inter's tighter display cut.
  axes: ["opsz"],
});

// Phone browsers colour the strip around the page to match it (`--color-canvas`).
export const viewport: Viewport = { themeColor: "#f5f5f7" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Simple Tuition | Top 1% ATAR & UCAT Tutors in Adelaide",
    template: "%s | Simple Tuition",
  },
  description:
    "Private tuition in Adelaide from top 1% ATAR achievers. SACE, UCAT, and medicine prep for Year 4-12 students. Enquire today and we respond within 1 business day.",
  keywords: [
    "adelaide tutors",
    "tuition in adelaide",
    "adelaide tuition",
    "private tutors adelaide",
    "sace tutors adelaide",
    "ucat tutors adelaide",
  ],
  icons: [
    { rel: "icon", url: "/favicon.ico" },
    { rel: "icon", url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    { rel: "icon", url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    { rel: "apple-touch-icon", url: "/apple-touch-icon.png", sizes: "180x180" },
  ],
  manifest: "/site.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_AU",
    siteName: "Simple Tuition",
    title: "Simple Tuition | Top 1% ATAR & UCAT Tutors in Adelaide",
    description:
      "Private tuition in Adelaide from top 1% ATAR achievers. SACE, UCAT, and medicine prep for Year 4-12 students.",
    url: SITE_URL,
    images: [
      {
        url: "/images/banner.webp",
        width: 1200,
        height: 630,
        alt: "Simple Tuition — Private tutoring from top 1% ATAR achievers in Adelaide",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Simple Tuition | Top 1% ATAR & UCAT Tutors in Adelaide",
    description:
      "Private tuition in Adelaide from top 1% ATAR achievers. SACE, UCAT, and medicine prep for Year 4-12 students.",
    images: ["/images/banner.webp"],
  },
  // No site-wide canonical or robots here: every page that inherited them
  // (auth pages, the 404) pointed its canonical at the homepage. Pages set
  // their own canonical; pages are indexable by default; private sections set
  // noindex in their own layout.
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: "Simple Tuition",
  url: SITE_URL,
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  "@id": `${SITE_URL}/#organization`,
  name: "Simple Tuition",
  url: SITE_URL,
  logo: `${SITE_URL}/images/logo.png`,
  description:
    "Private tuition in Adelaide from top 1% ATAR achievers for Year 4-12 students. SACE, UCAT, and medicine interview preparation.",
  email: "admin@simpletuition.com.au",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    email: "admin@simpletuition.com.au",
    url: `${SITE_URL}/enquire`,
    areaServed: "AU",
    availableLanguage: "English",
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Adelaide",
    addressRegion: "SA",
    addressCountry: "AU",
  },
  knowsAbout: ["SACE", "ATAR", "UCAT", "Medicine and dentistry interviews", "Year 4–10 tutoring"],
  sameAs: [
    "https://www.facebook.com/simpletuition.au",
    "https://www.instagram.com/simpletuition.com.au/",
    "https://www.tiktok.com/@simpletuition.au",
  ],
  areaServed: {
    "@type": "City",
    name: "Adelaide",
    containedInPlace: {
      "@type": "State",
      name: "South Australia",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <meta
          name="facebook-domain-verification"
          content="obbe5dhql5e10pzaqcpo4xmks3ym6q"
        />
        <JsonLd data={websiteSchema} />
        <JsonLd data={organizationSchema} />
        {/* Meta Pixel: a few hundred bytes inline so `fbq` exists at once and
            queues events; <Analytics /> fetches the 100 KB library after the
            page is up. */}
        {META_PIXEL_ID ? (
          <script dangerouslySetInnerHTML={{ __html: metaPixelStub(META_PIXEL_ID) }} />
        ) : null}
        {META_PIXEL_ID ? (
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              alt=""
              src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            />
          </noscript>
        ) : null}
      </head>
      <body className={`${inter.variable} bg-canvas font-sans text-slate-950 antialiased`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-slate-950 focus:shadow-lg focus:outline-2 focus:outline-blue-700"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
