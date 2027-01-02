"use client";

import {
  createContext,
  type CSSProperties,
  type ReactNode,
  useCallback,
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
  /**
   * The first frame as a transparent still, for desktop. Only the opening film
   * needs one: it is in the page's HTML, so it shows before any script has run.
   */
  still?: string;
  /** Share of the frame's width that sits mid-screen on phones, which crop the sides. */
  centre: number;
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
  /** Moves the object right by this much, in `--u`, on top of COPY_GAP. */
  nudge?: number;
  /**
   * Phones only (below `sm`): a smaller frame, so more of the object fits on
   * screen. `width` is the frame's width in vw, `centre` the share of its width
   * put mid-screen (the object's middle), and `top` where the object's top sits
   * in the original 1728 x 1350 frame, as a share of its height. The object's top
   * is pinned just under the header, so it reaches above the headline.
   *
   * A frame that small would end above the next section, so `src` names a taller
   * cut made for it (`<src>-phone.mp4` and `<src>-phone-first.webp`, 1728 x 1790
   * before scaling): the same render with 440 more rows below, so the object runs
   * on to the bottom of the hero. Tablets keep the film's usual phone file.
   */
  phone?: { width: number; centre: number; top: number; src: string };
};

/**
 * The film behind each career, in the order of `hero.careers` in the
 * translations. Each `src` exists as `<src>-av1.mp4` and `<src>.mp4` (H.264, for
 * browsers without AV1). Below `lg` there is a small `<src>-phone.mp4` and its
 * still, `<src>-phone-first.webp`, which is all you see if a phone in low power
 * mode won't play video. Browsers cache these for a day, so a new cut needs a
 * new version in its name. A word with a film stays up for the film's length.
 */
