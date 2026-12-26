// The picture you can share after the game. It says only what happened in your call.
import type { GameCard } from "./game";

const S = 1080, INK = "#14273d", PAPER = "#fffdf8", RED = "#c4202f", GREEN = "#1b6543", SOFT = "#43586a";

/** Breaks a sentence into lines between words, so no letter is ever cut in half. */
export function wrapWords(text: string, fits: (line: string) => boolean, most: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && fits(longer)) lines[lines.length - 1] = longer;
    else if (lines.length < most) lines.push(word);
    else { lines[lines.length - 1] += "…"; break; }
  }
  return lines;
}

export async function renderCardPng(card: GameCard, role: string): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  await document.fonts.ready;
  const family = getComputedStyle(document.body).fontFamily;
  const font = (weight: number, size: number) => { pen.font = `${weight} ${size}px ${family}`; };
  const caught = card.verdict === "pinned_down", colour = caught ? RED : GREEN;

  pen.fillStyle = "#c5ddd4";
  pen.fillRect(0, 0, S, S);
  const light = pen.createRadialGradient(120, -80, 0, 120, -80, 1100);
  light.addColorStop(0, "#e2f0e9"); light.addColorStop(1, "#e2f0e900");
  pen.fillStyle = light;
  pen.fillRect(0, 0, S, S);
  pen.fillStyle = "#24574f";
  pen.fillRect(0, S - 116, S, 116);
  pen.fillStyle = "#d9920a";
  pen.fillRect(0, S - 122, S, 6);

  pen.shadowColor = "rgb(20 39 61 / 0.35)"; pen.shadowBlur = 50; pen.shadowOffsetX = 16; pen.shadowOffsetY = 28;
  pen.fillStyle = PAPER;
  pen.fillRect(140, 90, 800, 800);
  pen.shadowColor = "transparent";
  pen.fillStyle = caught ? RED : INK;
  pen.fillRect(140, 90, 800, 96);
  pen.textAlign = "center"; pen.textBaseline = "middle";
  pen.fillStyle = "#fff";
  font(700, 44);
  pen.fillText(`Bahana Challenge: ${role}`, 540, 144);

  pen.save();
  pen.translate(540, 356);
  pen.rotate(-0.1);
  font(800, 118);
  const words = card.hinglish.toUpperCase(), wide = Math.min(660, pen.measureText(words).width + 90);
  pen.strokeStyle = pen.fillStyle = colour;
  pen.lineWidth = 11;
  pen.strokeRect(-wide / 2, -92, wide, 184);
  pen.fillText(words, 0, 12, wide - 50);
  pen.restore();

  pen.fillStyle = INK;
  font(800, 68);
  pen.fillText(card.heading, 540, 552);
  font(700, 46);
  pen.fillText(card.title, 540, 632, 720);
  if (card.quote) {
    pen.fillStyle = SOFT;
    font(500, 38);
    wrapWords(`“${card.quote}”`, (line) => pen.measureText(line).width < 680, 3).forEach((line, i) => pen.fillText(line, 540, 724 + i * 50, 700));
  }
  pen.fillStyle = "#eaf4ef";
  font(800, 52);
  pen.fillText("Kal Pakka", 540, S - 54);
  return new Promise((done) => canvas.toBlob(done, "image/png"));
}
