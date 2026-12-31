"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import MotionInView from "../components/MotionInView";
import Section from "../components/Section";
import TutorCard from "../components/TutorCard";
import EnquiryForm from "../components/EnquiryForm";
import Icon from "../components/Icon";
import Header from "../components/Header";
import {
  ChalkboardIcon,
  GrowthChartIcon,
  MonitorIcon,
  OpenBookIcon,
  StethoscopeIcon,
} from "../components/ProgramIcons";
import {
  HeroCareerProvider,
  HeroFilms,
  HeroFilmStart,
  useHeroCareer,
} from "../components/HeroCareers";
import SectionRail from "../components/SectionRail";
import PhotoTextWrap from "../components/PhotoTextWrap";
import Footer from "../components/Footer";
import {
  type CSSProperties,
  type MouseEvent,
  useCallback,
  useEffect,
} from "react";
import tutorsData from "../data/tutors.json";
import testimonialsData from "../data/testimonials.json";
import { useTranslation } from "../i18n/LanguageContext";
import { keepLastWordsTogether } from "../lib/typography";
import { runAfterSmoothScroll, smoothScrollToElement } from "../lib/smoothScroll";
import { whenIdle } from "../lib/whenIdle";

type ProgramIcon = ComponentType<SVGProps<SVGSVGElement>>;

const serviceIcons: readonly ProgramIcon[] = [
  GrowthChartIcon,
  OpenBookIcon,
  StethoscopeIcon,
];
const serviceLinks = ["/programs/accelerate", "/programs/sace", "/programs/medicine"];
// Cards with a still from the hero films use it in place of the line icon.
const serviceImages: readonly (string | null)[] = [
  "/images/programs/pen-ruler-clean.jpg",
  "/images/programs/books-dimetric-v7.jpg",
  "/images/programs/stethoscope.jpg",
];
// Cards whose copy wraps along the photo's outline instead of stopping at a
// fixed width. Each entry is the object's left edge in its image, as a share of
// the image width, in equal bands from top to bottom (1 = nothing in that band).
// Measured from the image itself, so re-measure if the image changes.
const serviceImageOutlines: readonly (readonly number[] | null)[] = [
  null,
  [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.7931, 0.6556, 0.3458, 0.2014, 0.2014, 0.2, 0.2014, 0.2014, 0.2014, 0.2014, 0.2014, 0.2014, 0.2014, 0.2, 0.2, 0.2014, 0.2, 0.2, 0.2, 0.2, 0.2014, 0.2, 0.2014, 0.2014, 0.2, 0.2014, 0.2014, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.1194, 0.1069, 0.1069, 0.1083, 0.1319, 0.1639, 0.1903, 0.2236], // books-dimetric-v7.jpg
  null,
];
// Photo frame classes that replace the default half-card width. On phones half
// the width left the stethoscope short with a gap between it and the title, so
// there it gets a wider frame pinned just under the title and shaped like the
// image, small enough to clear the copy. From `sm` up it is the usual half card.
const serviceImageWidths: readonly (string | undefined)[] = [
  undefined,
  undefined,
  "w-[58%] max-sm:bottom-auto max-sm:aspect-[720/609] sm:w-1/2",
];
// Per-card position tweaks for objects that sit better a little off the corner.
// Use margins, not transforms: a transform here would isolate the photo and
// stop `mix-blend-multiply` hiding its white background.
// Extra classes on each card's copy. The SACE copy is held to a narrower column
// on phones so it always breaks into the same five lines (with "11–12" and "on
// maximising" kept together in the copy), instead of running its first line over
// the books on wider phones.
const serviceCopyClasses: readonly string[] = ["", "max-sm:max-w-[15em]", ""];
const serviceImageNudges: readonly string[] = ["sm:mr-4", "", "max-sm:-mr-3"];
const groupIcons: readonly ProgramIcon[] = [
  ChalkboardIcon,
  MonitorIcon,
  ChalkboardIcon,
];
// The Interview Crash Course card is put away for now. To bring it back, move its
// text out of `services.savedGroupItems` in both translations, and use
// ConversationIcon, "/interview", "/images/programs/chairs-v2.jpg", an image width
// of "40%" and a text width of "76%" here, plus ChatsCircle in Header's groupMenu.
const groupLinks = ["/programs/classes", "/programs/ucat", "/programs/classes#crash-courses"];
const groupImages: readonly (string | null)[] = [
  "/images/programs/whiteboard-v9.jpg",
  "/images/programs/computer-v6.jpg",
  "/images/programs/stairs-v2.jpg",
];
// Small group cards whose copy wraps along the photo's outline (see serviceImageOutlines),
// and photo widths for cards that need a bigger object than the default half card.
const groupImageOutlines: readonly (readonly number[] | null)[] = [null, null, null];
const groupImageWidths: readonly (string | undefined)[] = [undefined, undefined, undefined];
// Copy column width for cards laid out as two columns: text on the left running
// down, the object filling the right. Falls back to the usual 66% column.
const groupTextWidths: readonly (string | undefined)[] = [undefined, undefined, undefined];
// Cards whose object sits centred in the space beside the copy (see ProgramCardSidePhoto).
// `copy` is the width of the copy's longest line in em, which also sets where the
// lines break, so re-measure it if the copy changes. `max` is the object's largest
// width in px, and `shift` moves it right of centre, in px. `left` and `right` are the edges to centre by, as shares of the image's
// width: the whole whiteboard, but only the screen of the monitor, which leaves
// its keyboard to run under the copy's last line. `phoneCopy` is a narrower copy
// width for phones only (below `sm`), and `desktopCopy` one from `lg` up (the
// Subject Classes copy is four lines on desktop; that holds from 12em to 12.4em).
// `phoneCopy` makes the UCAT and crash course copy each break
// into five lines there (the crash course column holds from 11.8em to 12.6em).
const groupSidePhotos: readonly (SidePhoto | null)[] = [
  { copy: 10.4, desktopCopy: 12.2, left: 0.043, right: 0.956, max: 146, shift: 6, phone: { end: 10.17, obj: [0.043, 0.96], dx: -20 } },
  { copy: 13.6, phoneCopy: 13, desktopDy: 8, left: 0.163, right: 0.93, max: 112, phone: { end: 12.8, obj: [0.043, 0.94], dx: -8, dy: 8 } },
  { copy: 13.1, phoneCopy: 12.2, left: 0.049, right: 0.951, max: 112, phone: { end: 11.93, obj: [0.039, 0.961], dx: -12, scale: 0.85 } },
];
// Phones: every object is the same width, with their right edges lined up the
// same distance from the card edge. `phone.end` is where the copy's longest line
// ends, in em (re-measure if the copy changes), and `phone.obj` the object's left
// and right edges in its image. The card with the longest copy sets the shared
// width: the room beside that copy, less a gap and the edge margin.
const groupPhoneTextMax = Math.max(...groupSidePhotos.map((photo) => photo?.phone?.end ?? 0));
// Objects that sit just under the title (like the stethoscope) rather than on the card's bottom edge.
const groupImageTop: readonly boolean[] = [false, false, false];
// Extra nudges (margins only, see serviceImageNudges) and text clearance per card.
const groupImageNudges: readonly string[] = ["", "", ""];
const groupImageGaps: readonly (number | undefined)[] = [undefined, undefined, undefined];

