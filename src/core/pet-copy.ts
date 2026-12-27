// What of Pakku follows you to another device. Where it stands, and what it already said, stay on each device.
/** After this many snoozes there isn't another: you do it, or you let it go. */
export const SNOOZES = 2;
export interface PetCopy {
  /** When it was last changed, in milliseconds. The newer copy wins. */
  at: number;
  name: string;
  strip: string;
  paper: string;
  wear: string;
  size: string;
  voice: string;
  sound: boolean;
  roam: boolean;
  reminders: { id: string; text: string; from: number; due: number; taskId?: string; snoozes?: number }[];
  onTime: number;
}

/**
 * What to do when a browser meets an account. `owner` is the account this browser's pet belonged to last,
 * or null for a visitor who never signed in. `push` says the account should get the result.
 */
export function mergePets(local: PetCopy, owner: string | null, server: PetCopy | null, me: string, fresh: PetCopy):
  { pet: PetCopy; push: boolean } {
  // Someone else was signed in here. Their pet doesn't move into your account.
  if (owner && owner !== me) return { pet: server ?? fresh, push: !server };
  if (!server) return { pet: local, push: true };
  if (owner === me) return local.at > server.at ? { pet: local, push: true } : { pet: server, push: false };
  // A visitor signing in on a new device keeps what they just asked to be reminded of.
  const extra = local.reminders.filter((r) => !server.reminders.some((s) => s.id === r.id));
  return { pet: { ...server, reminders: [...server.reminders, ...extra].slice(-30) }, push: extra.length > 0 };
}
