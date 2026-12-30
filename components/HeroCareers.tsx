"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  createHeroDissolve,
  DISSOLVE_BLEED,
  type HeroDissolve,
} from "../lib/heroDissolve";
import { whenIdle } from "../lib/whenIdle";

/** How long a career without a film stays up. */
const CAREER_ROTATE_MS = 2600;
/** Time the outgoing word gets to fade before the next one replaces it. */
const SWAP_MS = 220;

type HeroFilm = {
  src: string;
  durationMs: number;
  /**
   * The object's left edge from the top of the frame to the bottom, in equal
   * bands, as a share of the frame's width. Traced halfway through the film, so
   * the gap to the copy varies a little either side as the object turns. Null
   * where the band is empty.
   */
  outline: readonly (number | null)[];
  /** Size against the other films. It grows downwards, so the top stays put. */
  zoom?: number;
  /** Moves the object right by this many pixels, on top of COPY_GAP_PX. */
  nudgePx?: number;
};

/**
 * The film behind each career, in the order of `hero.careers` in the
 * translations. Each `src` exists as `<src>-av1.mp4` and `<src>.mp4` (H.264, for
 * browsers without AV1). Browsers cache these for a day, so a new cut needs a
 * new version in its name. A word with a film stays up for the film's length.
 */
const HERO_FILMS: readonly (HeroFilm | null)[] = [
  {
    // doctors
    src: "/images/hero/doctors-v5",
    durationMs: 6500,
    // prettier-ignore
    outline: [
      null, null, null, null, null, null, null, null, null, null, null, null, null,
      null, 0.407, 0.395, 0.389, 0.385, 0.381, 0.376, 0.372, 0.369, 0.365, 0.36,
      0.356, 0.351, 0.347, 0.344, 0.34, 0.336, 0.331, 0.328, 0.326, 0.322, 0.316,
      0.314, 0.314, 0.311, 0.306, 0.3, 0.296, 0.294, 0.289, 0.285, 0.281, 0.277,
      0.274, 0.27, 0.269, 0.267, 0.266, 0.265, 0.266, 0.265, 0.265, 0.268, 0.268,
      0.268, 0.267, 0.269, 0.274, 0.281, 0.283, 0.28, 0.281, 0.275, 0.27, 0.262,
      0.26, 0.258, 0.253, 0.25, 0.249, 0.247, 0.245, 0.244, 0.243, 0.242, 0.24,
      0.233, 0.216, 0.195, 0.183, 0.167, 0.153, 0.14, 0.128, 0.117, 0.105, 0.095,
      0.085, 0.076, 0.067, 0.058, 0.05, 0.042, 0.033, 0.025, 0.019, 0.013,
    ],
  },
  {
    // dentists
    src: "/images/hero/dentists-v9",
    durationMs: 6500,
    // prettier-ignore
    outline: [
      null, null, null, null, null, null, null, null, null, null, null, null, null,
      null, null, 0.644, 0.624, 0.61, 0.599, 0.592, 0.585, 0.581, 0.578, 0.405,
      0.391, 0.383, 0.382, 0.428, 0.431, 0.433, 0.435, 0.435, 0.439, 0.44, 0.442,
      0.444, 0.44, 0.433, 0.424, 0.417, 0.407, 0.4, 0.394, 0.389, 0.384, 0.38,
      0.376, 0.368, 0.361, 0.355, 0.344, 0.338, 0.331, 0.324, 0.317, 0.314, 0.306,
      0.301, 0.297, 0.294, 0.288, 0.283, 0.278, 0.272, 0.265, 0.261, 0.26, 0.252,
      0.251, 0.246, 0.241, 0.233, 0.227, 0.221, 0.217, 0.211, 0.206, 0.201, 0.198,
      0.193, 0.187, 0.182, 0.178, 0.174, 0.169, 0.165, 0.16, 0.156, 0.15, 0.146,
      0.141, 0.137, 0.131, 0.127, 0.122, 0.117, 0.112, 0.108, 0.103, 0.1,
    ],
  },
  {
    // engineers
    src: "/images/hero/engineers-v6",
    durationMs: 6500,
    // prettier-ignore
    outline: [
      null, null, null, null, null, null, null, null, null, null, null, null, null,
      null, null, 0.463, 0.433, 0.406, 0.385, 0.382, 0.372, 0.367, 0.36, 0.356,
      0.358, 0.347, 0.347, 0.353, 0.348, 0.348, 0.351, 0.363, 0.354, 0.355, 0.363,
      0.331, 0.332, 0.303, 0.303, 0.306, 0.298, 0.283, 0.278, 0.276, 0.274, 0.274,
      0.277, 0.29, 0.288, 0.263, 0.263, 0.261, 0.26, 0.218, 0.216, 0.181, 0.177,
      0.175, 0.173, 0.15, 0.146, 0.144, 0.142, 0.142, 0.127, 0.122, 0.121, 0.12,
      0.12, 0.123, 0.115, 0.11, 0.108, 0.107, 0.108, 0.113, 0.119, 0.11, 0.108,
      0.107, 0.106, 0.108, 0.119, 0.126, 0.119, 0.117, 0.115, 0.115, 0.117, 0.153,
      0.151, 0.147, 0.144, 0.144, 0.144, 0.153, 0.184, 0.18, 0.177, 0.176,
    ],
  },
  {
    // lawyers
    src: "/images/hero/lawyers-v4",
    durationMs: 6500,
    // prettier-ignore
    outline: [
      null, null, null, null, null, null, null, null, null, null, null, null, 0.5,
      0.498, 0.496, 0.436, 0.419, 0.411, 0.408, 0.407, 0.408, 0.409, 0.413, 0.424,
      0.438, 0.458, 0.468, 0.478, 0.417, 0.414, 0.412, 0.41, 0.408, 0.407, 0.404,
      0.398, 0.392, 0.385, 0.374, 0.366, 0.363, 0.362, 0.361, 0.362, 0.369, 0.426,
      0.426, 0.43, 0.425, 0.419, 0.413, 0.408, 0.403, 0.398, 0.397, 0.414, 0.385,
      0.401, 0.394, 0.39, 0.384, 0.355, 0.355, 0.365, 0.333, 0.325, 0.32, 0.314,
      0.308, 0.303, 0.297, 0.292, 0.285, 0.276, 0.27, 0.265, 0.258, 0.235, 0.225,
      0.219, 0.212, 0.206, 0.2, 0.194, 0.184, 0.178, 0.173, 0.164, 0.157, 0.151,
      0.144, 0.136, 0.13, 0.122, 0.117, 0.111, 0.104, 0.097, 0.092, 0.087,
    ],
  },
  {
    // scientists
    src: "/images/hero/scientists-v8",
    durationMs: 6500,
    zoom: 1.08,
    nudgePx: 48,
    // prettier-ignore
    outline: [
      null, null, null, null, null, null, null, null, null, 0.494, 0.473, 0.467,
      0.461, 0.456, 0.453, 0.449, 0.445, 0.442, 0.44, 0.438, 0.436, 0.434, 0.432,
      0.431, 0.43, 0.429, 0.429, 0.428, 0.431, 0.43, 0.431, 0.433, 0.435, 0.435,
      0.438, 0.441, 0.442, 0.445, 0.447, 0.449, 0.439, 0.422, 0.408, 0.396, 0.385,
      0.376, 0.367, 0.358, 0.353, 0.347, 0.34, 0.338, 0.337, 0.326, 0.32, 0.315,
      0.31, 0.308, 0.306, 0.304, 0.302, 0.301, 0.3, 0.298, 0.298, 0.297, 0.297,
      0.297, 0.295, 0.296, 0.297, 0.298, 0.299, 0.301, 0.303, 0.306, 0.308, 0.31,
      0.312, 0.315, 0.318, 0.322, 0.325, 0.336, 0.338, 0.324, 0.302, 0.265, 0.244,
      0.224, 0.214, 0.2, 0.192, 0.183, 0.176, 0.169, 0.163, 0.157, 0.153, 0.151,
    ],
  },
  {
    // teachers
    src: "/images/hero/teachers-v11",
    durationMs: 6500,
    nudgePx: 48,
    // prettier-ignore
    outline: [
      null, null, null, null, null, null, null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null, 0.613, 0.61, 0.608, 0.604,
      0.603, 0.601, 0.499, 0.492, 0.486, 0.48, 0.473, 0.465, 0.46, 0.451, 0.444,
      0.438, 0.431, 0.424, 0.419, 0.415, 0.412, 0.41, 0.41, 0.41, 0.41, 0.404, 0.4,
      0.399, 0.399, 0.392, 0.392, 0.39, 0.389, 0.385, 0.381, 0.376, 0.363, 0.362,
      0.351, 0.348, 0.348, 0.349, 0.344, 0.344, 0.347, 0.338, 0.333, 0.333, 0.33,
      0.324, 0.322, 0.313, 0.31, 0.309, 0.302, 0.292, 0.285, 0.283, 0.28, 0.28,
      0.273, 0.272, 0.267, 0.26, 0.257, 0.252, 0.245, 0.242, 0.239, 0.234, 0.232,
      0.228, 0.222, 0.219, 0.216, 0.212, 0.207, 0.202, 0.201,
    ],
  },
];