// A large line-art icon tucked into the card's bottom-right corner and cropped
// by the card edge. It sits behind the text and grows and tilts slightly as
// the card lifts on hover.
// A grainy 3D object in the hero's style, filling the space below the title in
// the card's bottom-right corner. The frame starts under the title and runs to
// the card's bottom edge, and the image is fitted inside it, so it can never
// rise beside the title however wide the card gets. `mix-blend-multiply` drops
// the still's white background into the card colour, so only the object shows.
function ProgramCardPhoto({
  src,
  nudge = "",
  width = "50%",
  widthClass,
  top = false,
}: {
  src: string;
  nudge?: string;
  width?: string;
  /** Tailwind width classes, used in place of `width` when the width changes by breakpoint. */
  widthClass?: string;
  /** Anchor the object to the top of its box, just under the title, instead of the card's bottom edge. */
  top?: boolean;
}) {
  return (
    <div
      className={`pointer-events-none absolute -bottom-6 -right-6 top-0 sm:-bottom-7 sm:-right-8 ${widthClass ?? ""} ${nudge}`}
      style={widthClass ? undefined : { width }}
    >
      <Image
        src={src}
        alt=""
        fill
        sizes="(min-width: 1024px) 300px, 70vw"
        className={`object-contain ${top ? "object-right-top" : "object-right-bottom"} mix-blend-multiply transition duration-500 ease-out group-hover:scale-[1.04]`}
      />
    </div>
  );
}

type SidePhoto = {
  copy: number;
  phoneCopy?: number;
  /** Copy width from `lg` (desktop) up, when it differs from `copy`. */
  desktopCopy?: number;
  /** Desktop (`lg` up) only: nudges the object down in px (negative = up). */
  desktopDy?: number;
  left: number;
  right: number;
  max: number;
  shift?: number;
  /**
   * Phones only (below `sm`). `dx`/`dy` nudge the object in px (negative = left/up),
   * and `scale` shrinks it about its centre (1 = the shared width, used for the stairs,
   * which are taller than they are wide).
   */
  phone?: { end: number; obj: readonly [number, number]; dx?: number; dy?: number; scale?: number };
};

