"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { isUntracked } from "../lib/analytics";

const GA_ID = "G-J81WF7WXDD";
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const FBEVENTS_SRC = "https://connect.facebook.net/en_US/fbevents.js";


/**
 * Google tag and Meta Pixel, kept off the critical path.
 *
 * Both together are about 490 KB and were the largest main-thread cost on the
 * homepage after React. The Google tag loads with `lazyOnload` (after the window
 * load event, when the browser is idle). The Meta Pixel queues its PageView at
 * once, so no event is dropped, but only fetches fbevents.js on the visitor's
 * first interaction or once the page has loaded and gone idle, whichever is
 * first. A visitor who leaves before either is never counted, which is the
 * trade-off for a fast first paint.
 */
export default function Analytics() {
  const pathname = usePathname() ?? "/";
  const untracked = isUntracked(pathname);

  // The fbq stub, init and PageView are queued by an inline script in the root
  // layout's <head> (see metaPixelStub), so events fired early are never lost.
  // This only fetches the library that sends them.
  useEffect(() => {
    if (untracked || !META_PIXEL_ID || typeof window.fbq !== "function") return;
    if (document.querySelector(`script[src="${FBEVENTS_SRC}"]`)) return;

    let loaded = false;
    let idleId: number | undefined;
    let timerId: number | undefined;
    const events = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    const cleanup = () => {
      events.forEach((name) => window.removeEventListener(name, load));
      window.removeEventListener("load", afterLoad);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timerId !== undefined) clearTimeout(timerId);
    };
    function load() {
      if (loaded) return;
      loaded = true;
      cleanup();
      const script = document.createElement("script");
      script.async = true;
      script.src = FBEVENTS_SRC;
      document.head.appendChild(script);
    }
    function afterLoad() {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(load, { timeout: 4000 });
      } else {
        timerId = setTimeout(load, 2000) as unknown as number;
      }
    }

    events.forEach((name) => window.addEventListener(name, load, { once: true, passive: true }));
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    return cleanup;
  }, [untracked]);

  if (untracked) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="lazyOnload" />
      <Script id="google-analytics" strategy="lazyOnload">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}');
        `}
      </Script>
    </>
  );
}