const HeroCareerContext = createContext({ index: 0, visible: true });

export const useHeroCareer = () => useContext(HeroCareerContext);

/** Owns the career timer, so only the word and the film re-render on a swap. */
export function HeroCareerProvider({
  count,
  children,
}: {
  count: number;
  children: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (count <= 1) return;
    let swapId: number | undefined;
    const holdId = window.setTimeout(() => {
      setVisible(false);
      swapId = window.setTimeout(() => {
        setIndex((i) => (i + 1) % count);
        setVisible(true);
      }, SWAP_MS);
    }, HERO_FILMS[index]?.durationMs ?? CAREER_ROTATE_MS);
    return () => {
      window.clearTimeout(holdId);
      window.clearTimeout(swapId);
    };
  }, [count, index]);

  return (
    <HeroCareerContext.Provider value={{ index, visible }}>
      {children}
    </HeroCareerContext.Provider>
  );
}

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/**
 * The film for the current career, to the right of the hero's copy. Desktop
 * only: phones and tablets never download it.
 *
 * The films are dark grey on white, so `multiply` drops the white out and leaves
 * the page background. The frame runs up behind the header and down to the
 * bottom of the hero, which is the bottom of the window until you scroll.
 */
export function HeroFilms() {
  const isDesktop = useMediaQuery("(min-width: 64rem)");
  const { index, visible } = useHeroCareer();
  if (!isDesktop) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[min(100svh,66.5vw)] overflow-clip mix-blend-multiply motion-reduce:[mask-image:linear-gradient(to_top,transparent,black_18%)]"
    >
      {HERO_FILMS.map((film, i) =>
        film ? (
          <Film
            key={film.src}
            film={film}
            active={visible && i === index}
            // Fetched one word ahead, not all at once.
            near={i === index || i === (index + 1) % HERO_FILMS.length}
          />
        ) : null,
      )}
    </div>
  );
}

