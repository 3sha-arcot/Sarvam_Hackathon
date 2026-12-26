// Lines written for the new screens, in English and Hindi. Add a language by adding a column.
// Every other language shows the English line, marked as English, so a screen reader says it properly.
// The Hindi is a draft for native review, like the labels in messages.ts.
const COPY = {
  // The frame around every page
  home: ["Kal Pakka, home", "Kal Pakka, मुख्य पेज"],
  skip: ["Skip to the page", "सीधे पेज पर जाएँ"],
  jumpTo: ["Find or do", "ढूँढें या करें"],
  sampleTitle: ["Sample mode.", "सैंपल मोड।"],
  sampleText: ["Sarvam is off here, so what it would read, say or translate is made up.", "यहाँ Sarvam बंद है, इसलिए जो वह पढ़ता, बोलता या अनुवाद करता, वह बनावटी है।"],
  footPromise: ["It says it’s an AI. It calls at most three times about one job. If someone says stop, it stops.", "यह बताता है कि यह AI है। एक काम के लिए ज़्यादा से ज़्यादा तीन कॉल। कोई मना करे, तो बस।"],
  footBuilt: ["Built with Sarvam for the Year-End Hackathon 2026.", "Sarvam के साथ, Year-End Hackathon 2026 के लिए बनाया गया।"],
  code: ["The code", "कोड देखें"],
  board: ["The kitchen story", "रसोई की कहानी"],
  game: ["Bahana Challenge", "बहाना चैलेंज"],

  // The jump list
  jumpHint: ["A page, a task or a setting", "पेज, काम या सेटिंग"],
  jumpNone: ["Nothing here has that name. To look through what people said, use Search.", "इस नाम का कुछ नहीं मिला। लोगों ने क्या कहा, यह ढूँढने के लिए “खोजें” पर जाएँ।"],
  jumpPages: ["Go to", "यहाँ जाएँ"],
  jumpTasks: ["On your board", "आपके बोर्ड पर"],
  jumpLook: ["Change", "बदलें"],

  // How it looks
  look: ["How it looks", "यह कैसा दिखे"],
  theme: ["Light", "रोशनी"],
  themeAuto: ["Same as this device", "जैसा इस डिवाइस पर है"],
  themeLight: ["Day", "दिन"],
  themeDark: ["Night", "रात"],
  air: ["In the air", "हवा में"],
  airPaper: ["Bits of paper", "काग़ज़ के टुकड़े"],
  airSnow: ["Snow", "बर्फ़"],
  airStill: ["Nothing moves", "कुछ न हिले"],
  lookNote: ["Kept in this browser only. If your device asks for less motion, nothing drifts either way.", "यह सिर्फ़ इसी ब्राउज़र में रहता है। अगर आपका डिवाइस कम हलचल चाहता है, तो कुछ नहीं उड़ेगा।"],

  // Inbox
  drop: ["Drop it here", "यहाँ छोड़ें"],
  dropOr: ["or", "या"],
  dropAsk: ["Say yes to sharing it, just above. Then we can read", "पहले ऊपर साझा करने की हाँ करें। फिर हम पढ़ पाएँगे:"],
  dropRead: ["Read", "पढ़ें:"],
  found: ["What it found", "क्या मिला"],
  foundNone: ["Each promise shows up here with the words it came from. You say which ones are right.", "हर वादा यहाँ उन्हीं शब्दों के साथ दिखेगा जिनसे वह निकला। सही कौन सा है, यह आप बताएँगे।"],
  seeAll: ["See the whole file", "पूरी फ़ाइल देखें"],

  // Bahana Challenge
  gameRule: ["Kal Pakka asks for one firm day. You have 45 seconds to dodge politely.", "कल पक्का एक पक्का दिन पूछेगा। आपके पास 45 सेकंड हैं, तमीज़ से टालिए।"],
} satisfies Record<string, [en: string, hi: string]>;

export type CopyKey = keyof typeof COPY;
export const copyIn = (lang: string, key: CopyKey) => COPY[key][lang === "hi-IN" ? 1 : 0];
/** False when the line will come out in English inside another language. */
export const hasCopy = (lang: string) => lang === "en-IN" || lang === "hi-IN";
export { COPY };