// The copy column width (and so where the side photo starts) as CSS variables,
// with the phone value falling back to the usual one.
function sidePhotoCopyVars({ copy, phoneCopy, desktopCopy }: SidePhoto): CSSProperties {
  return {
    "--copy": `${copy}em`,
    "--copy-phone": `${phoneCopy ?? copy}em`,
    "--copy-lg": `${desktopCopy ?? copy}em`,
  } as CSSProperties;
}

// An object centred between the copy and the card's edge, so the space either
// side of it matches at every card width. Cards too narrow for the two side by
// side have it in the corner below the copy.
function ProgramCardSidePhoto({
  src,
  left,
  right,
  max,
  shift = 0,
  textMax,
  ...rest
}: SidePhoto & { src: string; textMax: number }) {
  const width = 100 / (right - left);
  const phone = rest.phone;
  // Phones: the object's width, shared by every card (the space beside the
  // longest copy, up to 150px), and where its image sits so the object fills it.
  const [objL, objR] = phone?.obj ?? [left, right];
  const phoneScale = phone?.scale ?? 1;
  const phoneImgW = (100 / (objR - objL)) * phoneScale;
  const vars = {
    ...sidePhotoCopyVars({ left, right, max, shift, ...rest }),
    "--obj-w": `min(150px, calc(100% + 1.5rem - var(--edge) - ${textMax}em - var(--gap)))`,
    "--gap": "14px",
    "--edge": "12px",
    "--box-max": `${max}px`,
    "--box-shift": `${shift}px`,
    "--desktop-dy": `${rest.desktopDy ?? 0}px`,
    "--img-w": `${width}%`,
    "--img-l": `${-left * width}%`,
    "--img-w-phone": `${phoneImgW}%`,
    "--phone-dx": `${phone?.dx ?? 0}px`,
    "--phone-dy": `${phone?.dy ?? 0}px`,
    "--img-l-phone": `${-objL * phoneImgW + (1 - phoneScale) * 50}%`,
  } as CSSProperties;
  return (
    <div
      className={`pointer-events-none absolute -bottom-6 left-(--copy) lg:left-(--copy-lg) -right-6 top-0 flex items-center justify-center pb-6 sm:-bottom-7 sm:-right-7 @max-[14rem]:left-1/3 @max-[14rem]:items-end @max-[14rem]:pb-7 ${
        phone ? "max-sm:left-auto max-sm:right-[calc(var(--edge)-1.5rem)] max-sm:w-(--obj-w)" : "max-sm:left-(--copy-phone)"
      }`}
      style={vars}
    >
      <div
        className={`relative left-(--box-shift) lg:top-(--desktop-dy) aspect-[1.2] w-[76%] max-w-(--box-max) ${
          phone ? "max-sm:left-(--phone-dx) max-sm:top-(--phone-dy) max-sm:w-full max-sm:max-w-none" : ""
        }`}
      >
        <Image
          src={src}
          alt=""
          width={720}
          height={668}
          sizes="170px"
          className={`absolute left-(--img-l) top-1/2 h-auto w-(--img-w) max-w-none -translate-y-1/2 mix-blend-multiply transition duration-500 ease-out group-hover:scale-[1.04] ${
            phone ? "max-sm:left-(--img-l-phone) max-sm:w-(--img-w-phone)" : ""
          }`}
        />
      </div>
    </div>
  );
}

function ProgramCardBackdrop({ icon: IconGraphic }: { icon: ProgramIcon }) {
  return (
    <IconGraphic
      className="pointer-events-none absolute -bottom-10 -right-8 h-44 w-44 text-[#2455C2] opacity-[0.17] transition duration-500 ease-out group-hover:-rotate-6 group-hover:scale-110 sm:h-48 sm:w-48"
    />
  );
}

/**
 * The career word in the headline, cycling on a timer.
 *
 * The word leads the headline's last line, so its width is free to change: the
 * line re-centres on each swap below `lg`, while the word is faded out. From
 * `lg` the headline is left-aligned. The outgoing word slides left
 * while the incoming word enters from the right.
 */
function RotatingCareer({
  words,
}: {
  words: string[];
}) {
  const { index, visible } = useHeroCareer();

  if (words.length === 0) return null;

  const current = words[index % words.length];

  return (
    <span className="relative -mx-[0.08em] inline-grid overflow-visible px-[0.08em] pb-[0.22em] align-baseline leading-[1.15]">
      {/* Read once by screen readers; the animated copy is hidden from them so
          the rotation is never announced repeatedly. */}
      <span className="sr-only">{words[0]}</span>
      <span
        aria-hidden="true"
        className={`gradient-text animate-none bg-[linear-gradient(135deg,#05086d,#1232c3)] bg-size-[100%_100%] col-start-1 row-start-1 whitespace-nowrap transition duration-300 ease-out motion-reduce:transition-none ${
          visible ? "translate-x-0 opacity-100 blur-0" : "-translate-x-3 opacity-0 blur-sm"
        }`}
      >
        {current}
      </span>
    </span>
  );
}



