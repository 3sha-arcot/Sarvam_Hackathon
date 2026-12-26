/** One page of the calendar: what's on it, and the line that explains it. */
export interface Face { strip: string; word: string; foot: string; look: "none" | "you" | "date" }

// The kitchen story, one page at a time. It's the same story as the sample board.
export const FACES: Face[] = [
  { strip: "kab?", word: "kal", foot: "“Ho jayega, tension mat lo”", look: "none" },
  { strip: "kab?", word: "jaldi", foot: "“Haan haan, bas ho raha hai”", look: "none" },
  { strip: "kab?", word: "ruko", foot: "“Wiring hi nahi hui”", look: "none" },
  { strip: "ASLI KAL", word: "AAP", foot: "Switch kahan lagane hain?", look: "you" },
  { strip: "BUDH", word: "30", foot: "December", look: "date" },
];

const W = 640, H = 744;
const COLOURS = { none: ["#56706a", "#6d8580"], you: ["#c4202f", "#c4202f"], date: ["#14273d", "#14273d"] };

/** Draws one page with the app's own font. */
export function drawFace(face: Face, family: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const pen = canvas.getContext("2d")!;
  const [strip, ink] = COLOURS[face.look];
  const type = (weight: number, size: number, narrow = false) => {
    pen.font = `${weight} ${size}px ${family}`;
    if ("fontStretch" in pen) pen.fontStretch = narrow ? "condensed" : "normal"; // Safari has no narrow letters here, so they are fitted below
  };
  pen.fillStyle = "#fffdf8"; pen.fillRect(0, 0, W, H);
  pen.fillStyle = strip; pen.fillRect(0, 0, W, 118);
  pen.textAlign = "center";
  pen.fillStyle = "#fffdf8";
  type(700, 70); pen.fillText(face.strip, W / 2, 86, W - 80);
  pen.fillStyle = ink;
  const size = face.word.length > 4 ? 270 : face.word.length > 3 ? 296 : 380;
  type(800, size, true); pen.fillText(face.word, W / 2, 380 + size * 0.36, W - 70);
  pen.fillStyle = "#43586a";
  type(500, 38); pen.fillText(face.foot, W / 2, 672, W - 60);
  // The holes it's torn along.
  pen.fillStyle = "rgb(20 39 61 / 0.32)";
  for (let x = 12; x < W; x += 20) { pen.beginPath(); pen.arc(x, 5, 3.4, 0, 7); pen.fill(); }
  return canvas;
}

/** The board the pages hang on. */
export function drawBacking(family: string, ratio: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 704; canvas.height = Math.round(704 * ratio);
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#1f5048"; pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.strokeStyle = "#d9920a";
  pen.lineWidth = 7; pen.strokeRect(17, 17, canvas.width - 34, canvas.height - 34);
  pen.lineWidth = 2; pen.strokeRect(29, 29, canvas.width - 58, canvas.height - 58);
  pen.textAlign = "center";
  pen.fillStyle = "#f3e9cf";
  pen.font = `800 104px ${family}`;
  if ("fontStretch" in pen) pen.fontStretch = "condensed";
  pen.fillText("KAL PAKKA", canvas.width / 2, 158, canvas.width - 120);
  return canvas;
}