const HERO_FILMS: readonly (HeroFilm | null)[] = [
  {
    // doctors
    src: "/images/hero/doctors-v5",
    centre: 0.52,
    // The stethoscope spans 1% to 76% of the frame's width: about 75% of it on screen.
    phone: { width: 178, centre: 0.385, top: 0.13, src: "/images/hero/doctors-v5-tall1" },
    still: "/images/hero/doctors-v5-first.webp",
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
    centre: 0.55,
    // The tools span 10% to 77% of the frame's width: about 75% of them on screen.
    phone: { width: 199, centre: 0.435, top: 0.15, src: "/images/hero/dentists-v9-tall1" },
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
    centre: 0.5,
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
    centre: 0.56,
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
    centre: 0.5,
    durationMs: 6500,
    zoom: 1.08,
    nudge: 48,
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
    centre: 0.52,
    durationMs: 6500,
    nudge: 48,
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

const HeroCareerContext = createContext<{
  index: number;
  visible: boolean;
  /** The film for word `index` has started moving (or stands still for good). */
  filmStarted: (index: number) => void;
}>({ index: 0, visible: true, filmStarted: () => {} });

/**
 * How long a word waits for its film to start before it counts from then anyway:
 * a phone in low power mode never plays it, and the words should still turn over.
 */
const FILM_START_WAIT_MS = 4000;

/**
 * True once the window has loaded and the browser has then gone idle. The films,
 * the next film's still, the WebGL build and the word rotation all wait for it,
 * so the hero's first paint (the headline and the opening still) never competes
 * with them for bandwidth or main-thread time. On a busy phone the load event can
 * fire before the first paint, hence the idle wait. The still stands in until
 * then. HeroFilmStart's inline script waits the same way.
 */
let settled = false;
let watching = false;
const settledListeners = new Set<() => void>();
function watchSettled() {
  if (settled || watching) return;
  watching = true;
  const settle = () => {
    settled = true;
    settledListeners.forEach((listener) => listener());
  };
  const afterLoad = () => whenIdle(settle);
  if (document.readyState === "complete") afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });
}
function useAfterLoad() {
  return useSyncExternalStore(
    (onChange) => {
      settledListeners.add(onChange);
      watchSettled();
      return () => settledListeners.delete(onChange);
    },
    () => settled,
    () => false,
  );
}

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
  // Which word's film has started. A word holds for its film's full length from
  // the moment the film moves, not from when the word appeared: the opening film
  // can take seconds to get going (its file and WebGL wait for the page to load),
  // and counting from the word cut it off part-way, straight into the next film.
  // A new object on every start, so a film that starts after the wait below has
  // given up (Safari falling back from the AV1 file can take 10s on a first visit)
  // still restarts the count and plays out in full.
  const [started, setStarted] = useState<{ index: number }>({ index: -1 });
  const filmStarted = useCallback((i: number) => setStarted({ index: i }), []);
  // The opening word is in the server's HTML and stays put until the page loads.
  const loaded = useAfterLoad();

  useEffect(() => {
    if (count <= 1 || !loaded) return;
    const film = HERO_FILMS[index];
    if (film && started.index !== index) {
      const waitId = window.setTimeout(() => setStarted({ index }), FILM_START_WAIT_MS);
      return () => window.clearTimeout(waitId);
    }
    let swapId: number | undefined;
    const holdId = window.setTimeout(() => {
      setVisible(false);
      swapId = window.setTimeout(() => {
        setIndex((i) => (i + 1) % count);
        setVisible(true);
      }, SWAP_MS);
    }, film?.durationMs ?? CAREER_ROTATE_MS);
    return () => {
      window.clearTimeout(holdId);
      window.clearTimeout(swapId);
    };
  }, [count, index, loaded, started]);

  return (
    <HeroCareerContext.Provider value={{ index, visible, filmStarted }}>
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
 * The film for the current career: faint behind the hero's copy on phones and
 * tablets, to its right from `lg`. Any stronger and the small text over it gets
 * hard to read. There it runs on behind the next section's card, which hides where
 * the object is cut off.
 *
 * The films are dark grey on white. Each is drawn on a canvas that drops the
 * white out, leaving the page background. The frame runs up behind the header and
 * down to the bottom of the hero, which is the bottom of the window until you
 * scroll. The server renders the opening film's still, for HeroFilmStart to place.
 */
export function HeroFilms() {
  // The server renders the opening film alone. The rest can wait for React.
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const { index, visible, filmStarted } = useHeroCareer();
  const loaded = useAfterLoad();
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-9 h-[calc(var(--screen)*1.04+2.25rem)] overflow-clip opacity-[0.22] max-lg:[mask-image:linear-gradient(to_top,transparent,black_2rem)] lg:bottom-0 lg:h-[min(100svh,66.5vw)] lg:opacity-100 lg:motion-reduce:[mask-image:linear-gradient(to_top,transparent,black_18%)]"
    >
      {HERO_FILMS.map((film, i) =>
        film && (inBrowser || i === 0) ? (
          <Film
            key={film.src}
            film={film}
            active={visible && i === index}
            onStart={() => filmStarted(i)}
            loaded={loaded}
            // Fetched one word ahead, not all at once, and only after load.
            near={i === index || (loaded && i === (index + 1) % HERO_FILMS.length)}
          />
        ) : null,
      )}
    </div>
  );
}

/** Space between the hero's copy and the object at their closest, in `--u`. */
const COPY_GAP = 200;

/**
 * How far from the left to put `frame` so the object just touches the copy. The
 * gap is added to this. Every line of text is compared with the part of the
 * outline beside it, and the tightest line decides. So the gap holds at any screen
 * size, in either language, and wherever the lines happen to fall.
 *
 * HeroFilmStart copies this function's source into the page, so it can't use
 * anything declared outside it.
 */
function tetheredLeft(frame: HTMLElement, hero: HTMLElement, outline: HeroFilm["outline"]) {
  const { top, width, height } = frame.getBoundingClientRect();
  const band = height / outline.length;
  const range = document.createRange();
  let left = -Infinity;

  for (const block of hero.querySelectorAll("[data-hero-copy]")) {
    // Where the text will settle, if it is still sliding in.
    const slide = new DOMMatrix(getComputedStyle(block).transform).f;
    const texts = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      range.selectNodeContents(texts.currentNode);
      for (const line of range.getClientRects()) {
        // The screen-reader copy of the career word is a 1px box.
        if (line.width < 2) continue;
        // Text boxes include blank space above and below the letters.
        const trim = line.height * 0.15;
        const first = Math.max(0, Math.floor((line.top - slide + trim - top) / band));
        const last = Math.floor((line.bottom - slide - trim - top) / band);
        for (const edge of outline.slice(first, Math.max(0, last + 1))) {
          if (edge !== null) left = Math.max(left, line.right - edge * width);
        }
      }
    }
  }
  return Number.isFinite(left) ? left : null;
}