/**
 * A programs-card subtitle that sits on two lines below `lg` and one line on
 * desktop. Must render inside an `@container`: sizes are fractions of its width.
 *
 * The "\n" in the copy is the break from `sm` to `lg`, where each line is its
 * own unbreakable block. On phones the lines run together and balance into
 * two; from `lg` up they run together on a single unbreakable line. Each fit
 * is the widest line in em (Inter, with a little slack) for that layout, so
 * the text keeps its normal size (16px phones, 18px up) and only shrinks when
 * that line wouldn't otherwise fit the card. Copy without a "\n" (zh) wraps
 * normally.
 */
function TwoLineSubtitle({
  text,
  phoneFitEm,
  wideFitEm,
  desktopFitEm,
  className,
}: {
  text: string;
  phoneFitEm: number;
  wideFitEm: number;
  desktopFitEm: number;
  className: string;
}) {
  const lines = text.split("\n");
  if (lines.length === 1) {
    return <p className={`${className} text-base sm:text-lg`}>{text}</p>;
  }
  return (
    <p
      className={`${className} text-[length:min(1rem,calc(100cqw/var(--phone-fit)))] text-balance sm:text-[length:min(1.125rem,calc(100cqw/var(--wide-fit)))] lg:max-w-none lg:whitespace-nowrap lg:text-[length:min(1.125rem,calc(100cqw/var(--desktop-fit)))]`}
      style={
        {
          "--phone-fit": phoneFitEm,
          "--wide-fit": wideFitEm,
          "--desktop-fit": desktopFitEm,
        } as CSSProperties
      }
    >
      {lines.map((line, index) => (
        <span key={line} className="sm:block sm:whitespace-nowrap lg:inline">
          {index > 0 ? " " : null}
          {line}
        </span>
      ))}
    </p>
  );
}

