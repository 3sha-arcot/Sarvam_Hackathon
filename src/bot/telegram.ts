import "server-only";

/** Telegram's Bot API. The token is part of the address, so an address is never logged. */
const BASE = "https://api.telegram.org";
const token = () => process.env.TELEGRAM_BOT_TOKEN ?? "";

export async function telegram<T = unknown>(method: string, body: object): Promise<T> {
  const res = await fetch(`${BASE}/bot${token()}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    cache: "no-store", signal: AbortSignal.timeout(15_000),
  }).catch(() => { throw new Error(`Telegram ${method} didn't answer.`); });
  const data = await res.json().catch(() => null) as { ok?: boolean; result?: T; description?: string } | null;
  if (!data?.ok) throw new Error(`Telegram ${method}: ${data?.description ?? res.status}`);
  return data.result as T;
}

export type Buttons = [text: string, data: string][][];

export const say = (chat: string, text: string, buttons?: Buttons) => telegram("sendMessage", {
  chat_id: chat, text: text.slice(0, 4000), link_preview_options: { is_disabled: true },
  ...(buttons && { reply_markup: { inline_keyboard: buttons.map((row) => row.map(([t, data]) => ({ text: t, callback_data: data }))) } }),
});

/** A voice note's bytes. */
export async function download(fileId: string): Promise<ArrayBuffer> {
  const { file_path: path } = await telegram<{ file_path: string }>("getFile", { file_id: fileId });
  const res = await fetch(`${BASE}/file/bot${token()}/${path}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) })
    .catch(() => null);
  if (!res?.ok) throw new Error("Telegram didn't send the voice note.");
  return res.arrayBuffer();
}

let name: Promise<string> | null = null;
/** The bot's @name, for the link that opens it. */
export function botName(): Promise<string> {
  name ??= telegram<{ username: string }>("getMe", {}).then((me) => me.username);
  name.catch(() => { name = null; });
  return name;
}

export const telegramOn = () => !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_WEBHOOK_SECRET);
