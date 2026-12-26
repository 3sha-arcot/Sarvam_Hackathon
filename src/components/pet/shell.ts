// The Mac app (mac/KalPakkaPet.swift) shows this same page in a clear window. These are the few things they tell each other.
type ToMac =
  | { do: "grab"; height: number } | { do: "drop" } | { do: "hide" } | { do: "show" } | { do: "focus" } | { do: "blur" }
  | { do: "walk"; by: number; seconds: number }
  | { do: "open"; path: string }
  | { do: "label"; text: string }
  | { do: "next"; at: number | null }
  | { do: "solid"; rects: number[][] }; // where a click is for the pet. Everywhere else it goes to the window behind
export type FromMac = { do: "add" | "done" | "snooze" | "play" | "sleep" | "pinned" | "standing" | "tick" } | { do: "look"; x: number; y: number };
interface Port { postMessage: (message: ToMac) => void }

const port = () => (globalThis as { webkit?: { messageHandlers?: { pakku?: Port } } }).webkit?.messageHandlers?.pakku;
export const onMac = () => !!port();
export const tell = (message: ToMac) => port()?.postMessage(message);
export const FROM_MAC = "pakku";