const filmLeft = (touching: number, nudge: number) =>
  `calc(${touching}px + ${COPY_GAP + nudge} * var(--u))`;

/**
 * Gives a film its file: the small one below `lg`, otherwise AV1, then H.264 if
 * that won't play. Done here because iPhone Safari can ignore `media` on a video's
 * <source> and fetch the desktop file, which is four times the size.
 *
 * HeroFilmStart copies this one into the page too.
 */
function loadFilm(video: HTMLVideoElement, src: string, tall?: string) {
  // Which cut fits the window now. The frame changes shape at these widths, so a
  // window that crosses one (a phone turned sideways, or a desktop browser's device
  // view) swaps to the matching file instead of squeezing the wrong one to fit.
  const kind =
    tall && !window.matchMedia("(min-width: 40rem)").matches
      ? "tall"
      : !window.matchMedia("(min-width: 64rem)").matches
        ? "phone"
        : "desktop";
  if (video.hasAttribute("src") && video.dataset.kind === kind) return;
  video.dataset.kind = kind;
  if (kind === "tall") {
    video.src = `${tall}-phone.mp4`;
  } else if (kind === "phone") {
    video.src = `${src}-phone.mp4`;
  } else if (video.canPlayType('video/mp4; codecs="av01.0.08M.08"')) {
    const fallBack = () => {
      const playing = !video.paused;
      video.src = `${src}.mp4`;
      if (playing) video.play().catch(() => {});
    };
    video.addEventListener("error", fallBack, { once: true });
    video.src = `${src}-av1.mp4`;
  } else {
    video.src = `${src}.mp4`;
  }
}

/**
 * Places the opening film beside the copy (from `lg`) while the page is still
 * being read in, rather than once React is running, and gives it its file once
 * the window has loaded and the browser is idle. Goes after the hero's copy, which it measures.
 */
export function HeroFilmStart() {
  // Only in the server's HTML. The browser doesn't run a script React adds later.
  const fromServer = useSyncExternalStore(
    () => () => {},
    () => false,
    () => true,
  );
  const film = HERO_FILMS[0];
  if (!fromServer || !film) return null;

  const script = `(function(){
var hero=document.currentScript.closest("section"),frame=hero.querySelector("[data-hero-film]");
if(!frame)return;
var video=frame.querySelector("video"),load=function(){(${loadFilm.toString()})(video,${JSON.stringify(film.src)},${JSON.stringify(film.phone?.src)})},
idle=function(){window.requestIdleCallback?requestIdleCallback(load,{timeout:4000}):setTimeout(load,2000)};
if(document.readyState==="complete")idle();else addEventListener("load",idle,{once:true});
if(!matchMedia("(min-width: 64rem)").matches)return;
var left=(${tetheredLeft.toString()})(frame,hero,${JSON.stringify(film.outline)});
if(left!==null)frame.style.setProperty("--left",${JSON.stringify(filmLeft(0, film.nudge ?? 0))}.replace("0px",left+"px"));
})()`;
  return <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: script }} />;
}

/** Share of the hero's height you scroll through before the film is all grains. */
const DISSOLVE_TRAVEL = 0.9;
/** The foot crumbles over this much scroll, before its cut edge is in view. */
const CRUMBLE_PX = 90;

