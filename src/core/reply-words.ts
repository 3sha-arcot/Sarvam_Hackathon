// Lines you can add to the message with a link. Fixed words, in the two languages we can check ourselves.
export type Soon = "today" | "tomorrow" | "whenever";
export const canAddLines = (language: string) => language === "hi-IN" || language === "en-IN";

const SOON: Record<Soon, [hi: string, en: string]> = {
  today: ["Ho sake toh aaj hi bata dein.", "If you can, please tell me today."],
  tomorrow: ["Jawab kal tak de dein, koi jaldi nahi.", "Tomorrow is fine for your answer. There's no rush."],
  whenever: ["Jab time mile tab jawab dein. Link do din chalega.", "Answer when you have time. The link works for two days."],
};

/** A day the way people say it: "Friday 1 January". */
export const sayDay = (iso: string) => new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
  .format(new Date(`${iso}T00:00:00Z`)).replace(",", "");

/** The message, with what you chose to add. Without a choice it stays exactly as it was. */
export function withLines(message: string, language: string, add: { next?: string | null; soon?: Soon | null }): string {
  if (!canAddLines(language)) return message;
  const en = language === "en-IN" ? 1 : 0;
  return [
    message,
    ...(add.next ? [[`Iske baad “${add.next}” ka kaam shuru hoga.`, `“${add.next}” starts after this.`][en]] : []),
    ...(add.soon ? [SOON[add.soon][en]] : []),
  ].join("\n");
}

/** For someone who kept their word. You send it yourself. */
export const thanks = (name: string | null, task: string, language: string) => language === "en-IN"
  ? `Thank you${name ? `, ${name}` : ""}! “${task}” was done on time.`
  : `Shukriya${name ? ` ${name} ji` : ""}! “${task}” time par ho gaya.`;
