import type { Outcome, Reply, StuckWith } from "@/contracts/types";

export interface ExcuseInput {
  reply: Reply;
  stuckWith?: StuckWith;
  outcome?: Outcome;
}

/** Playful card title for the Bahana Challenge result screen, picked from the excuse type. */
export function excuseTitle({ reply, stuckWith, outcome }: ExcuseInput): string {
  if (outcome === "save_new_date") return "Date Pakdi Gayi";
  if (reply === "blocked") {
    if (stuckWith === "supplier") return "Kapda Nahi Aaya Champion";
    if (stuckWith === "another_worker") return "Blame Relay Master";
    if (stuckWith === "customer") return "Asli Kal Aap Tha";
    return "Kisi Aur Ke Paas Ruka";
  }
  switch (reply) {
    case "firm":
      return "Date Pakdi Gayi";
    case "vague":
      return "Kal Ho Jayega Legend";
    case "done":
      return "Bas Ready Hi Hai";
    case "refused":
      return "Seedha Mana Boss";
    case "opt_out":
      return "Do Not Call Ninja";
  }
}
