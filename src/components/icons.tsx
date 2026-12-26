import type { SVGProps } from "react";

// Drawn for this app: 24px, 1.75 stroke, round ends. They only repeat what the words beside them say.
const PATHS = {
  today: "M5 5.5h14v14H5zM5 10h14M9 3.5v4M15 3.5v4",
  inbox: "M4 13.5 6.5 5h11L20 13.5V19H4zM4 13.5h4.5l1.2 2.5h4.6l1.2-2.5H20",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.3 15.3 20 20",
  settings: "M4 7h9M17 7h3M15 9.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM4 17h3M11 17h9M9 19.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4Z",
  close: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  mic: "M12 14.5a3 3 0 0 0 3-3V6.5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3ZM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",
  phone: "M6.2 4h3l1.5 4.2-2 1.4a11 11 0 0 0 5.7 5.7l1.4-2L20 14.8v3A2.2 2.2 0 0 1 17.8 20C10.5 20 4 13.5 4 6.2A2.2 2.2 0 0 1 6.2 4Z",
  hangup: "M4.5 15.5c-1-3.5 3-6.5 7.5-6.5s8.5 3 7.5 6.5l-4-.8-.5-2.7a12 12 0 0 0-6 0l-.5 2.7z",
  keyboard: "M3.5 7h17v10h-17zM7 10.2h.01M10.3 10.2h.01M13.7 10.2h.01M17 10.2h.01M8 13.8h8",
  play: "M8 5.5v13l10.5-6.5z",
  pause: "M8.5 6v12M15.5 6v12",
  arrow: "M5 12h14M13 6l6 6-6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  chat: "M4 5h16v11H10l-4.5 3.5V16H4z",
  photo: "M4 5.5h16v13H4zM4 15.5l4.5-4.5 4 4 2.5-2.5 5 4.5M15.5 9.5h.01",
  bill: "M6 3.5h12v17l-2.4-1.6-2.4 1.6-2.4-1.6-2.4 1.6L6 20.5zM9 8h6M9 11.5h6M9 15h3",
  wave: "M4 10.5v3M8 7.5v9M12 5v14M16 8.5v7M20 10.5v3",
  check: "M5 12.5 10 17.5 19.5 7",
  copy: "M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9",
  globe: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1 1M17.4 17.4l1 1M18.4 5.6l-1 1M6.6 17.4l-1 1",
  moon: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z",
  auto: "M4 5h16v11H4zM9 20h6M12 16v4",
  snow: "M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5",
  still: "M6 6h12v12H6z",
  bits: "M5 6l4-1 1 4-4 1zM14 11l3.5-2 2 3.5-3.5 2zM7 16l3 .5-.5 3-3-.500z",
  map: "M6 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM18 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM12 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6 8.5c0 4 6 3 6 7M18 8.5c0 4-6 3-6 7",
  list: "M4.5 5h4v4h-4zM12 7h7.5M4.5 15h4v4h-4zM12 17h7.5M6.5 9v6",
  minus: "M5 12h14",
  fit: "M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7",
  share: "M12 14.5V4M8 7.5 12 3.5l4 4M5 12.5v7h14v-7",
  clock: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.5V12l3 2",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20c1-3.8 4-5.5 7.5-5.5s6.5 1.7 7.5 5.5",
  calendar: "M5 5.5h14v14H5zM5 10h14M9 3.5v4M15 3.5v4M9 14.5l2 2 4-4",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.75}
      strokeLinecap="round" strokeLinejoin="round" {...rest}><path d={PATHS[name]} /></svg>
  );
}

/** A page on a loop of thread. */
export const Mark = ({ size = 28 }: { size?: number }) => (
  <svg aria-hidden viewBox="0 0 32 32" width={size} height={size} className="shrink-0">
    <path d="M9.5 9 16 2.5 22.5 9" fill="none" stroke="var(--thread)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 9h22v20H5z" fill="var(--paper)" />
    <path d="M5 9h22v6H5z" fill="var(--ink)" />
    <path d="M10.5 22.3l3.8 3.5 7.2-7.3" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="square" />
  </svg>
);
