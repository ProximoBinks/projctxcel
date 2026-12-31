"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * Lets a card's copy wrap along the outline of its corner photo instead of
 * stopping at a fixed width. Place it as the first child of the box that holds
 * both the absolutely positioned photo and the paragraph: it becomes a float
 * whose `shape-outside` traces the object's left edge, so each line of text
 * runs up to the object and no further.
 *
 * `left` is the object's left edge in the image, as a fraction of its width,
 * sampled in equal bands from top to bottom (1 = no object in that band).
 * The photo's real position is measured, so this follows it at every width.
 */
export default function PhotoTextWrap({
  left,
  gap = 14,
  top = false,
}: {
  left: readonly number[];
  gap?: number;
  /** Set when the photo is anchored to the top of its box (object-right-top). */
  top?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState<{ w: number; h: number; poly: string } | null>(null);

  useLayoutEffect(() => {
    const float = ref.current;
    const box = float?.parentElement;
    if (!float || !box) return;

    const measure = () => {
      const img = box.querySelector("img");
      if (!img || !img.naturalWidth) return;
      // The box contains its floats, so a float sized to the old height would hold
      // the card open when it should shrink. Measure with the float collapsed.
      const prevH = float.style.height;
      float.style.height = "0px";
      const b = box.getBoundingClientRect();
      float.style.height = prevH;
      const f = img.getBoundingClientRect();
      // The photo uses object-contain anchored to the right and the bottom (or top): work out where the picture itself lands.
      const ar = img.naturalWidth / img.naturalHeight;
      let rw = f.width;
      let rh = rw / ar;
      if (rh > f.height) {
        rh = f.height;
        rw = rh * ar;
      }
      const ix = f.right - rw - b.left;
      const iy = (top ? f.top : f.bottom - rh) - b.top;
      const W = b.width;
      // The float only needs to sit beside the copy, so it runs to the bottom of
      // the paragraph as it wraps now (the float restored). Sizing it to the
      // paragraph, never the whole box, means it can't hold the card, or a row of
      // cards sharing one height, open when they should shrink. The box height
      // measured above is no good here: with the float collapsed the copy is
      // unwrapped and shorter, so lines the wrap pushed lower would get no shape
      // and run over the photo.
      const para = float.nextElementSibling as HTMLElement | null;
      const H = para ? para.offsetHeight : b.height;
      const n = left.length;
      const pts: string[] = [`${W}px 0px`];
      for (let i = 0; i < n; i++) {
        const bandTop = iy + (i / n) * rh;
        const bandBottom = iy + ((i + 1) / n) * rh;
        const x = left[i] >= 1 ? W : Math.max(0, ix + left[i] * rw - gap);
        for (const y of [bandTop, bandBottom]) {
          if (y < 0 || y > H) continue;
          pts.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
        }
      }
      pts.push(`${W}px ${H}px`);
      const poly = `polygon(${pts.join(", ")})`;
      const fh = H;
      // Only re-render on a real change, so the resize observer can't loop.
      setShape((s) =>
        s && Math.abs(s.w - W) < 0.5 && Math.abs(s.h - fh) < 0.5 && s.poly === poly ? s : { w: W, h: fh, poly },
      );
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    // The float follows the paragraph's height, so re-measure when the copy reflows too.
    const para = float.nextElementSibling;
    if (para) ro.observe(para);
    const img = box.querySelector("img");
    img?.addEventListener("load", measure);
    return () => {
      ro.disconnect();
      img?.removeEventListener("load", measure);
    };
  }, [left, gap, top]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="float-right"
      style={
        shape
          ? // Width as 100%, not the measured px: a fixed px width would count
            // towards the card's minimum width, so after the window narrows the
            // card could never shrink below the width it had before.
            { width: "100%", height: shape.h, shapeOutside: shape.poly }
          : { width: 0, height: 0 }
      }
    />
  );
}
