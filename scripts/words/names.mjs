/** Names, and the few things written the same way in every language. Anything else in Roman letters is a sentence somebody forgot. */
export const NAMES = /Kal Pakka|Sarvam( Translate)?|Google|Telegram|WhatsApp|PDF|PNG|CSV|\bAI\b|Vercel|Supabase|Prism|Saaras|Bulbul|Dictate|Document AI|Managed Agents|Content Studio|Token Factory|Flash|Chrome|\bEdge\b|\bMac\b|GitHub|English|Year-End Hackathon|MP[34]|WAV|\bMB\b|\bIST\b|\b[ap]m\b|\bAC\b|\bID\b|\bOK\b|\bEsc\b|\bCtrl\b|\bv\d|105B|sarvam-\S+|\S+\.(ts|app|md)\S*|\/\w+/g;
/** Is there a word in Roman letters that isn't a name? */
export const mixed = (s) => /[A-Za-z]{2,}/.test(s.replace(/\{\d\}/g, " ").replace(NAMES, " "));
