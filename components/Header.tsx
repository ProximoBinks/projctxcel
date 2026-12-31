"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  BookOpenText,
  CaretDown,
  ChalkboardTeacher,
  ChartLineUp,
  Timer,
  Desktop,
  Stethoscope,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { useTranslation } from "../i18n/LanguageContext";
import { smoothScrollToElement, smoothScrollToTop } from "../lib/smoothScroll";

// Same programs, icons and links as the homepage service cards, so the
// dropdown and the cards never disagree.
const oneOnOneMenu: readonly { href: string; icon: PhosphorIcon }[] = [
  { href: "/programs/accelerate", icon: ChartLineUp },
  { href: "/programs/sace", icon: BookOpenText },
  { href: "/programs/medicine", icon: Stethoscope },
];
const groupMenu: readonly { href: string; icon: PhosphorIcon }[] = [
  { href: "/programs/classes", icon: ChalkboardTeacher },
  { href: "/programs/ucat", icon: Desktop },
  { href: "/programs/classes#crash-courses", icon: Timer },
];

export default function Header() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const { lang, toggleLang, t, tArray } = useTranslation();
  const oneOnOneTitles = tArray<{ title: string }>("services.items");
  const groupTitles = tArray<{ title: string }>("services.groupItems");

  const renderServiceGroup = (
    heading: string,
    items: readonly { href: string; icon: PhosphorIcon }[],
    titles: { title: string }[],
  ) => (
    <div>
      <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
        {heading}
      </p>
      <ul className="flex flex-col gap-0.5">
        {items.map(({ href, icon: ItemIcon }, index) => (
          <li key={href}>
            <Link
              href={href}
              className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:bg-slate-50"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F0FF] text-[#2455C2]">
                <ItemIcon aria-hidden="true" size={20} weight="duotone" />
              </span>
              {titles[index]?.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [navCompact, setNavCompact] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // The bar is up to 28px shorter when compact, and browsers shift the scroll
      // position to match. With one threshold it flips back and forth, so the gap
      // between these two has to stay larger than that.
      setNavCompact((compact) => window.scrollY > (compact ? 8 : 40));
    };
    // Check once on mount too. If the header mounts with the page already
    // scrolled (a hot reload, or a remount without a scroll event), it would
    // otherwise stay clear over the content until the next scroll.
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Scroll handler for homepage sections
  const createScrollHandler = (id: string) => (event: React.MouseEvent) => {
    if (!isHomePage) return; // Let normal navigation happen on subpages
    event.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      smoothScrollToElement(element);
    }
  };

  // On the homepage the logo glides back to the top instead of re-navigating.
  // Drop any section hash so a refresh doesn't jump back down.
  const handleLogoClick = (event: React.MouseEvent) => {
    if (!isHomePage || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    history.replaceState(null, "", window.location.pathname + window.location.search);
    smoothScrollToTop();
  };

  // Get the correct href based on whether we're on homepage or subpage
  const getNavHref = (section: string) => {
    return isHomePage ? `#${section}` : `/#${section}`;
  };

  const navLinkClass =
    "rounded-full px-[calc(20*var(--u))] py-[calc(10*var(--u))] transition hover:bg-white hover:text-slate-900 hover:shadow-sm";

  // At the top of the homepage the bar is clear, so the hero film shows behind it.
  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        navCompact
          ? "border-b border-slate-200/70 bg-canvas/85 backdrop-blur-md"
          : `border-b border-transparent ${isHomePage ? "" : "bg-canvas"}`
      }`}
    >
      {/* From `xl`: three columns with equal 1fr sides, so the auto-width nav
          column lands dead centre on the page while still reserving its own
          space — the logo and actions cannot slide underneath it the way they
          could when the nav was absolutely positioned. Below `xl` the nav is
          hidden, so a plain flex row pins the logo left and the actions right. */}
      <div
        className={`flex w-full items-center justify-between gap-4 px-6 transition-[padding-block] duration-300 sm:px-10 lg:px-(--page-gutter) xl:grid xl:grid-cols-[1fr_auto_1fr] ${
          navCompact ? "py-4 lg:py-[calc(16*var(--u))]" : "py-6 lg:py-[calc(24*var(--u))]"
        }`}
      >
        {/* From `lg` the logo lines up with the homepage headline. The 3px
            matches the blank space beside the headline's first letter. */}
        <Link
          href="/"
          onClick={handleLogoClick}
          className="justify-self-start lg:ml-[3px]"
        >
          <Image
            src="/images/simple-text-black.svg"
            alt="Simple Tuition"
            width={116}
            height={68}
            priority
            className={`w-auto max-w-full transition-all duration-300 ${
              navCompact
                ? "h-9 sm:h-14 lg:h-[calc(56*var(--u))]"
                : "h-10 sm:h-[68px] lg:h-[calc(68*var(--u))]"
            }`}
          />
        </Link>
        <nav className="hidden items-center gap-1 rounded-full bg-slate-50/90 p-[calc(6*var(--u))] text-[max(0.875rem,calc(16*var(--u)))] text-slate-600 ring-1 ring-slate-200/60 xl:flex">
          {/* Hover or keyboard focus opens the programs menu. The panel's top
              padding bridges the gap below the pill, so the pointer can travel
              down into it without the menu closing. Clicking "Services" still
              goes to the services section. */}
          <div className="group relative">
            <Link
              href={getNavHref("services")}
              className={`${navLinkClass} inline-flex items-center gap-1.5 group-hover:bg-white group-hover:text-slate-900 group-hover:shadow-sm`}
              onClick={isHomePage ? createScrollHandler("services") : undefined}
              aria-haspopup="true"
            >
              {t("nav.services")}
              <CaretDown
                aria-hidden="true"
                size={14}
                weight="bold"
                className="transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180"
              />
            </Link>
            <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 translate-y-1 pt-3 opacity-0 transition duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
              <div className="grid w-[600px] grid-cols-2 gap-4 rounded-3xl bg-white p-4 shadow-xl ring-1 ring-slate-200/70">
                {renderServiceGroup(t("nav.oneOnOne"), oneOnOneMenu, oneOnOneTitles)}
                {renderServiceGroup(t("nav.smallGroup"), groupMenu, groupTitles)}
              </div>
            </div>
          </div>
          <Link
            href={getNavHref("tutors")}
            className={navLinkClass}
            onClick={isHomePage ? createScrollHandler("tutors") : undefined}
          >
            {t("nav.tutors")}
          </Link>
          <Link
            href={getNavHref("testimonials")}
            className={navLinkClass}
            onClick={isHomePage ? createScrollHandler("testimonials") : undefined}
          >
            {t("nav.testimonials")}
          </Link>
          <Link
            href={getNavHref("how-it-works")}
            className={navLinkClass}
            onClick={isHomePage ? createScrollHandler("how-it-works") : undefined}
          >
            {t("nav.howItWorks")}
          </Link>
          <Link href="/guides" className={navLinkClass}>
            {t("nav.blog")}
          </Link>
        </nav>
        {/* Both action clusters share the third column so the grid keeps exactly
            three children at every breakpoint. `shrink-0` keeps the mobile
            buttons at full width on the narrowest phones; the logo gives way. */}
        <div className="flex shrink-0 items-center justify-self-end">
          <div className="hidden items-center gap-3 xl:flex">
            {/* nowrap: CJK can break between any two characters, so on a
                tight laptop-width header "中文" otherwise stacks in two. */}
            <button
              type="button"
              onClick={toggleLang}
              className="whitespace-nowrap rounded-full border border-slate-200 px-[calc(16*var(--u))] py-[calc(14*var(--u))] text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
              {lang === "en" ? "中文" : "EN"}
            </button>
            <Link
              href="/student/login"
              className="rounded-full border border-slate-200 px-[calc(24*var(--u))] py-[calc(12*var(--u))] text-[max(0.875rem,calc(16*var(--u)))] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Login
            </Link>
            <Link
              href={getNavHref("enquire")}
              className="btn btn-lg px-[calc(28*var(--u))] py-[calc(12*var(--u))] text-[max(0.875rem,calc(16*var(--u)))]"
              onClick={isHomePage ? createScrollHandler("enquire") : undefined}
            >
              {t("nav.enquire")}
            </Link>
          </div>
          {/* Phones + tablets (incl. iPad Pro portrait): Language toggle + Login + Hamburger menu */}
          <div className="flex items-center gap-3 xl:hidden">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-blue-300 hover:text-blue-600"
            >
              {lang === "en" ? "中文" : "EN"}
            </button>
            <Link
              href="/student/login"
              className="rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-blue-300 hover:text-blue-600"
            >
              Login
            </Link>
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white/80 p-2.5 text-slate-600 shadow-sm transition hover:text-slate-900"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6">
                <path
                  d="M3 6.5h18M3 12h18M3 17.5h18"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
      {menuOpen ? (
        <div className="border-t border-slate-100 bg-canvas xl:hidden">
          <div className="flex w-full flex-col gap-4 px-6 py-6 text-base text-slate-700 sm:px-10 lg:px-(--page-gutter)">
            <Link
              href={getNavHref("services")}
              onClick={(event) => {
                if (isHomePage) {
                  createScrollHandler("services")(event);
                }
                setMenuOpen(false);
              }}
            >
              {t("nav.services")}
            </Link>
            <Link
              href={getNavHref("tutors")}
              onClick={(event) => {
                if (isHomePage) {
                  createScrollHandler("tutors")(event);
                }
                setMenuOpen(false);
              }}
            >
              {t("nav.tutors")}
            </Link>
            <Link
              href={getNavHref("testimonials")}
              onClick={(event) => {
                if (isHomePage) {
                  createScrollHandler("testimonials")(event);
                }
                setMenuOpen(false);
              }}
            >
              {t("nav.testimonials")}
            </Link>
            <Link
              href={getNavHref("how-it-works")}
              onClick={(event) => {
                if (isHomePage) {
                  createScrollHandler("how-it-works")(event);
                }
                setMenuOpen(false);
              }}
            >
              {t("nav.howItWorks")}
            </Link>
            <Link href="/guides" onClick={() => setMenuOpen(false)}>
              {t("nav.blog")}
            </Link>
            {/* Language and Login live in the bar above, so the menu ends on
                the one action it adds: a compact Enquire pill, left-aligned
                with the links. */}
            <Link
              href={getNavHref("enquire")}
              className="btn w-fit px-7"
              onClick={(event) => {
                if (isHomePage) {
                  createScrollHandler("enquire")(event);
                }
                setMenuOpen(false);
              }}
            >
              {t("nav.enquire")}
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
