"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ListChecks,
  PaperPlaneTilt,
  Quotes,
  SquaresFour,
  UsersThree,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { useTranslation } from "../i18n/LanguageContext";
import { smoothScrollToTop } from "../lib/smoothScroll";

const SECTIONS: readonly { id: string; label: string; icon: PhosphorIcon }[] = [
  { id: "services", label: "nav.services", icon: SquaresFour },
  { id: "tutors", label: "nav.tutors", icon: UsersThree },
  { id: "testimonials", label: "nav.testimonials", icon: Quotes },
  { id: "how-it-works", label: "nav.howItWorks", icon: ListChecks },
  { id: "enquire", label: "nav.enquire", icon: PaperPlaneTilt },
];

/** A section becomes current once its top passes this share of the viewport. */
const READING_LINE = 0.4;
/** The hero counts as left once this many pixels of it remain, about the
    header's height and where a jump to Services lands. */
const HERO_REMAINDER = 128;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Tracks which homepage section is being read, once the hero is out of view.
 *
 * From `xl` it is a rail of icons in the left page gutter. Below that there is
 * no spare room beside the content, so it is a thin bar under the header.
 *
 * Scroll progress goes straight to CSS variables, so React only re-renders when
 * the current section or the visibility changes.
 */
export default function SectionRail({ onJump }: { onJump: (id: string) => void }) {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const header = document.querySelector("header");
    let frame = 0;

    const update = () => {
      frame = 0;
      // Enquire's id sits on a marker inside its section, hence `closest`.
      const sections = SECTIONS.map(({ id }) =>
        document.getElementById(id)?.closest("section"),
      );
      if (sections.some((section) => !section)) return;

      const y = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const tops = sections.map((section) => section!.getBoundingClientRect().top + y);
      const reveal = tops[0] - HERO_REMAINDER;
      // Scroll position at which each section becomes current. The last entry
      // is the end of the page, so the final ring can always complete.
      const starts = tops.map((top, i) =>
        i === 0 ? reveal : top - window.innerHeight * READING_LINE,
      );
      const ends = [...starts.slice(1), maxScroll];

      let current = 0;
      starts.forEach((start, i) => {
        if (y >= start) current = i;
      });
      // On very tall screens the page can end before the last section reaches
      // the reading line.
      if (y >= maxScroll - 2) current = SECTIONS.length - 1;

      const length = Math.max(1, ends[current] - starts[current]);
      root.style.setProperty("--section", String(clamp01((y - starts[current]) / length)));
      root.style.setProperty(
        "--page",
        String(clamp01((y - reveal) / Math.max(1, maxScroll - reveal))),
      );
      root.style.setProperty("--header", `${header?.offsetHeight ?? 0}px`);
      setActive(current);
      setVisible(y >= reveal);
    };

    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Section heights shift as images load and the form changes step.
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    if (header) observer.observe(header);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
    };
  }, []);

  const backToTop = () => {
    history.replaceState(null, "", window.location.pathname + window.location.search);
    smoothScrollToTop();
  };

  const tooltip =
    "pointer-events-none absolute left-full top-1/2 ml-4 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none";
  const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2455C2]";

  return (
    <div ref={rootRef}>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-(--header) z-40 h-[3px] transition-opacity duration-300 xl:hidden ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="h-full origin-left scale-x-(--page) bg-[#2455C2]" />
      </div>

      {/* `invisible` also takes the links out of the tab order over the hero. */}
      <nav
        aria-label={t("nav.onThisPage")}
        className={`fixed left-2 top-1/2 z-40 hidden w-[52px] -translate-y-1/2 flex-col items-center rounded-full border border-slate-200/80 bg-white py-2 shadow-[0_10px_30px_rgba(15,23,42,0.08)] transition-[opacity,translate,visibility] duration-300 motion-reduce:transition-none xl:flex ${
          visible ? "visible translate-x-0 opacity-100" : "invisible -translate-x-4 opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={backToTop}
          aria-label={t("nav.backToTop")}
          className={`group relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}
        >
          <ArrowUp aria-hidden="true" size={16} weight="bold" />
          <span aria-hidden="true" className={tooltip}>
            {t("nav.backToTop")}
          </span>
        </button>
        <span aria-hidden="true" className="my-1.5 h-px w-6 bg-slate-200" />

        {SECTIONS.map(({ id, label, icon: SectionIcon }, i) => {
          const isActive = i === active;
          const isPassed = i < active;
          return (
            <Fragment key={id}>
              {i > 0 ? (
                <span
                  aria-hidden="true"
                  className={`my-1 h-3 w-0.5 rounded-full transition-colors duration-300 ${
                    i <= active ? "bg-[#2455C2]" : "bg-slate-200"
                  }`}
                />
              ) : null}
              <a
                href={`#${id}`}
                aria-label={t(label)}
                aria-current={isActive ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onJump(id);
                }}
                className={`group relative flex h-10 w-10 items-center justify-center rounded-full ${focusRing}`}
              >
                <span
                  className={`flex h-[30px] w-[30px] items-center justify-center rounded-full transition-colors duration-300 ${
                    isActive
                      ? "bg-[#2455C2] text-white"
                      : isPassed
                        ? "text-[#2455C2] group-hover:bg-[#E8F0FF]"
                        : "text-slate-500 group-hover:bg-slate-100 group-hover:text-slate-700"
                  }`}
                >
                  <SectionIcon aria-hidden="true" size={18} weight={isActive ? "fill" : "regular"} />
                </span>
                {isActive ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 40 40"
                    className="pointer-events-none absolute inset-0 -rotate-90"
                    fill="none"
                    strokeWidth="2.5"
                  >
                    <circle cx="20" cy="20" r="18" className="stroke-[#E8F0FF]" />
                    <circle
                      cx="20"
                      cy="20"
                      r="18"
                      pathLength="1"
                      strokeDasharray="1"
                      className="stroke-[#2455C2]"
                      style={{ strokeDashoffset: "calc(1 - var(--section, 0))" }}
                    />
                  </svg>
                ) : null}
                <span aria-hidden="true" className={tooltip}>
                  {t(label)}
                </span>
              </a>
            </Fragment>
          );
        })}
      </nav>
    </div>
  );
}
