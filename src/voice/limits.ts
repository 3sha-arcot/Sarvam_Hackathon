// Shared call limits for both browser and server.

export type CallKind = "story" | "game";

export const VOICE_LIMIT_MS = 120_000;
export const GAME_VOICE_LIMIT_MS = 45_000;

/** Maximum contact messages allowed in a typed call. */
export const TEXT_LIMIT = 12;
export const GAME_TEXT_LIMIT = 6;

export const voiceLimitMs = (kind: CallKind = "story") =>
  kind === "game" ? GAME_VOICE_LIMIT_MS : VOICE_LIMIT_MS;

export const textLimit = (kind: CallKind = "story") =>
  kind === "game" ? GAME_TEXT_LIMIT : TEXT_LIMIT;
