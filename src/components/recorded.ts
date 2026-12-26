import type { Lang } from "@/contracts/extras";

// One answer in eleven languages, word for word as Sarvam returned it on 26 December 2026.
// recorded.test.ts checks every line against evals/results/languages.json, so nobody can touch them up.
export const RECORDED: Partial<Record<Lang, string>> = {
  "hi-IN": "पहला switch fridge के पास है। Sink के पास 2 मत रखिए।",
  "en-IN": "The first switch goes next to the fridge. Don't put 2 near the sink.",
  "bn-IN": "Fridge-এর পাশেই first switch-টা। Sink-এর কাছে 2-টা রাখবেন না।",
  "gu-IN": "પહેલું switch fridge-ની બાજુમાં છે. Sink પાસે 2 ના રાખો.",
  "kn-IN": "First switch fridge ಪಕ್ಕದಲ್ಲಿ ಇರುತ್ತೆ. Sink ಹತ್ರ 2 ಹಾಕಬೇಡಿ.",
  "ml-IN": "Fridge-ന്റെ അടുത്തുള്ള first switch ആണ്. Sink-ന്റെ അടുത്ത് 2 വയ്ക്കരുത്.",
  "mr-IN": "पहिला switch fridge-जवळ आहे. Sink-जवळ 2 ठेऊ नका.",
  "od-IN": "ପ୍ରଥମ switch-ଟି fridge ପାଖରେ ଅଛି। Sink ପାଖରେ 2-ଟା ରଖନ୍ତୁ ନାହିଁ।",
  "pa-IN": "ਪਹਿਲਾ switch fridge ਦੇ ਕੋਲ ਹੈ। Sink ਦੇ ਨੇੜੇ 2 ਨਾ ਰੱਖੋ।",
  "ta-IN": "Fridge பக்கத்துல இருக்கற first switch. Sink பக்கத்துல 2 வைக்காதீங்க.",
  "te-IN": "మొదటి switch fridge పక్కన ఉంటుంది. Sink దగ్గర 2 పెట్టకండి.",
};