export default function HomePage() {
  const { t, tArray } = useTranslation();

  const services = tArray<{ title: string; copy: string }>("services.items");
  const groupPrograms = tArray<{ title: string; copy: string }>("services.groupItems");
  const howItWorksSteps = tArray<{ step: string; title: string; copy: string }>("howItWorks.steps");

  const tutors = tutorsData
    .filter((tutor) => tutor.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const testimonialsRowOne = (testimonialsData.rowOne ?? []).filter(
    (testimonial) => testimonial.active,
  );
  const testimonialsRowTwo = (testimonialsData.rowTwo ?? []).filter(
    (testimonial) => testimonial.active,
  );
  const testimonialsRowOneLoop = [
    ...testimonialsRowOne,
    ...testimonialsRowOne,
  ];
  const testimonialsRowTwoLoop = [
    ...testimonialsRowTwo,
    ...testimonialsRowTwo,
  ];
  // Scale each row's loop time with its card count, so both rows glide at the
  // same steady pace however many reviews they hold (about 33px a second).
  const TESTIMONIAL_SECONDS_PER_CARD = 10.5;
  const rowOneDuration = `${testimonialsRowOne.length * TESTIMONIAL_SECONDS_PER_CARD}s`;
  const rowTwoDuration = `${testimonialsRowTwo.length * TESTIMONIAL_SECONDS_PER_CARD}s`;

  const translatedTestimonialsRow1 = tArray<{ quote: string; context: string }>("testimonials.row1");
  const translatedTestimonialsRow2 = tArray<{ quote: string; context: string }>("testimonials.row2");

  const careers = tArray<string>("hero.careers");
  const subtitleLines = t("hero.subtitle").split("\n");

  const scrollToId = useCallback((id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    smoothScrollToElement(target);
    history.replaceState(null, "", `#${id}`);
  }, []);
  const createScrollHandler = useCallback(
    (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      scrollToId(id);
    },
    [scrollToId]
  );

  // Warm linked routes only once the page has loaded and the browser and the
  // scroll animation are idle, so prefetches never compete with first paint.
  const router = useRouter();
  useEffect(() => {
    let cancelAfterScroll = () => {};
    let cancelPrefetchIdle = () => {};
    let cancelInitialIdle = () => {};
    const start = () => {
      cancelInitialIdle = whenIdle(() => {
      cancelAfterScroll = runAfterSmoothScroll(() => {
        cancelPrefetchIdle = whenIdle(() => {
          const links = document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]:not([href^="//"])');
          new Set(Array.from(links, (link) => link.pathname)).forEach((path) => router.prefetch(path));
        });
      });
      });
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      cancelInitialIdle();
      cancelAfterScroll();
      cancelPrefetchIdle();
    };
  }, [router]);

  // The small group cards match the one-on-one cards' height. Each row's grid
  // already evens out its own three cards, so give every card the tallest
  // card's height as a min-height. Only from lg up, where cards sit three across.
  useEffect(() => {
    const cards = () => Array.from(document.querySelectorAll<HTMLElement>("[data-program-card]"));
    const wide = window.matchMedia("(min-width: 1024px)");
    let frame = 0;
    let lastWidth = -1;
    const equalise = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const list = cards();
        list.forEach((card) => (card.style.minHeight = ""));
        if (!wide.matches) return;
        const tallest = Math.max(...list.map((card) => card.offsetHeight));
        list.forEach((card) => (card.style.minHeight = `${tallest}px`));
      });
    };
    equalise();
    // Watch the first card's width only: reacting to height changes we cause would loop.
    const first = cards()[0];
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w === lastWidth) return;
      lastWidth = w;
      equalise();
    });
    if (first) ro.observe(first);
    wide.addEventListener("change", equalise);
    document.fonts?.ready.then(equalise);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      wide.removeEventListener("change", equalise);
    };
  }, []);

  return (
    <div className="min-h-screen">
      <Header />
      <SectionRail onJump={scrollToId} />

      <main id="main-content" className="tidy-wrap">
        {/* Hero: the headline carries the page. One proof row beneath it, built
            from the real roster, replaces the old interactive match panel. */}
        {/* Fills the viewport below the sticky header, so the next section only
            appears once you actually scroll. `svh` rather than `vh` so mobile
            browser chrome doesn't push the fold off-screen. */}
        <HeroCareerProvider count={careers.length}>
        <section className="relative flex min-h-[calc(var(--screen)-var(--header-h))] items-center bg-canvas py-10 [--header-h:5.5rem] [--screen:min(100svh,172vw)] sm:[--header-h:7rem] lg:py-[calc(72*var(--u))] lg:[--header-h:calc(112*var(--u))] lg:[--screen:100svh]">
        <HeroFilms />
        {/* From `lg` the copy sits left, leaving the right for the 3D films,
            which keep a set distance from anything marked `data-hero-copy`.
            From `lg` every size is in `--u`, so it all shrinks together on
            smaller laptops. Below `lg` the copy is centred in the window, over
            a faint film, and stays clear of the header on short screens.
            `--screen` caps the hero at the shape of a phone with its browser
            bars showing. On anything taller the film would have to grow too
            wide, or sit too low, so the next section shows instead. */}
        <div className="relative z-10 mx-auto w-full max-w-[1120px] -translate-y-[min(var(--header-h)/2,max(0px,var(--screen)/2-15rem))] px-6 text-center sm:px-10 lg:max-w-none lg:-translate-y-[calc(144*var(--u))] lg:px-(--page-gutter) lg:text-left">
            {/* Three lines at every width, with the career word always leading
                the last one. The size tracks viewport width so the lines keep
                the same proportions from a small phone up to the desktop cap.
                On phones "Exceptional tutoring" (8.4–8.7em in Inter, widest small)
                fills the whole text column, gutter to gutter, so the headline
                dominates. */}
            <h1
              data-hero-copy
              // No entrance animation: the headline is the page's largest text
              // and must paint with the HTML, not after a fade.
              className="mx-auto max-w-4xl lg:mx-0 text-[calc((100vw-3rem)/8.7)] font-semibold leading-[1.02] tracking-[-0.035em] text-slate-950 sm:text-[min(9vw,5.25rem,15svh)] lg:text-[calc(84*var(--u))]"
            >
              <span className="block">{t("hero.title")}</span>
              <span className="block">{t("hero.tailoredPrefix")}</span>
              <span className="block">
                <RotatingCareer words={careers} />
                {t("hero.tailoredSuffix")}
              </span>
            </h1>

            {/* Copy with line breaks (en) keeps exactly those breaks on every
                phone: each line is unbreakable, and below ~400px the size
                shrinks so the longest line (21.9em in Inter) still fits the
                gutters. From sm up the lines run inline as one paragraph, with
                a space restored unless the line ended on a hyphen. Copy without
                breaks (zh) wraps normally. */}
            <p
              data-hero-copy
              className={`hero-enter hero-enter-delay-1 mx-auto mt-4 max-w-[38rem] lg:mx-0 lg:mt-[calc(16*var(--u))] lg:max-w-[33.8em] leading-relaxed text-slate-700 sm:text-lg lg:text-slate-600 lg:text-[max(0.9375rem,calc(18*var(--u)))] ${
                subtitleLines.length > 1
                  ? "text-[min(1rem,calc((100vw-3rem)/22.3))]"
                  : "text-base"
              }`}
            >
              {subtitleLines.length > 1
                ? subtitleLines.map((line, index) => (
                    <span
                      key={line}
                      className="block whitespace-nowrap sm:inline sm:whitespace-normal"
                    >
                      {index > 0 && !subtitleLines[index - 1].endsWith("-")
                        ? " "
                        : null}
                      {line}
                    </span>
                  ))
                : subtitleLines[0]}
            </p>

            <div
              className="hero-enter hero-enter-delay-2 mt-7 flex flex-wrap items-center justify-center gap-4 lg:mt-[calc(44*var(--u))] lg:justify-start"
            >
              <div className="transition duration-200 hover:-translate-y-0.5 active:scale-[0.98]">
                <Link
                  href="#enquire"
                  className="btn btn-lg lg:px-[calc(24*var(--u))] lg:py-[calc(12*var(--u))] lg:text-[max(0.875rem,calc(16*var(--u)))]"
                  onClick={createScrollHandler("enquire")}
                >
                  {t("hero.cta")}
                </Link>
              </div>
              <Link
                href="#tutors"
                className="btn-ghost"
                onClick={createScrollHandler("tutors")}
              >
                {t("hero.ctaSecondary")}
              </Link>
            </div>
          </div>
          <HeroFilmStart />
        </section>
        </HeroCareerProvider>

        <section
          id="services"
          className="relative scroll-mt-28 flex min-h-[calc(100svh-var(--header-h))] flex-col justify-center pb-6 pt-2 [--header-h:5.75rem] sm:[--header-h:7rem] sm:py-10"
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-3 sm:px-6 lg:max-w-none lg:px-(--page-gutter)">
            <div className="flex flex-1 flex-col justify-center rounded-[2rem] bg-[#296CF5] px-6 pb-8 pt-6 sm:rounded-[3rem] sm:px-12 sm:pb-12 sm:pt-8 lg:px-14">
              <div className="mx-auto w-full max-w-[1280px] lg:max-w-none">
                <MotionInView className="@container">
                  <h2 className="text-[length:min(2.25rem,calc(100cqw/9.8))] font-semibold leading-tight tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]">
                    {t("services.title")}
                  </h2>
                  {/* One sentence with no "\n", so it wraps normally; the fit
                      sizes only apply if a line break is added back. */}
                  <TwoLineSubtitle
                    text={t("services.subtitle")}
                    phoneFitEm={24.6}
                    wideFitEm={30.4}
                    desktopFitEm={46.4}
                    className="mt-3 max-w-4xl text-white"
                  />
                </MotionInView>

                <div className="mt-6 grid gap-5 lg:grid-cols-3 lg:gap-7">
                  {services.map((service, index) => (
                    <MotionInView
                      key={service.title}
                      className="h-full"
                      delay={index * 0.08}
                    >
                      <Link
                        href={serviceLinks[index] ?? "/programs"}
                        prefetch={false}
                        className="block h-full rounded-[1.4rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                      >
                        <div
                          data-program-card
                          className="group relative h-full min-h-[220px] overflow-hidden rounded-[1.4rem] border border-white/70 bg-[#F7FAFF] p-6 shadow-[0_12px_28px_rgba(10,33,89,0.1)] transition duration-300 hover:-translate-y-[5px] hover:border-blue-200 hover:shadow-[0_22px_45px_rgba(10,33,89,0.18)] sm:p-7"
                        >
                          {serviceImages[index] ? null : (
                            <ProgramCardBackdrop
                              icon={serviceIcons[index] ?? GrowthChartIcon}
                            />
                          )}
                          <div className="relative flex h-full flex-col">
                            <h3 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-[1.75rem] sm:leading-tight">
                              {service.title}
                            </h3>
                            {/* Everything below the title. With a photo, the copy
                                keeps to the left and the photo fills the right. */}
                            <div className="relative mt-3 flex-1">
                              {serviceImages[index] ? (
                                <ProgramCardPhoto
                                  src={serviceImages[index]}
                                  nudge={serviceImageNudges[index]}
                                  widthClass={serviceImageWidths[index]}
                                />
                              ) : null}
                              {serviceImageOutlines[index] ? (
                                <PhotoTextWrap left={serviceImageOutlines[index]} />
                              ) : null}
                              <p
                                className={`relative text-base leading-relaxed text-slate-600 ${
                                  serviceImages[index] && !serviceImageOutlines[index] ? "max-w-[66%]" : ""
                                } ${serviceCopyClasses[index] ?? ""}`}
                              >
                                {keepLastWordsTogether(service.copy)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </MotionInView>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-1 flex-col justify-center rounded-[2rem] bg-[#2455C2] px-6 pb-8 pt-6 sm:mt-5 sm:rounded-[3rem] sm:px-12 sm:pb-12 sm:pt-8 lg:px-14">
              <div className="mx-auto w-full max-w-[1280px] lg:max-w-none">
                <MotionInView className="@container">
                  <h3 className="text-[length:min(2.25rem,calc(100cqw/9.8))] font-semibold leading-tight tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]">
                    {t("services.groupTitle")}
                  </h3>
                  {/* Phones balance to the same break as tablets; the longer
                      line is 22.8em. Desktop is one 41.4em line. */}
                  <TwoLineSubtitle
                    text={t("services.groupSubtitle")}
                    phoneFitEm={23.2}
                    wideFitEm={23.2}
                    desktopFitEm={41.8}
                    className="mt-3 max-w-4xl text-blue-50/85"
                  />
                </MotionInView>

                <div className="mt-6 grid gap-5 lg:grid-cols-3 lg:gap-7">
                  {groupPrograms.map((item, index) => (
                    <MotionInView
                      key={item.title}
                      className="h-full"
                      delay={index * 0.08}
                    >
                      <Link
                        href={groupLinks[index] ?? "/programs"}
                        prefetch={false}
                        className="block h-full rounded-[1.4rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                      >
                        <div
                          data-program-card
                          className="group @container relative h-full min-h-[220px] overflow-hidden rounded-[1.4rem] border border-white/70 bg-[#F7FAFF] p-6 shadow-[0_12px_28px_rgba(10,33,89,0.1)] transition duration-300 hover:-translate-y-[5px] hover:border-blue-200 hover:shadow-[0_22px_45px_rgba(10,33,89,0.18)] sm:p-7"
                        >
                          {groupImages[index] ? null : (
                            <ProgramCardBackdrop
                              icon={groupIcons[index] ?? ChalkboardIcon}
                            />
                          )}
                          <div className="relative flex h-full flex-col">
                            <h3 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-[1.75rem] sm:leading-tight">
                              {item.title}
                            </h3>
                            <div
                              className={`relative mt-3 flex-1 ${
                                groupSidePhotos[index] ? "text-[clamp(14.5px,calc(8.2px+2.35cqw),16px)]" : "text-base"
                              }`}
                            >
                              {groupImages[index] && groupSidePhotos[index] ? (
                                <ProgramCardSidePhoto
                                  src={groupImages[index]}
                                  textMax={groupPhoneTextMax}
                                  {...groupSidePhotos[index]}
                                />
                              ) : groupImages[index] ? (
                                <ProgramCardPhoto
                                  src={groupImages[index]}
                                  width={groupImageWidths[index]}
                                  top={groupImageTop[index]}
                                  nudge={groupImageNudges[index]}
                                />
                              ) : null}
                              {groupImageOutlines[index] ? (
                                <PhotoTextWrap
                                  left={groupImageOutlines[index]}
                                  top={groupImageTop[index]}
                                  gap={groupImageGaps[index]}
                                />
                              ) : null}
                              <p
                                className={`relative leading-relaxed text-slate-600 ${
                                  groupSidePhotos[index]
                                    ? "max-w-[calc(var(--copy)+0.3em)] max-sm:max-w-[calc(var(--copy-phone)+0.3em)] lg:max-w-[calc(var(--copy-lg)+0.3em)]"
                                    : groupImages[index] && !groupImageOutlines[index] && !groupTextWidths[index]
                                    ? "max-w-[66%]"
                                    : ""
                                }`}
                                style={
                                  groupSidePhotos[index]
                                    ? sidePhotoCopyVars(groupSidePhotos[index])
                                    : { maxWidth: groupTextWidths[index] }
                                }
                              >
                                {keepLastWordsTogether(item.copy)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </MotionInView>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <Section
          id="tutors"
          className="bg-canvas"
          eyebrow={t("tutorsSection.eyebrow")}
          title={t("tutorsSection.title")}
          // Phones: the copy fills the screen width and breaks into the same five
          // lines on every phone ("entry" starting the last line). The column is
          // 23.2em (the layout holds from 22.5em to 24em) and the font scales with
          // the screen so that column is always the full width, up to 18px.
          subtitleClassName="max-sm:max-w-[23.2em] max-sm:text-[length:min(1.125rem,calc((100vw-3rem)/23.25))] sm:text-justify"
          subtitle={
            <>
              {t("tutorsSection.subtitle")}{" "}
              <strong className="font-semibold text-slate-950">
                {t("tutorsSection.subtitleBold")}
              </strong>
              {keepLastWordsTogether(t("tutorsSection.subtitleEnd"))}
            </>
          }
        >
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {tutors.map((tutor) => (
              <TutorCard key={tutor.slug} tutor={tutor} />
            ))}
          </div>
          <p className="mt-10 text-sm text-slate-600">
            {t("tutorsSection.missingSubject")}{" "}
            <Link
              href="#enquire"
              className="text-blue-600 underline"
              onClick={createScrollHandler("enquire")}
            >
              {t("tutorsSection.signupForm")}
            </Link>{" "}
            {keepLastWordsTogether(t("tutorsSection.missingSubjectEnd"))}
          </p>
          <p className="mt-2 text-xs text-slate-600">
            {t("tutorsSection.wwcc")}
          </p>
        </Section>

        <Section
          id="testimonials"
          eyebrow={t("testimonials.eyebrow")}
          title={t("testimonials.title")}
          subtitle={keepLastWordsTogether(t("testimonials.subtitle"))}
        >
          <div className="space-y-6">
            <div className="carousel-row carousel-fade">
              <div
                className="carousel-track"
                style={{ animationDuration: rowOneDuration }}
              >
                {testimonialsRowOneLoop.map((testimonial, index) => {
                  const realIndex = index % testimonialsRowOne.length;
                  const translated = translatedTestimonialsRow1[realIndex];
                  return (
                    <div
                      key={`${testimonial.name}-top-${index}`}
                      className="relative flex h-[260px] w-[320px] shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm"
                    >
                      <Icon name="quote" className="shrink-0 bg-[#e6edff] text-[#1232c3]" />
                      <p className="mt-4 flex-1 text-sm text-slate-600">
                        {keepLastWordsTogether(translated?.quote ?? testimonial.quote)}
                      </p>
                      <div className="mt-auto pt-4">
                        <div className="text-sm font-semibold text-slate-950">
                          {testimonial.name}
                        </div>
                        {(translated?.context ?? testimonial.context) ? (
                          <p className="text-xs text-slate-500">
                            {translated?.context ?? testimonial.context}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="carousel-row carousel-fade">
              <div
                className="carousel-track carousel-track-reverse"
                style={{ animationDuration: rowTwoDuration, animationDelay: "-18s" }}
              >
                {testimonialsRowTwoLoop.map((testimonial, index) => {
                  const realIndex = index % testimonialsRowTwo.length;
                  const translated = translatedTestimonialsRow2[realIndex];
                  return (
                    <div
                      key={`${testimonial.name}-bottom-${index}`}
                      className="relative flex h-[260px] w-[320px] shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm"
                    >
                      <Icon name="quote" className="shrink-0 bg-[#e6edff] text-[#1232c3]" />
                      <p className="mt-4 flex-1 text-sm text-slate-600">
                        {keepLastWordsTogether(translated?.quote ?? testimonial.quote)}
                      </p>
                      <div className="mt-auto pt-4">
                        <div className="text-sm font-semibold text-slate-950">
                          {testimonial.name}
                        </div>
                        {(translated?.context ?? testimonial.context) ? (
                          <p className="text-xs text-slate-500">
                            {translated?.context ?? testimonial.context}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Section>

        <Section
          id="how-it-works"
          className="bg-canvas"
          eyebrow={t("howItWorks.eyebrow")}
          title={t("howItWorks.title")}
          subtitle={keepLastWordsTogether(t("howItWorks.subtitle"))}
        >
          <div className="grid gap-6 lg:grid-cols-3">
            {howItWorksSteps.map((step, index) => (
              <MotionInView key={step.title} delay={index * 0.08}>
                <div
                  className="h-full rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(15,23,42,0.08)]"
                >
                  <p className="text-7xl font-semibold text-blue-500/20">
                    {step.step}
                  </p>
                  <h3 className="mt-4 text-lg font-semibold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm text-slate-600">
                    {keepLastWordsTogether(step.copy)}
                  </p>
                </div>
              </MotionInView>
            ))}
          </div>
          <p className="mt-10 text-sm text-slate-600">
            {t("howItWorks.guideLead")}{" "}
            <Link
              href="/guides/how-to-get-into-medicine"
              className="font-semibold text-blue-700 underline decoration-current/30 underline-offset-2 hover:decoration-current"
            >
              {t("howItWorks.guideLink")}
            </Link>{" "}
            {t("howItWorks.guideOr")}{" "}
            <Link
              href="/guides"
              className="font-semibold text-blue-700 underline decoration-current/30 underline-offset-2 hover:decoration-current"
            >
              {t("howItWorks.guidesAll")}
            </Link>
            .
          </p>
        </Section>

        <Section
          anchorId="enquire"
          eyebrow={t("enquireSection.eyebrow")}
          title={t("enquireSection.title")}
          subtitle={
            <>
              {t("enquireSection.subtitle")}{" "}
              {t("enquireSection.contactLinePrefix")}
              {/* Non-breaking, so the address never sits alone on a line. */}
              {"\u00A0"}
              <a
                href="mailto:admin@simpletuition.com.au"
                className="font-semibold underline decoration-current/30 underline-offset-2 transition hover:decoration-current"
              >
                admin@simpletuition.com.au
              </a>
            </>
          }
        >
          <div className="w-full">
            <EnquiryForm />
          </div>
        </Section>
      </main>

      <Footer />
    </div>
  );
}