/** Space between the hero's copy and the object at their closest, in pixels. */
const COPY_GAP_PX = 200;

/**
 * How far from the left to put `frame` so the object clears the copy by exactly
 * COPY_GAP_PX. Every line of text is compared with the part of the outline beside
 * it, and the tightest line decides. So the gap holds at any screen size, in
 * either language, and wherever the lines happen to fall.
 */
function tetheredLeft(frame: HTMLElement, hero: HTMLElement, outline: HeroFilm["outline"]) {
  const { top, width, height } = frame.getBoundingClientRect();
  const band = height / outline.length;
  const range = document.createRange();
  let left = -Infinity;

  for (const block of hero.querySelectorAll("[data-hero-copy]")) {
    const texts = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      range.selectNodeContents(texts.currentNode);
      for (const line of range.getClientRects()) {
        // The screen-reader copy of the career word is a 1px box.
        if (line.width < 2) continue;
        // Text boxes include blank space above and below the letters.
        const trim = line.height * 0.15;
        const first = Math.max(0, Math.floor((line.top + trim - top) / band));
        const last = Math.floor((line.bottom - trim - top) / band);
        for (const edge of outline.slice(first, Math.max(0, last + 1))) {
          if (edge !== null) left = Math.max(left, line.right + COPY_GAP_PX - edge * width);
        }
      }
    }
  }
  return Number.isFinite(left) ? left : null;
}

/** Share of the hero's height you scroll through before the film is all grains. */
const DISSOLVE_TRAVEL = 0.9;
/** The foot crumbles over this much scroll, before its cut edge is in view. */
const CRUMBLE_PX = 90;

