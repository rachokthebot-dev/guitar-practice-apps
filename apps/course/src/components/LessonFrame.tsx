"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Today's part of the lesson, inline in the day page. The lesson route
 * strips it down to that one section; the frame is same-origin, so this
 * measures its content directly and keeps the height in step as the
 * checkpoint grows and shrinks.
 */
export function LessonFrame({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [h, setH] = useState(700);

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    let ro: ResizeObserver | null = null;
    const attach = () => {
      const doc = frame.contentDocument;
      const win = frame.contentWindow as (Window & typeof globalThis) | null;
      if (!doc?.body || !win) return;
      // Measure the content, not the document: scrollHeight never drops below
      // the frame's own height, so the frame could grow but never shrink back
      // when answered questions fold away.
      const content = doc.querySelector<HTMLElement>(".wrap") ?? doc.body;
      const measure = () => setH(Math.ceil(content.getBoundingClientRect().bottom + win.scrollY + 8));
      measure();
      ro?.disconnect();
      ro = new win.ResizeObserver(measure);
      ro.observe(content);
    };
    // the frame may finish loading before this effect runs
    if (frame.contentDocument?.readyState === "complete") attach();
    frame.addEventListener("load", attach);
    return () => {
      frame.removeEventListener("load", attach);
      ro?.disconnect();
    };
  }, []);

  return (
    <iframe
      ref={ref}
      src={src}
      title={title}
      style={{ height: h }}
      className="mt-4 -mx-4 w-[calc(100%+2rem)] sm:mx-0 sm:w-full rounded-none sm:rounded-2xl border-y sm:border border-border bg-[#FAF9F5] block"
    />
  );
}
