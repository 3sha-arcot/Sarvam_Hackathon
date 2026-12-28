"use client";
import { useEffect, useRef } from "react";

/** One line on a calendar page. A word that is longer in another language gets smaller, because paper doesn't stretch. */
export function Fit({ children }: { children: string }) {
  const line = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = line.current!, page = el.closest<HTMLElement>(".leaf");
    if (!page) return;
    const fit = () => {
      el.style.fontSize = "";
      const k = (page.clientWidth * 0.88) / el.offsetWidth;
      if (k < 1) el.style.fontSize = `${k.toFixed(3)}em`;
    };
    const sizes = new ResizeObserver(fit); // the words change after React has drawn them, see tongue.ts
    sizes.observe(el);
    sizes.observe(page);
    return () => sizes.disconnect();
  }, []);
  return <span ref={line} className="inline-block whitespace-nowrap">{children}</span>;
}
