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
  ConversationIcon,
  GrowthChartIcon,
  MonitorIcon,
  OpenBookIcon,
  StethoscopeIcon,
} from "../components/ProgramIcons";
import {
  HeroCareerProvider,
  HeroFilms,
  useHeroCareer,
} from "../components/HeroCareers";
import SectionRail from "../components/SectionRail";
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
  "/images/programs/books-v2.jpg",
  "/images/programs/stethoscope.jpg",
];
// Per-card position tweaks for objects that sit better a little off the corner.
// Use margins, not transforms: a transform here would isolate the photo and
// stop `mix-blend-multiply` hiding its white background.
const serviceImageNudges: readonly string[] = ["mr-4", "", ""];
const groupIcons: readonly ProgramIcon[] = [
  ChalkboardIcon,
  MonitorIcon,
  ConversationIcon,
];
const groupLinks = ["/programs/classes", "/programs/ucat", "/interview"];
const groupImages: readonly (string | null)[] = [
  "/images/programs/whiteboard.jpg",
  "/images/programs/stopwatch-v2.jpg",
  "/images/programs/chairs-v2.jpg",
];

// A large line-art icon tucked into the card's bottom-right corner and cropped
// by the card edge. It sits behind the text and grows and tilts slightly as
// the card lifts on hover.
// A grainy 3D object in the hero's style, filling the space below the title in
// the card's bottom-right corner. The frame starts under the title and runs to
// the card's bottom edge, and the image is fitted inside it, so it can never
// rise beside the title however wide the card gets. `mix-blend-multiply` drops
// the still's white background into the card colour, so only the object shows.
function ProgramCardPhoto({ src, nudge = "" }: { src: string; nudge?: string }) {
  return (
    <div
      className={`pointer-events-none absolute -bottom-6 -right-6 top-0 w-[50%] sm:-bottom-7 sm:-right-8 ${nudge}`}
    >
      <Image
        src={src}
        alt=""
        fill
        sizes="(min-width: 1024px) 300px, 70vw"
        className="object-contain object-right-bottom mix-blend-multiply transition duration-500 ease-out group-hover:scale-[1.04]"
      />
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

  // Warm linked routes only when the page and the scroll animation are idle.
  const router = useRouter();
  useEffect(() => {
    let cancelAfterScroll = () => {};
    let cancelPrefetchIdle = () => {};
    const cancelInitialIdle = whenIdle(() => {
      cancelAfterScroll = runAfterSmoothScroll(() => {
        cancelPrefetchIdle = whenIdle(() => {
          const links = document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]:not([href^="//"])');
          new Set(Array.from(links, (link) => link.pathname)).forEach((path) => router.prefetch(path));
        });
      });
    });
    return () => {
      cancelInitialIdle();
      cancelAfterScroll();
      cancelPrefetchIdle();
    };
  }, [router]);

  return (
    <div className="min-h-screen">
      <Header />
      <SectionRail onJump={scrollToId} />

      <main className="tidy-wrap">
        {/* Hero: the headline carries the page. One proof row beneath it, built
            from the real roster, replaces the old interactive match panel. */}
        {/* Fills the viewport below the sticky header, so the next section only
            appears once you actually scroll. `svh` rather than `vh` so mobile
            browser chrome doesn't push the fold off-screen. */}
        <HeroCareerProvider count={careers.length}>
        <section className="relative flex min-h-[calc(100svh-var(--header-h))] items-center bg-canvas py-14 [--header-h:5.75rem] sm:[--header-h:7rem] sm:py-18">
        <HeroFilms />
        {/* From `lg` the copy sits left, leaving the right for the 3D films,
            which keep a set distance from anything marked `data-hero-copy`.
            The lift eases off on short screens so the headline never reaches
            the header. */}
        <div className="relative z-10 mx-auto w-full max-w-[1120px] -translate-y-8 px-6 text-center sm:-translate-y-16 sm:px-10 lg:max-w-none lg:-translate-y-[clamp(4.5rem,45svh-15.75rem,9rem)] lg:px-(--page-gutter) lg:text-left">
            {/* Three lines at every width, with the career word always leading
                the last one. The size tracks viewport width so the lines keep
                the same proportions from a small phone up to the desktop cap.
                On phones "Exceptional tutoring" (8.4–8.7em in Inter, widest small)
                fills the whole text column, gutter to gutter, so the headline
                dominates. */}
            <h1
              data-hero-copy
              className="hero-enter mx-auto max-w-4xl lg:mx-0 text-[calc((100vw-3rem)/8.7)] font-semibold leading-[1.02] tracking-[-0.035em] text-slate-950 sm:text-[min(9vw,5.25rem)]"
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
              className={`hero-enter hero-enter-delay-1 mx-auto mt-4 max-w-[38rem] lg:mx-0 leading-relaxed text-slate-600 sm:text-lg ${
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
              className="hero-enter hero-enter-delay-2 mt-11 flex flex-wrap items-center justify-center gap-4 lg:justify-start"
            >
              <div className="transition duration-200 hover:-translate-y-0.5 active:scale-[0.98]">
                <Link
                  href="#enquire"
                  className="btn btn-lg"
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
        </section>
        </HeroCareerProvider>

        <section
          id="services"
          className="scroll-mt-28 flex min-h-[calc(100svh-var(--header-h))] flex-col justify-center bg-canvas py-6 [--header-h:5.75rem] sm:[--header-h:7rem] sm:py-10"
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-3 sm:px-6 lg:max-w-none lg:px-(--page-gutter)">
            <div className="flex flex-1 flex-col justify-center rounded-[2rem] bg-[#4F86F7] px-6 pb-8 pt-6 sm:rounded-[3rem] sm:px-12 sm:pb-12 sm:pt-8 lg:px-14">
              <div className="mx-auto w-full max-w-[1280px] lg:max-w-none">
                <MotionInView className="@container">
                  <h2 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]">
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
                                />
                              ) : null}
                              <p
                                className={`relative text-base leading-relaxed text-slate-600 ${
                                  serviceImages[index] ? "max-w-[66%]" : ""
                                }`}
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
                  <h3 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]">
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
                          className="group relative h-full min-h-[220px] overflow-hidden rounded-[1.4rem] border border-white/70 bg-[#F7FAFF] p-6 shadow-[0_12px_28px_rgba(10,33,89,0.1)] transition duration-300 hover:-translate-y-[5px] hover:border-blue-200 hover:shadow-[0_22px_45px_rgba(10,33,89,0.18)] sm:p-7"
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
                            <div className="relative mt-3 flex-1">
                              {groupImages[index] ? (
                                <ProgramCardPhoto src={groupImages[index]} />
                              ) : null}
                              <p
                                className={`relative text-base leading-relaxed text-slate-600 ${
                                  groupImages[index] ? "max-w-[66%]" : ""
                                }`}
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
          subtitleClassName="text-justify"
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
          <p className="mt-10 text-sm text-slate-500">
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
          <p className="mt-2 text-xs text-slate-400">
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
