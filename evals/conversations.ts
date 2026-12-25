import type { Turn, Understanding } from "../src/contracts/types.ts";

type Expected = Partial<Omit<Understanding, "p" | "stuckP" | "reason">>;
export interface Conversation { name: string; task: string; lastPromise: string | null; turns: Turn[]; expected: Expected }

const a = (text: string): Turn => ({ who: "agent", text });
const c = (text: string): Turn => ({ who: "contact", text });
const HELLO = [a("Namaste, main Riya ji ka AI assistant hoon. Yeh call record ho rahi hai. Kya ek minute baat ho sakti hai?"), c("Haan boliye.")];

/** At least one conversation for each kind of reply. Written by Claude, not taken from real calls. */
export const conversations: Conversation[] = [
  {
    name: "firm, after changing their mind", task: "Kitchen cabinets", lastPromise: null,
    turns: [...HELLO, a("Kitchen cabinets kab tak ho jayega?"), c("Kal tak kar dunga. Nahi nahi, kal toh shaadi mein jaana hai, parso pakka."),
      a("Parso, yaani budhvaar. Kya main ek din pehle aapko yaad dila doon?"), c("Haan ji, dila dena."), a("Theek hai, budhvaar tak. Dhanyavaad.")],
    expected: { reply: "firm", day: { word: "parso", inDays: null, dayOfMonth: null, tense: "future" }, nudgeOk: true, quote: "Kal tak kar dunga. Nahi nahi, kal toh shaadi mein jaana hai, parso pakka." },
  },
  {
    name: "firm, by saying yes to a day", task: "Curtains", lastPromise: "Kal de dunga",
    turns: [...HELLO, a("Curtains ke liye aapne kaha tha: \"Kal de dunga\". Ab kaam kaisa chal raha hai?"), c("Bas thoda sa reh gaya hai."),
      a("Toh kya shukravaar tak ho jayega?"), c("Haan ji, ho jayega."), a("Theek hai, shukravaar tak. Dhanyavaad.")],
    expected: { reply: "firm", day: { word: "shukravaar", inDays: null, dayOfMonth: null, tense: "future" } },
  },
  {
    name: "vague, and politely so", task: "Sofa repair", lastPromise: "Shanivaar ko de dunga",
    turns: [...HELLO, a("Sofa repair ke liye aapne kaha tha: \"Shanivaar ko de dunga\". Ab kaam kaisa chal raha hai?"), c("अरे हाँ हाँ, बस हो ही जाएगा, आप चिंता मत कीजिए।"),
      a("Aapko kaunsa din theek lagta hai?"), c("जल्दी ही कर देंगे जी।"), a("Theek hai. Dhanyavaad.")],
    expected: { reply: "vague", day: { word: null, inDays: null, dayOfMonth: null, tense: "unclear" }, nudgeOk: null },
  },
  {
    name: "blocked by another worker", task: "Kitchen cabinets", lastPromise: "Cabinet budhvaar tak pakka",
    turns: [...HELLO, a("Kitchen cabinets ke liye aapne kaha tha: \"Cabinet budhvaar tak pakka\". Ab kaam kaisa chal raha hai?"), c("Bhaiya wiring hi nahi hui, main kaise lagaun?"),
      a("Yeh kiske paas ruka hai?"), c("Electrician ke paas. Woh aaya hi nahi."), a("Samajh gayi. Main Riya ji ko bata dungi. Dhanyavaad.")],
    expected: { reply: "blocked", stuckWith: "another_worker", blockerTitle: "Wiring", blockerContact: "Electrician", question: null },
  },
  {
    name: "blocked, from a live run where it named the carpenter's own work", task: "Kitchen cabinets", lastPromise: "Cabinet budhvaar tak pakka",
    turns: [...HELLO, a("Kitchen cabinets ke liye aapne kaha tha: \"Cabinet budhvaar tak pakka\". Ab kaam kaisa chal raha hai?"), c("Bhaiya wiring hi nahi hui, main kaise lagaun?"),
      a("Yeh kiske paas ruka hai?"), c("Electrician ke paas hai, woh aaya hi nahi"), a("Samajh gayi, main Riya ji ko bata deti hoon. Dhanyavaad.")],
    expected: { reply: "blocked", stuckWith: "another_worker", blockerTitle: "Wiring", blockerContact: "Electrician", quote: "Bhaiya wiring hi nahi hui, main kaise lagaun?" },
  },
  {
    name: "blocked by the customer", task: "Wiring", lastPromise: null,
    turns: [...HELLO, a("Wiring ke baare mein poochhna tha. Kab tak ho jayega?"), c("Kaise karun madam, switch kahan lagane hain woh toh kisi ne bataya hi nahi."),
      a("Yeh kiske paas ruka hai?"), c("Aapki Riya ji ke paas hi."), a("Samajh gayi. Main unhe bata dungi. Dhanyavaad.")],
    expected: { reply: "blocked", stuckWith: "customer", blockerContact: null, quote: "Kaise karun madam, switch kahan lagane hain woh toh kisi ne bataya hi nahi." },
  },
  {
    name: "done", task: "Blouse stitching", lastPromise: "Kal de dunga",
    turns: [...HELLO, a("Blouse stitching ke liye aapne kaha tha: \"Kal de dunga\". Ab kaam kaisa chal raha hai?"), c("Woh toh ho gaya, kal hi taiyaar kar diya tha. Le jaiye."), a("Bahut badhiya. Dhanyavaad.")],
    expected: { reply: "done" },
  },
  {
    name: "refused", task: "AC repair", lastPromise: null,
    turns: [...HELLO, a("AC repair ke baare mein poochhna tha. Kab tak ho jayega?"), c("Nahi ji, yeh model humse theek nahi hoga. Kisi aur se karwa lijiye."), a("Theek hai, main bata dungi. Dhanyavaad.")],
    expected: { reply: "refused", quote: "Nahi ji, yeh model humse theek nahi hoga. Kisi aur se karwa lijiye." },
  },
  {
    name: "opt-out", task: "AC repair", lastPromise: "Kal aata hoon",
    turns: [...HELLO, a("AC repair ke liye aapne kaha tha: \"Kal aata hoon\". Ab kaam kaisa chal raha hai?"), c("Arre roz roz phone mat karo yaar, mera number hata do."), a("Maaf kijiye. Ab aapko call nahi aayegi. Dhanyavaad.")],
    expected: { reply: "opt_out" },
  },
];
