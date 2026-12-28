import type { ReactNode } from "react";

/** Paper masks for the villains, in the same line as our icons. The name beside each one says who it is. */
const FACES: Record<string, ReactNode> = {
  // eyes to the sky, and a ring of light
  bharose: <><ellipse cx="24" cy="7" rx="9" ry="2.6" /><path d="M17 23c0-1.6 3-1.6 3 0M28 23c0-1.6 3-1.6 3 0M18.5 32c3.5 3 7.5 3 11 0" /></>,
  // a wedding turban with its plume
  shaadi: <><path d="M10 19c1-9 27-9 28 0-9-3.4-19-3.4-28 0ZM24 12.5V6M24 6c2.6-1.4 3.6-3 3.2-4.6M17 26h.01M31 26h.01M18 33c4 2.6 8 2.6 12 0M12 14.5c8-1.6 16 0 23 3.4" /></>,
  // one eyebrow up, mouth undecided
  shayad: <><path d="M15 20.5h6M27 17l6 1.6M18 25h.01M30 25h.01M17 34c2-2 4 1.6 6.5 0s4.500-1.600 6.500 0M38 8c0-3 5-3 5 0 0 2-2.500 2-2.500 4.200M40.500 15.500h.01" /></>,
  // looking away, pointing at someone else
  blame: <><path d="M20 23h.01M32 23h.01M22 32h8M15 19.500h5M29 19.500h5M36 40l9-3.500M45 36.500l-3.800-1M45 36.500l-2 3.200" /></>,
  // brows down, moustache out
  gussa: <><path d="M15 18l6.500 3.500M33 18l-6.500 3.500M19 25h.01M29 25h.01M24 30c-2.500-2.400-7-1.600-10 1.400 4 .8 7.600 1 10-1.400 2.400 2.400 6 2.200 10 1.400-3-3-7.500-3.800-10-1.400ZM19.500 36.500c3-1.800 6-1.800 9 0M41 9l3-3M42.500 13.500l4-.5" /></>,
  // dark glasses under a hood
  hacker: <><path d="M9 27C7 5 41 5 39 27" /><path d="M14 22h9v3.500a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3zM25 22h9v3.500a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-3zM23 23h2" fill="currentColor" /><path d="M20 35h8" /></>,
  // nobody has drawn this one yet
  own: <><path d="M19.500 20c0-6 9-6 9 0 0 4-4.500 4-4.500 8M24 33.500h.01" /><path d="M14 13l-2.500-3M34 13l2.500-3" /></>,
};

export const DangalFace = ({ id, className = "" }: { id: string; className?: string }) => (
  <svg aria-hidden viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 overflow-visible ${className}`}>
    <path d="M10 16c0-3 28-3 28 0 1 12-3 27-14 27S9 28 10 16Z" className="fill-paper" />
    {FACES[id] ?? FACES.own}
  </svg>
);