function Film({
  film,
  active,
  onStart,
  loaded,
  near,
}: {
  film: HeroFilm;
  active: boolean;
  /** Called once the film is moving, so its word holds for the film's length from then. */
  onStart: () => void;
  loaded: boolean;
  near: boolean;
}) {
  const { src, still, centre, outline, zoom = 1, nudge = 0, phone } = film;
  const frameRef = useRef<HTMLDivElement>(null);
  const stillRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Undefined until it is built. Null where WebGL can't do it. */
  const [dissolve, setDissolve] = useState<HeroDissolve | null | undefined>(undefined);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  // The widths where the frame changes shape, so the file is swapped to match.
  const overPhone = useMediaQuery("(min-width: 40rem)");
  const desktop = useMediaQuery("(min-width: 64rem)");

  // Before the effect that plays it, as a new file stops playback.
  useEffect(() => {
    const video = videoRef.current;
    if (!near || !loaded || !video) return;
    const before = video.getAttribute("src");
    loadFilm(video, src, phone?.src);
    // A new file stops playback: start the one on show again from the top.
    if (before && video.getAttribute("src") !== before && active && !reducedMotion) {
      video.play().catch(() => {});
    }
  }, [near, loaded, src, phone?.src, overPhone, desktop, active, reducedMotion]);

  // Waits for the canvas, so the film moves off from the still without a jump.
  const ready = dissolve !== undefined;
  const onStartRef = useRef(onStart);
  useEffect(() => {
    onStartRef.current = onStart;
  });
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !active || !ready) return;
    video.currentTime = 0;
    // With reduced motion the first frame stands in for the film, so its word
    // can count from now. Otherwise from the first frame that actually moves.
    if (reducedMotion) {
      onStartRef.current();
      return;
    }
    const started = () => onStartRef.current();
    video.addEventListener("playing", started, { once: true });
    video.play().catch(() => {});
    return () => video.removeEventListener("playing", started);
  }, [active, ready, reducedMotion]);

  // Placed before it fades in, and again whenever the copy could have moved.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const hero = frame?.closest("section");
    if (!frame || !hero || !active) return;
    const place = () => {
      const left = tetheredLeft(frame, hero, outline);
      if (left !== null) frame.style.setProperty("--left", filmLeft(left, nudge));
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(hero);
    document.fonts.ready.then(place);
    return () => observer.disconnect();
  }, [active, outline, nudge]);

  // Building compiles shaders, which blocks the page for well over 100ms, so each
  // is done one word ahead while the browser is idle, and never before the page
  // has loaded. The opening film's still covers the wait.
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !near || !loaded || dissolve !== undefined) return;
    return whenIdle(() => setDissolve(createHeroDissolve(canvas, video)));
  }, [near, loaded, dissolve]);

  // The canvas shows the film, frame by frame. Scrolling away from the hero
  // breaks it into grains, and scrolling back puts it together again.
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const hero = video?.closest("section");
    if (!video || !canvas || !hero || !active || dissolve === undefined) return;

    // How much of the hero starts below the fold, on short phones. Let that come
    // into view before anything breaks up.
    const below = () =>
      Math.max(0, hero.offsetTop + hero.offsetHeight - window.innerHeight);
    const target = () => {
      const travel = hero.offsetHeight * DISSOLVE_TRAVEL;
      const share = Math.min(1, Math.max(0, (window.scrollY - below()) / travel));
      // Front-loaded, so the first grains lift as soon as you start scrolling.
      return share ** 0.7;
    };
    const crumbleTarget = () => 
      Math.min(1, Math.max(0, (window.scrollY - below()) / CRUMBLE_PX));
    // Start in step with the page, for a film that begins after scrolling.
    let progress = target();
    let crumble = crumbleTarget();
    let blank = false;
    let frame = 0;
    let videoFrame = 0;
    const tellsFrames: boolean = "requestVideoFrameCallback" in video;

    const hideStill = () => {
      if (stillRef.current) stillRef.current.style.display = "none";
    };

    const step = (now: number) => {
      frame = 0;
      const goal = target();
      // Ease towards the scroll position, so wheel clicks don't show as jumps.
      progress += (goal - progress) * 0.14;
      if (Math.abs(goal - progress) < 0.001) progress = goal;
      const crumbleGoal = crumbleTarget();
      crumble += (crumbleGoal - crumble) * 0.22;
      if (Math.abs(crumbleGoal - crumble) < 0.002) crumble = crumbleGoal;

      if (!dissolve || reducedMotion) {
        // A plain fade in place of the grains.
        (dissolve ? canvas : video).style.opacity = String(1 - progress);
        if (dissolve?.draw(0, 0, 0)) hideStill();
      } else if (progress < 1 || !blank) {
        // Once the film is all gone, one blank picture lasts until you return.
        const drawn = dissolve.draw(progress, crumble, now / 1000);
        if (drawn) hideStill();
        blank = drawn && progress === 1;
      }
      const easing = progress !== goal || crumble !== crumbleGoal;
      // Grains keep floating while part-way.
      const floating = !!dissolve && !reducedMotion && progress > 0 && progress < 1;
      if (easing || floating || (!tellsFrames && !video.paused)) schedule();
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(step);
    };
    const onVideoFrame = () => {
      schedule();
      videoFrame = video.requestVideoFrameCallback(onVideoFrame);
    };
    // Without WebGL the video itself is on show.
    const onLost = () => setDissolve(null);

    schedule();
    if (tellsFrames) videoFrame = video.requestVideoFrameCallback(onVideoFrame);
    video.addEventListener("loadeddata", schedule);
    video.addEventListener("seeked", schedule);
    video.addEventListener("playing", schedule);
    canvas.addEventListener("webglcontextlost", onLost);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      if (tellsFrames) video.cancelVideoFrameCallback(videoFrame);
      video.removeEventListener("loadeddata", schedule);
      video.removeEventListener("seeked", schedule);
      video.removeEventListener("playing", schedule);
      canvas.removeEventListener("webglcontextlost", onLost);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [active, dissolve, reducedMotion]);

  return (
    <div
      ref={frameRef}
      data-hero-film
      suppressHydrationWarning
      style={
        {
          "--zoom": `${zoom * 100}%`,
          "--centre": `${centre * -100}%`,
          ...(phone
            ? {
                "--phone-w": `${phone.width}vw`,
                "--phone-centre": `${phone.centre * -100}%`,
                // The hero's films box starts 4% of a screen above the page top,
                // and the header is 5.5rem tall: the object's top lands 8px under it.
                "--phone-top": `calc(var(--screen) * 0.04 + 5.5rem + 8px - ${phone.top} * ${phone.width}vw * 1350 / 1728)`,
              }
            : {}),
          // Out of view until it has been placed beside the copy.
          "--left": "100%",
        } as CSSProperties
      }
      className={`absolute left-1/2 top-0 h-full translate-x-(--centre) ${
        phone
          ? "max-sm:top-(--phone-top) max-sm:h-auto max-sm:w-(--phone-w) max-sm:translate-x-(--phone-centre) max-sm:aspect-[1728/1790]"
          : ""
      } lg:left-(--left) lg:h-(--zoom) lg:translate-x-0 aspect-[1728/1350] transition-opacity ease-out ${
        active ? "opacity-100 duration-1000" : "opacity-0 duration-500"
      } ${dissolve === null ? "mix-blend-multiply" : ""}`}
    >
      {near && dissolve !== null ? (
        <picture ref={stillRef}>
          {phone ? (
            <source media="not all and (min-width: 40rem)" srcSet={`${phone.src}-phone-first.webp`} />
          ) : null}
          <source media="not all and (min-width: 64rem)" srcSet={`${src}-phone-first.webp`} />
          {still ? <source srcSet={still} /> : null}
          <img
            src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="
            alt=""
            fetchPriority="high"
            className="absolute inset-0 h-full w-full"
          />
        </picture>
      ) : null}
      <video
        ref={videoRef}
        muted
        playsInline
        preload="auto"
        tabIndex={-1}
        // HeroFilmStart gives the opening film its file before React runs.
        suppressHydrationWarning
        className={`absolute inset-0 h-full w-full ${dissolve === null ? "" : "opacity-0"}`}
      />
      <canvas
        ref={canvasRef}
        className={`absolute right-0 top-0 h-full ${dissolve === null ? "invisible" : ""}`}
        style={{ width: `${(1 + DISSOLVE_BLEED) * 100}%` }}
      />
    </div>
  );
}