function Film({
  film,
  active,
  near,
}: {
  film: HeroFilm;
  active: boolean;
  near: boolean;
}) {
  const { src, outline, zoom = 1, nudgePx = 0 } = film;
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Built on first scroll and kept. Null where WebGL can't do it. */
  const dissolveRef = useRef<HeroDissolve | null | undefined>(undefined);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !active) return;
    video.currentTime = 0;
    // With reduced motion the first frame stands in for the film.
    if (!reducedMotion) video.play().catch(() => {});
  }, [active, reducedMotion]);

  // Placed before it fades in, and again whenever the copy could have moved.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const hero = frame?.closest("section");
    if (!frame || !hero || !active) return;
    const place = () => {
      const left = tetheredLeft(frame, hero, outline);
      if (left !== null) frame.style.left = `${left + nudgePx}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(hero);
    document.fonts.ready.then(place);
    return () => observer.disconnect();
  }, [active, outline, nudgePx]);

  // Scrolling away from the hero breaks the film into grains, and scrolling back
  // puts it together again. The canvas only runs while that is happening.
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !active) return;
    const hero = video.closest("section");
    if (!hero) return;

    let progress = 0;
    let crumble = 0;
    let frame = 0;

    const target = () => {
      const travel = hero.offsetHeight * DISSOLVE_TRAVEL;
      const share = Math.min(1, Math.max(0, window.scrollY / travel));
      // Front-loaded, so the first grains lift as soon as you start scrolling.
      return share ** 0.7;
    };
    const crumbleTarget = () => Math.min(1, Math.max(0, window.scrollY / CRUMBLE_PX));
    const step = (now: number) => {
      frame = 0;
      const goal = target();
      // Ease towards the scroll position, so wheel clicks don't show as jumps.
      progress += (goal - progress) * 0.14;
      if (Math.abs(goal - progress) < 0.001) progress = goal;
      const crumbleGoal = crumbleTarget();
      crumble += (crumbleGoal - crumble) * 0.22;
      if (Math.abs(crumbleGoal - crumble) < 0.002) crumble = crumbleGoal;

      const whole = progress === 0 && crumble === 0;
      if (!whole && !reducedMotion && dissolveRef.current === undefined) {
        dissolveRef.current = createHeroDissolve(canvas, video);
      }
      const drawn =
        !whole && !reducedMotion && !!dissolveRef.current?.draw(progress, crumble, now / 1000);
      canvas.style.visibility = drawn ? "visible" : "hidden";
      // Without the canvas, a plain fade.
      video.style.opacity = drawn ? "0" : String(1 - progress);
      // Grains keep floating while part-way. At either end there's nothing to draw.
      if (progress !== goal || crumble !== crumbleGoal || (drawn && progress < 1)) {
        frame = requestAnimationFrame(step);
      }
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(step);
    };
    // Building the effect compiles its shaders, and the first draw uploads the
    // first video frame. Both block the page for well over 100ms, so do them
    // while the visitor is still reading the hero rather than on the first
    // scroll, where they showed as a stall at the start of every glide. The
    // canvas stays hidden, so this warm-up draw is never seen.
    const warmUp = () => {
      if (reducedMotion) return;
      if (dissolveRef.current === undefined) {
        dissolveRef.current = createHeroDissolve(canvas, video);
      }
      if (canvas.style.visibility !== "visible") {
        dissolveRef.current?.draw(0, 0, 0);
      }
    };
    const cancelWarmUp = whenIdle(() => {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) warmUp();
      else video.addEventListener("loadeddata", warmUp, { once: true });
    });

    // Start in step with the page, for a film that begins after scrolling.
    progress = target();
    crumble = crumbleTarget();
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      cancelWarmUp();
      video.removeEventListener("loadeddata", warmUp);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [active, reducedMotion]);

  return (
    <div
      ref={frameRef}
      style={{ height: `${zoom * 100}%` }}
      className={`absolute top-0 aspect-[1728/1350] transition-opacity ease-out ${
        active ? "opacity-100 duration-1000" : "opacity-0 duration-500"
      }`}
    >
      <video
        ref={videoRef}
        muted
        playsInline
        preload={near ? "auto" : "none"}
        tabIndex={-1}
        className="absolute inset-0 h-full w-full"
      >
        <source src={`${src}-av1.mp4`} type='video/mp4; codecs="av01.0.08M.08"' />
        <source src={`${src}.mp4`} type="video/mp4" />
      </video>
      <canvas
        ref={canvasRef}
        className="invisible absolute right-0 top-0 h-full"
        style={{ width: `${(1 + DISSOLVE_BLEED) * 100}%` }}
      />
    </div>
  );
}
